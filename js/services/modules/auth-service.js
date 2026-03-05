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
        // Envia as credenciais para o backend via ApiClient
        return ApiClient.post('/auth/login', {
            username: username,
            password: password
        }).then(function(response) {
            // Sucesso no login, salvar token
            if (response && response.accessToken) {
                TokenService.setToken(response.accessToken);
            }
            return response;
        });
    }

    /**
     * Realiza o logout do usuário
     */
    function logout() {
        TokenService.clearToken();
        // Redirecionar para login
        if (typeof TransitionSystem !== 'undefined') {
            TransitionSystem.navigate('index.html');
        } else {
            window.location.href = 'index.html';
        }
    }

    /**
     * Verifica se o usuário está autenticado
     * @returns {boolean}
     */
    function isAuthenticated() {
        return !!TokenService.getToken();
    }

    return {
        login: login,
        logout: logout,
        isAuthenticated: isAuthenticated
    };

})();

// Exportar globalmente
window.AuthService = AuthService;
