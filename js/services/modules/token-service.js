/**
 * SafraLogic — Token Service
 * 
 * Gerencia o armazenamento seguro de tokens (JWT).
 */
var TokenService = (function() {
    'use strict';

    var TOKEN_KEY = 'safraLogic_auth_token';

    function setToken(token) {
        localStorage.setItem(TOKEN_KEY, token);
    }

    function getToken() {
        return localStorage.getItem(TOKEN_KEY);
    }

    function clearToken() {
        localStorage.removeItem(TOKEN_KEY);
    }

    return {
        setToken: setToken,
        getToken: getToken,
        clearToken: clearToken
    };

})();

window.TokenService = TokenService;
