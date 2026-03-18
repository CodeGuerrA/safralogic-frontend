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

    /**
     * Decodifica o payload do JWT e retorna dados do usuário logado.
     * Campos extraídos do Keycloak: name, email, preferred_username, realm_access.roles
     */
    function getUserInfo() {
        var token = getAccessToken();
        if (!token) return null;
        try {
            var parts = token.split('.');
            if (parts.length !== 3) return null;
            var payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));

            var name = payload.name ||
                [payload.given_name, payload.family_name].filter(Boolean).join(' ') ||
                payload.preferred_username || '';

            var email = payload.email || '';

            var ignoredRoles = ['default-roles-safra-logic', 'offline_access', 'uma_authorization'];
            var roles = (payload.realm_access && Array.isArray(payload.realm_access.roles))
                ? payload.realm_access.roles.filter(function(r) { return ignoredRoles.indexOf(r) === -1; })
                : [];
            var role = roles.length > 0 ? roles[0] : '';

            return {
                name: name,
                email: email,
                role: role,
                preferred_username: payload.preferred_username || '',
                username: payload.preferred_username || '',
                userId: payload.sub || payload.userId || payload.id || ''
            };
        } catch (e) {
            return null;
        }
    }

    return {
        setTokens:       setTokens,
        getAccessToken:  getAccessToken,
        getRefreshToken: getRefreshToken,
        clearTokens:     clearTokens,
        getUserInfo:     getUserInfo,
        // Aliases de compatibilidade
        getToken:  getAccessToken,
        setToken:  function(t) { setTokens(t, null); },
        clearToken: clearTokens
    };

})();

window.TokenService = TokenService;
