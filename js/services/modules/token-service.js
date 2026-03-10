/**
 * SafraLogic — Token Service
 *
 * Gerencia o armazenamento de tokens JWT.
 *
 * SEGURANÇA: Utiliza sessionStorage em vez de localStorage.
 * - sessionStorage é limpo automaticamente ao fechar a aba/janela do navegador.
 * - Tokens não persistem entre sessões, reduzindo a janela de exposição.
 * - Para sistemas B2B como o SafraLogic, isso é o padrão adequado.
 *   A solução definitiva contra XSS seria httpOnly cookies (requer mudança no backend).
 */
var TokenService = (function() {
    'use strict';

    // Chave usada também em auth-guard.js — manter sincronizadas se alterar.
    var ACCESS_TOKEN_KEY  = 'safraLogic_access_token';
    var REFRESH_TOKEN_KEY = 'safraLogic_refresh_token';

    function setTokens(accessToken, refreshToken) {
        sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
        if (refreshToken) {
            sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
        }
    }

    function getAccessToken() {
        return sessionStorage.getItem(ACCESS_TOKEN_KEY);
    }

    function getRefreshToken() {
        return sessionStorage.getItem(REFRESH_TOKEN_KEY);
    }

    function clearTokens() {
        sessionStorage.removeItem(ACCESS_TOKEN_KEY);
        sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    }

    return {
        setTokens:       setTokens,
        getAccessToken:  getAccessToken,
        getRefreshToken: getRefreshToken,
        clearTokens:     clearTokens,
        // Aliases de compatibilidade
        getToken:  getAccessToken,
        setToken:  function(t) { setTokens(t, null); },
        clearToken: clearTokens
    };

})();

window.TokenService = TokenService;
