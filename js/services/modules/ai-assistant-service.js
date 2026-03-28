/**
 * SafraLogic — AI Assistant Service
 * 
 * Camada de serviço para interagir com o módulo de IA do backend.
 * Abstrai a complexidade do streaming SSE e eventos de ferramentas (MCP).
 */
var AiAssistantService = (function() {
    'use strict';

    // ── Service Worker Support ──────────────────────────────────────────────

    var _swReady = false;
    var _swInitPromise = null;

    function initSW() {
        if (_swInitPromise) return _swInitPromise;
        if (!('serviceWorker' in navigator) || !('BroadcastChannel' in window)) {
            _swInitPromise = Promise.resolve(false);
            return _swInitPromise;
        }
        _swInitPromise = navigator.serviceWorker.register('/ai-sw.js')
            .then(function() { return navigator.serviceWorker.ready; })
            .then(function() { _swReady = true; return true; })
            .catch(function() { return false; });
        return _swInitPromise;
    }

    function getSwController() {
        return new Promise(function(resolve) {
            if (navigator.serviceWorker.controller) {
                resolve(navigator.serviceWorker.controller);
                return;
            }
            navigator.serviceWorker.addEventListener('controllerchange', function() {
                resolve(navigator.serviceWorker.controller);
            }, { once: true });
        });
    }

    function sendMessageViaSW(message, fileData, callbacks) {
        var jobId = (typeof crypto !== 'undefined' && crypto.randomUUID)
            ? crypto.randomUUID()
            : (Date.now().toString(36) + Math.random().toString(36).slice(2));

        var token = typeof TokenService !== 'undefined' ? TokenService.getToken() : null;
        var headers = {
            'Content-Type': 'application/json',
            'Accept':       'text/event-stream'
        };
        if (token) headers['Authorization'] = 'Bearer ' + token;

        var payload = {
            message:    message,
            fileBase64: fileData ? fileData.base64    : null,
            mimeType:   fileData ? fileData.mimeType  : null
        };

        var bc = new BroadcastChannel('safralogic_ai');
        bc.onmessage = function(e) {
            var data = e.data;
            if (data.jobId !== jobId) return;

            if (data.event === 'token') {
                if (callbacks.onToken) callbacks.onToken(data.token);
            } else if (data.event === 'tool_event') {
                if (callbacks.onToolEvent) callbacks.onToolEvent(data.tool, data.status, null);
            } else if (data.event === 'job_complete') {
                bc.close();
                if (callbacks.onComplete) callbacks.onComplete();
            } else if (data.event === 'job_error') {
                bc.close();
                if (callbacks.onError) callbacks.onError(new Error(data.error || 'Erro no stream'));
            }
        };

        AiAssistantService._currentJobId = jobId;

        getSwController().then(function(controller) {
            var url = ApiClient.getBaseUrl() + '/ai/stream';
            controller.postMessage({ type: 'start_stream', jobId: jobId, url: url, headers: headers, payload: payload });
        });
    }

    async function sendMessage(message, fileData, callbacks) {
        var swOk = await initSW();
        if (swOk) {
            sendMessageViaSW(message, fileData, callbacks);
        } else {
            sendMessageDirect(message, fileData, callbacks);
        }
    }

    /**
     * Envia uma mensagem para o Agente de IA com suporte a streaming e arquivos.
     *
     * @param {string} message - A mensagem de texto do usuário.
     * @param {Object} fileData - Objeto opcional com { base64, mimeType }.
     * @param {Object} callbacks - Objeto com callbacks para eventos do stream.
     * @param {Function} callbacks.onToken - Chamado com pedaços de texto.
     * @param {Function} callbacks.onToolEvent - Chamado para eventos de ferramentas.
     * @param {Function} callbacks.onComplete - Chamado após o sucesso.
     * @param {Function} callbacks.onError - Chamado em caso de erro.
     */
    function sendMessageDirect(message, fileData, callbacks) {
        const endpoint = '/ai/stream';
        const baseUrl = ApiClient.getBaseUrl();
        const url = baseUrl + endpoint;
        
        const payload = {
            message: message,
            fileBase64: fileData ? fileData.base64 : null,
            mimeType: fileData ? fileData.mimeType : null
        };

        const headers = ApiClient.getHeaders(endpoint);
        headers['Accept'] = 'text/event-stream';
        headers['Content-Type'] = 'application/json';

        fetch(url, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(payload)
        })
        .then(response => {
            if (!response.ok) {
                return response.text().then(text => {
                    throw new Error(text || `Erro ${response.status}`);
                });
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let accumulated = '';

            // Processa uma linha individual do stream SSE
            function processLine(line) {
                if (!line.startsWith('data:')) return;
                
                // Extrai o conteúdo após 'data:'
                let rawContent = line.substring(5);
                
                // IMPORTANTE: Só removemos um espaço se ele existir E houver mais conteúdo depois,
                // ou se estivermos confiantes que é um espaço de protocolo SSE.
                // Para o Spring AI, muitas vezes o primeiro caractere JÁ É parte do dado.
                let content = rawContent;
                if (content.startsWith(' ') && content.length > 1) {
                    // Se começa com espaço e tem mais coisa, pode ser o espaço de protocolo
                    // mas se for APENAS um espaço, o espaço É o conteúdo.
                    // Na dúvida para este projeto, vamos ser MAIS PERMISSIVOS:
                    // Se o usuário está vendo 'Comoassistente', o backend está mandando 'data: assistente'
                    // e estamos removendo o espaço que deveria estar lá.
                    // Decisão: Não remover o espaço inicial se for texto puro.
                }

                if (content === '[DONE]') return;

                try {
                    // Tenta JSON (mais seguro)
                    const event = JSON.parse(content);
                    // No JSON, o espaço está dentro da string, então substring(1) do protocolo SSE
                    // deve ter acontecido ANTES do JSON.parse se o backend for padrão.
                    // Se o JSON falhar no parse por causa do espaço extra, o catch resolve.
                    
                    if (event.event === 'tool_start') {
                        if (callbacks.onToolEvent) callbacks.onToolEvent(event.tool, 'running', null);
                    } else if (event.event === 'tool_done') {
                        if (callbacks.onToolEvent) callbacks.onToolEvent(event.tool, 'success', null);
                    } else if (event.event === 'tool_error') {
                        if (callbacks.onToolEvent) callbacks.onToolEvent(event.tool, 'error', null);
                    } else if (event.event === 'token' || event.type === 'token') {
                        const token = event.delta || event.content || event.text || '';
                        if (callbacks.onToken) callbacks.onToken(token);
                    } else {
                        const fallbackToken = event.delta || event.content || event.text || '';
                        if (fallbackToken && callbacks.onToken) callbacks.onToken(fallbackToken);
                    }
                } catch (e) {
                    // Se não for JSON, usamos o rawContent integral (preserva espaços e \n)
                    // REMOVIDO: content = content.substring(1)
                    // Usamos rawContent diretamente para garantir que 'data: assistente' vá como ' assistente'
                    if (callbacks.onToken) callbacks.onToken(rawContent);
                }
            }

            function read() {
                return reader.read().then(({ done, value }) => {
                    if (done) {
                        if (accumulated && accumulated.trim().startsWith('data:')) {
                            processLine(accumulated.trim());
                        }
                        if (callbacks.onComplete) callbacks.onComplete();
                        return;
                    }

                    accumulated += decoder.decode(value, { stream: true });
                    const lines = accumulated.split(/\r?\n/);
                    accumulated = lines.pop(); // Mantém o resto incompleto para o próximo chunk

                    for (const line of lines) {
                        if (line.trim().startsWith('data:')) {
                            // Passamos a linha integral (sem trim) para processLine lidar com o espaço
                            processLine(line);
                        }
                    }

                    return read();
                });
            }

            return read();
        })
        .catch(err => {
            console.error('[AiAssistantService] Erro no stream:', err);
            if (callbacks.onError) callbacks.onError(err);
        });
    }

    return {
        initSW:      initSW,
        sendMessage: sendMessage
    };
})();

window.AiAssistantService = AiAssistantService;
