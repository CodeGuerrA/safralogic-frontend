/**
 * SafraLogic — API Client (Abstração de Transporte)
 *
 * Camada de abstração que roteia chamadas para o MockBackend (desenvolvimento)
 * ou para o backend real via fetch (produção).
 *
 * MIGRAÇÃO PARA BACKEND REAL:
 * 1. Altere USE_MOCK para false
 * 2. Configure BASE_URL com a URL do backend
 * 3. Ajuste getAuthHeaders() para incluir o token JWT
 *
 * Todos os services (ProducerService, FieldService, etc.) dependem APENAS
 * desta interface — nunca acessam MockBackend ou fetch diretamente.
 */
var ApiClient = (function() {
    'use strict';

    // ========== CONFIGURAÇÃO ==========

    const config = {
        USE_MOCK: true,                         // MockBackend ligado: o legado roda sozinho, para comparação antes/depois
        BASE_URL: 'http://localhost:8092/api/v1', // URL base do backend (Java)
        LATENCY: 50                             // Apenas para o mock
    };

    // ========== ENDPOINTS PÚBLICOS ==========

    // Endpoints que nunca devem receber o header Authorization.
    // Spring Security rejeita com 401 se receber um Bearer token inválido,
    // mesmo em endpoints .permitAll().
    var PUBLIC_ENDPOINTS = [
        '/auth/login',
        '/auth/refresh-token',
        '/auth/forgot-password',
        '/auth/reset-password'
    ];

    function isPublicEndpoint(endpoint) {
        for (var i = 0; i < PUBLIC_ENDPOINTS.length; i++) {
            if (endpoint === PUBLIC_ENDPOINTS[i]) return true;
        }
        // Padrão dinâmico: /users/{id}/set-password
        if (/^\/users\/[^/]+\/set-password$/.test(endpoint)) return true;
        return false;
    }

    // ========== HEADERS ==========

    function getAuthHeaders(endpoint, acceptType) {
        const headers = {
            'Content-Type': 'application/json',
            'Accept': acceptType || 'application/json'
        };

        if (!isPublicEndpoint(endpoint) && typeof TokenService !== 'undefined') {
            const token = TokenService.getToken();
            if (token) {
                headers['Authorization'] = 'Bearer ' + token;
            }
        }

        return headers;
    }

    // ========== TRANSPORTE MOCK ==========

    function mockRequest(method, endpoint, data) {
        return new Promise(function(resolve, reject) {
            setTimeout(function() {
                try {
                    const result = MockBackend.handle(method, endpoint, data);
                    resolve(result);
                } catch (e) {
                    reject(e);
                }
            }, config.LATENCY);
        });
    }

    // ========== REFRESH DE TOKEN ==========

    // Flag e fila para evitar múltiplos refreshes simultâneos.
    // Quando a primeira requisição recebe 401 e inicia o refresh, as demais
    // que também recebem 401 esperam na fila até o refresh concluir.
    var isRefreshing = false;
    var refreshWaiters = [];

    /**
     * Notifica todos os waiters sobre o resultado do refresh e limpa a fila.
     * @param {boolean} success
     */
    function notifyRefreshWaiters(success) {
        refreshWaiters.forEach(function(resolve) { resolve(success); });
        refreshWaiters = [];
    }

    /**
     * Tenta renovar o access token usando o refresh token.
     * Garante que apenas UMA requisição de refresh é feita por vez.
     * @returns {Promise<boolean>} true se o refresh teve sucesso
     */
    function attemptTokenRefresh() {
        // Se já há um refresh em andamento, entra na fila e aguarda
        if (isRefreshing) {
            return new Promise(function(resolve) {
                refreshWaiters.push(resolve);
            });
        }

        isRefreshing = true;

        var refreshToken = (typeof TokenService !== 'undefined')
            ? TokenService.getRefreshToken()
            : null;

        if (!refreshToken) {
            isRefreshing = false;
            notifyRefreshWaiters(false);
            return Promise.resolve(false);
        }

        return fetch(config.BASE_URL + '/auth/refresh-token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({ refreshToken: refreshToken })
        })
        .then(function(res) {
            if (res.ok) {
                return res.json().then(function(data) {
                    TokenService.setTokens(data.accessToken, data.refreshToken);
                    isRefreshing = false;
                    notifyRefreshWaiters(true);
                    // Reinicia o ciclo proativo com o novo token
                    if (typeof SessionManager !== 'undefined') {
                        SessionManager.start();
                    }
                    return true;
                });
            } else {
                isRefreshing = false;
                notifyRefreshWaiters(false);
                return false;
            }
        })
        .catch(function() {
            isRefreshing = false;
            notifyRefreshWaiters(false);
            return false;
        });
    }

    /**
     * Redireciona para o login limpando os tokens.
     * Detecta se está em views/ para usar o caminho relativo correto.
     */
    function redirectToLogin() {
        if (typeof TokenService !== 'undefined') {
            TokenService.clearTokens();
        }
        var inViews = window.location.pathname.indexOf('/views/') !== -1;
        window.location.replace(inViews ? '../index.html' : 'index.html');
    }

    // ========== TRANSPORTE REAL ==========

    var consecutiveFailures = 0;
    var CONNECTION_ALERT_THRESHOLD = 3;
    var connectionAlertVisible = false;

    /**
     * Faz requisição HTTP real com fetch.
     * Intercepta 401 para tentar refresh automático do token.
     * Após 3 falhas consecutivas de rede, exibe notificação ao usuário.
     *
     * @param {string}  method    - GET, POST, PUT, DELETE, PATCH
     * @param {string}  endpoint  - Ex: '/producers'
     * @param {Object}  [data]    - Body (POST/PUT/PATCH)
     * @param {boolean} [_isRetry] - Uso interno: true após um refresh bem-sucedido
     */
    function realRequest(method, endpoint, data, _isRetry) {
        const options = {
            method: method,
            headers: getAuthHeaders(endpoint)
        };

        if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
            options.body = JSON.stringify(data);
        }

        return fetch(config.BASE_URL + endpoint, options)
            .then(function(response) {
                consecutiveFailures = 0;
                connectionAlertVisible = false;

                // ── Interceptor de 401 ──────────────────────────────────────────
                // Se a resposta for 401 em um endpoint protegido e ainda não é uma
                // tentativa após refresh, tenta renovar o token automaticamente.
                if (response.status === 401 && !_isRetry && !isPublicEndpoint(endpoint)) {
                    return attemptTokenRefresh().then(function(refreshed) {
                        if (refreshed) {
                            // Token renovado com sucesso → repete a chamada original
                            return realRequest(method, endpoint, data, true);
                        } else {
                            // Refresh falhou (token expirado ou inválido) → desloga
                            redirectToLogin();
                            throw new Error('Sessão expirada. Redirecionando para o login.');
                        }
                    });
                }
                // ────────────────────────────────────────────────────────────────

                if (!response.ok) {
                    if (response.status === 429 && typeof NotificationSystem !== 'undefined') {
                        NotificationSystem.warning(
                            'Você atingiu o limite de consultas por minuto. Aguarde um instante.',
                            'Muitas Requisições',
                            5000
                        );
                    }

                    return response.text().then(function(text) {
                        var errorData;
                        try {
                            errorData = text ? JSON.parse(text) : {};
                        } catch (e) {
                            errorData = { message: text || 'Erro ' + response.status };
                        }
                        // O backend retorna AdvancedErrorResponse com campos:
                        // { status, error, messages: [...], path, timestamp }
                        // Prioridade: messages[0] → error → message (fallback legacy) → genérico
                        var errorMsg = (errorData.messages && errorData.messages.length)
                            ? errorData.messages.join(' ')
                            : (errorData.error || errorData.message || ('Erro ' + response.status));
                        const error = new Error(errorMsg);
                        error.status = response.status;
                        error.details = errorData;
                        throw error;
                    });
                }

                // 204 No Content
                if (response.status === 204) return null;
                
                return response.json().then(function(data) {
                    // ── NORMALIZAÇÃO GLOBAL ─────────────────────────────────────
                    // Se o backend (Spring Boot) retornar um objeto de página,
                    // extraímos o 'content' para que os Services recebam um array limpo.
                    if (data && data.content && Array.isArray(data.content)) {
                        return data.content;
                    }
                    return data;
                });
            })
            .catch(function(err) {
                if (err instanceof TypeError) {
                    // TypeError indica falha de rede (fetch não alcançou o servidor)
                    consecutiveFailures++;
                    if (
                        consecutiveFailures >= CONNECTION_ALERT_THRESHOLD &&
                        !connectionAlertVisible &&
                        typeof NotificationSystem !== 'undefined'
                    ) {
                        connectionAlertVisible = true;
                        NotificationSystem.error(
                            'Não foi possível conectar ao servidor. Verifique sua conexão.',
                            'Conexão Indisponível',
                            6000
                        );
                    }
                }
                throw err;
            });
    }

    // ========== API PÚBLICA ==========

    return {
        /**
         * Realiza uma requisição (mock ou real conforme configuração)
         * @param {string} method   - GET, POST, PUT, DELETE
         * @param {string} endpoint - Ex: '/producers', '/producers/1'
         * @param {Object} [data]   - Body da requisição (para POST/PUT)
         * @returns {Promise}
         */
        request: function(method, endpoint, data) {
            if (config.USE_MOCK) {
                return mockRequest(method, endpoint, data);
            }
            return realRequest(method, endpoint, data);
        },

        /** Atalhos de conveniência */
        get: function(endpoint) {
            return this.request('GET', endpoint);
        },

        post: function(endpoint, data) {
            return this.request('POST', endpoint, data);
        },

        put: function(endpoint, data) {
            return this.request('PUT', endpoint, data);
        },

        patch: function(endpoint, data) {
            return this.request('PATCH', endpoint, data);
        },

        del: function(endpoint) {
            return this.request('DELETE', endpoint);
        },

        /**
         * Faz upload multipart/form-data (usado para fotos).
         * NÃO define Content-Type manualmente — o browser gera o boundary.
         * @param {string} endpoint - Ex: '/visits/1/photos'
         * @param {FormData} formData
         * @returns {Promise}
         */
        upload: function(endpoint, formData) {
            if (config.USE_MOCK) {
                return Promise.resolve(null);
            }
            var headers = { 'Accept': 'application/json' };
            if (!isPublicEndpoint(endpoint) && typeof TokenService !== 'undefined') {
                var token = TokenService.getToken();
                if (token) {
                    headers['Authorization'] = 'Bearer ' + token;
                }
            }
            return fetch(config.BASE_URL + endpoint, {
                method: 'POST',
                headers: headers,
                body: formData
            }).then(function(response) {
                if (!response.ok) {
                    return response.text().then(function(text) {
                        var errorData;
                        try { errorData = text ? JSON.parse(text) : {}; } catch (e) { errorData = { message: text }; }
                        var errorMsg = (errorData.messages && errorData.messages.length)
                            ? errorData.messages.join(' ')
                            : (errorData.error || errorData.message || ('Erro ' + response.status));
                        var error = new Error(errorMsg);
                        error.status = response.status;
                        error.details = errorData;
                        throw error;
                    });
                }
                if (response.status === 204) return null;
                
                return response.json().then(function(data) {
                    // Normalização idêntica para uploads que retornam listas/objetos
                    if (data && data.content && Array.isArray(data.content)) {
                        return data.content;
                    }
                    return data;
                });
            });
        },

        /** Verifica se está usando mock */
        isMock: function() {
            return config.USE_MOCK;
        },

        /**
         * Expõe o refresh de token para uso externo (SessionManager).
         * Usa a mesma função interna com fila anti-paralelo.
         * @returns {Promise<boolean>} true se o refresh teve sucesso
         */
        refreshTokens: function() {
            return attemptTokenRefresh();
        },

        /** Altera configuração em runtime (útil para testes) */
        configure: function(newConfig) {
            Object.assign(config, newConfig);
        },

        /** Retorna os headers de autenticação atuais */
        getHeaders: function(endpoint, acceptType) {
            return getAuthHeaders(endpoint || '/', acceptType);
        },
        /** Retorna a URL base configurada */
        getBaseUrl: function() {
            return config.BASE_URL;
        }
    };

})();

window.ApiClient = ApiClient;
