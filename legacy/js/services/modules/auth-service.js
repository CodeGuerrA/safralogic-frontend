/**
 * SafraLogic — Authentication Service
 * 
 * Responsável por gerenciar o login, logout e sessão do usuário.
 */
var AuthService = (function() {
    'use strict';

    /**
     * Realiza o login do usuário
     * @param {string} username - Nome de usuário
     * @param {string} password - Senha
     * @returns {Promise}
     */
    function login(username, password) {
        // Garante que nenhum token antigo seja enviado no header da requisição de login.
        // Spring Security rejeita com 401 se receber um Bearer token inválido,
        // mesmo em endpoints .permitAll().
        if (typeof TokenService !== 'undefined') {
            TokenService.clearTokens();
        }
        return ApiClient.post('/auth/login', {
            username: username,
            password: password
        }).then(function(response) {
            if (response && response.accessToken) {
                TokenService.setTokens(response.accessToken, response.refreshToken);
                // Inicia o monitoramento proativo de sessão após login bem-sucedido
                if (typeof SessionManager !== 'undefined') {
                    SessionManager.start();
                }
            }
            return response;
        });
    }

    /**
     * Realiza o logout do sistema
     */
    function logout() {
        // Para o monitoramento proativo antes de qualquer limpeza
        if (typeof SessionManager !== 'undefined') {
            SessionManager.stop();
        }
        const refreshToken = TokenService.getRefreshToken();
        const finalize = () => {
            TokenService.clearTokens();
            var inViews = window.location.pathname.indexOf('/views/') !== -1;
            window.location.href = inViews ? '../index.html' : 'index.html';
        };

        if (refreshToken) {
            return ApiClient.post('/auth/logout', { refreshToken: refreshToken })
                .then(finalize)
                .catch(err => {
                    console.error('Erro ao invalidar token no logout:', err);
                    finalize();
                });
        } else {
            finalize();
            return Promise.resolve();
        }
    }

    /**
     * Verifica se o usuário está autenticado
     * @returns {boolean}
     */
    function isAuthenticated() {
        return !!TokenService.getAccessToken();
    }

    return {
        login: login,
        logout: logout,
        isAuthenticated: isAuthenticated
    };

})();

// Exportar globalmente
window.AuthService = AuthService;
