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
        USE_MOCK: false,                    // Mudado para false para usar o backend Spring Boot
        BASE_URL: 'http://localhost:8082/api/v1', // URL base do backend atualizada com a versão v1
        LATENCY: 50                         // Latência simulada do mock (ms)
    };

    // ========== HEADERS ==========

    /**
     * Retorna headers de autenticação para requisições reais.
     * Quando o backend real estiver pronto, inclua o token JWT aqui.
     */
    function getAuthHeaders() {
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        };
        
        // Adicionando o token JWT
        if (typeof TokenService !== 'undefined') {
            const token = TokenService.getToken();
            if (token) {
                headers['Authorization'] = 'Bearer ' + token;
            }
        }
        
        return headers;
    }

    // ========== TRANSPORTE MOCK ==========

    /**
     * Roteia para o MockBackend e simula latência de rede
     */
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

    // ========== TRANSPORTE REAL ==========

    var consecutiveFailures = 0;
    var CONNECTION_ALERT_THRESHOLD = 3;
    var connectionAlertVisible = false;

    /**
     * Faz requisição HTTP real com fetch.
     * Inclui interceptor de conexão: após 3 falhas consecutivas,
     * exibe notificação de erro ao usuário.
     */
    function realRequest(method, endpoint, data) {
        const options = {
            method: method,
            headers: getAuthHeaders()
        };

        if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
            options.body = JSON.stringify(data);
        }

        return fetch(config.BASE_URL + endpoint, options)
            .then(function(response) {
                consecutiveFailures = 0; // reset em qualquer resposta do servidor
                connectionAlertVisible = false;
                if (!response.ok) {
                    return response.json().then(function(err) {
                        const error = new Error(err.message || 'Erro na requisição');
                        error.status = response.status;
                        error.details = err;
                        throw error;
                    });
                }
                // 204 No Content
                if (response.status === 204) return null;
                return response.json();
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
         * @param {string} method - GET, POST, PUT, DELETE
         * @param {string} endpoint - Ex: '/producers', '/producers/1'
         * @param {Object} [data] - Body da requisição (para POST/PUT)
         * @returns {Promise}
         */
        request: function(method, endpoint, data) {
            if (config.USE_MOCK) {
                return mockRequest(method, endpoint, data);
            }
            return realRequest(method, endpoint, data);
        },

        /**
         * Atalhos de conveniência
         */
        get: function(endpoint) {
            return this.request('GET', endpoint);
        },

        post: function(endpoint, data) {
            return this.request('POST', endpoint, data);
        },

        put: function(endpoint, data) {
            return this.request('PUT', endpoint, data);
        },

        del: function(endpoint) {
            return this.request('DELETE', endpoint);
        },

        /**
         * Verifica se está usando mock
         */
        isMock: function() {
            return config.USE_MOCK;
        },

        /**
         * Altera configuração em runtime (útil para testes)
         */
        configure: function(newConfig) {
            Object.assign(config, newConfig);
        }
    };

})();

window.ApiClient = ApiClient;
