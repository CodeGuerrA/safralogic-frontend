/**
 * SafraLogic — Session Manager (Refresh na Expiração com Tolerância Dinâmica)
 *
 * Ciclo do Token e Inatividade:
 * - O sistema lê as informações de `iat` (emissão) e `exp` (expiração) do Access Token (JWT).
 * - A diferença entre os dois resulta no "Tempo de Vida Total" (Lifespan) do token.
 * - O sistema agenda um cronômetro para disparar apenas quando o token estiver expirando.
 * - Ao expirar, verifica o último movimento do usuário (mouse, teclado, clique).
 * - Se a inatividade for MAIOR ou IGUAL ao tempo de vida total do token (ex: 15min), desloga.
 * - Se a inatividade for MENOR que o tempo de vida total (usuário interagiu), renova o token.
 */
var SessionManager = (function() {
    'use strict';

    // ═══════════════════ CONFIGURAÇÃO ════════════════════════════════
    var CFG = {
        // Freio de performance para não registrar todos os movimentos de mouse por segundo
        ACTIVITY_THROTTLE_MS: 30000       
    };

    // ═══════════════════ CHAVES DO STORAGE ═══════════════════════════
    var ACCESS_TOKEN_KEY  = 'safraLogic_access_token';
    var REFRESH_TOKEN_KEY = 'safraLogic_refresh_token';

    // ═══════════════════ ESTADO INTERNO ══════════════════════════════
    var lastActivity    = Date.now();
    var throttleTs      = 0;
    var isRunning       = false;
    var refreshTimer    = null;

    // ═══════════════════ ACESSO AO STORAGE ═══════════════════════════
    function _getToken() {
        return (typeof TokenService !== 'undefined')
            ? TokenService.getAccessToken()
            : sessionStorage.getItem(ACCESS_TOKEN_KEY);
    }

    function _getRefreshToken() {
        return (typeof TokenService !== 'undefined')
            ? TokenService.getRefreshToken()
            : sessionStorage.getItem(REFRESH_TOKEN_KEY);
    }

    function _setTokens(access, refresh) {
        if (typeof TokenService !== 'undefined') {
            TokenService.setTokens(access, refresh);
        } else {
            sessionStorage.setItem(ACCESS_TOKEN_KEY, access);
            if (refresh) sessionStorage.setItem(REFRESH_TOKEN_KEY, refresh);
        }
    }

    function _clearTokens() {
        if (typeof TokenService !== 'undefined') {
            TokenService.clearTokens();
        } else {
            sessionStorage.removeItem(ACCESS_TOKEN_KEY);
            sessionStorage.removeItem(REFRESH_TOKEN_KEY);
        }
    }

    // ═══════════════════ PARSING DO JWT ══════════════════════════════
    
    /**
     * Extrai os dados completos de expiração e emissão do JWT.
     * @returns {Object|null} { exp: ms, iat: ms, lifespan: ms }
     */
    function parseTokenData(token) {
        try {
            var parts = token.split('.');
            if (parts.length !== 3) return null;

            var b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
            while (b64.length % 4 !== 0) b64 += '=';

            var payload = JSON.parse(atob(b64));
            
            // Para ter a tolerância exata, precisamos saber quando o token foi emitido (iat) e quando expira (exp)
            if (!payload.exp || !payload.iat) return null;

            var expMs = payload.exp * 1000;
            var iatMs = payload.iat * 1000;
            var lifespanMs = expMs - iatMs;

            return {
                exp: expMs,
                iat: iatMs,
                lifespan: lifespanMs
            };
        } catch (e) {
            return null;
        }
    }

    // ═══════════════════ REDIRECT ════════════════════════════════════
    function redirectToLogin() {
        _clearTokens();
        var inViews = window.location.pathname.indexOf('/views/') !== -1;
        window.location.replace(inViews ? '../index.html' : 'index.html');
    }

    // ═══════════════════ ATIVIDADE DO USUÁRIO ════════════════════════
    function onActivity() {
        var now = Date.now();
        if (now - throttleTs < CFG.ACTIVITY_THROTTLE_MS) return;
        
        throttleTs   = now;
        lastActivity = now;
    }

    var ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];

    function startActivityTracking() {
        ACTIVITY_EVENTS.forEach(function(evt) {
            document.addEventListener(evt, onActivity, { passive: true });
        });
    }

    function stopActivityTracking() {
        ACTIVITY_EVENTS.forEach(function(evt) {
            document.removeEventListener(evt, onActivity);
        });
    }

    // ═══════════════════ LÓGICA DE REFRESH ═══════════════════════════

    function doRefreshRequest() {
        if (typeof ApiClient !== 'undefined' && typeof ApiClient.refreshTokens === 'function') {
            ApiClient.refreshTokens()
                .then(function(success) {
                    if (success) {
                        start();
                    } else {
                        redirectToLogin();
                    }
                })
                .catch(function() {
                    redirectToLogin();
                });
            return;
        }

        var refreshToken = _getRefreshToken();
        if (!refreshToken) { redirectToLogin(); return; }

        fetch('http://localhost:8082/api/v1/auth/refresh-token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ refreshToken: refreshToken })
        })
        .then(function(res) {
            if (res.ok) {
                return res.json().then(function(data) {
                    if (data.accessToken) {
                        _setTokens(data.accessToken, data.refreshToken);
                        start();
                    } else {
                        redirectToLogin();
                    }
                });
            } else {
                redirectToLogin();
            }
        })
        .catch(function() {
            // Em caso de falha de rede tenta novamente em 5 segundos se a aba não fechou
            if (isRunning) {
                refreshTimer = setTimeout(doRefreshRequest, 5000);
            }
        });
    }

    /**
     * Handler que é chamado exatamente quando o Token está expirando.
     * @param {number} tokenLifespanMs - O tempo de vida total configurado no backend para este token
     */
    function onTokenExpireTimer(tokenLifespanMs) {
        refreshTimer = null;
        if (!isRunning) return;

        var timeSinceLastActivity = Date.now() - lastActivity;

        // Tolerância de inatividade: se o usuário ficou inativo por um tempo igual 
        // ou maior que a vida inteira do token, ele está ausente e deve ser deslogado.
        if (timeSinceLastActivity >= tokenLifespanMs) {
            console.warn('[SessionManager] O token expirou e a inatividade do usuário superou a vida útil do token. Encerrando sessão.');
            redirectToLogin();
        } else {
            console.log('[SessionManager] O token expirou, mas o usuário esteve ativo durante a vida útil deste token. Fazendo refresh.');
            doRefreshRequest();
        }
    }

    // ═══════════════════ API PÚBLICA ════════════════════════════════

    function start() {
        if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
        isRunning = true;

        var token = _getToken();
        if (!token) {
            isRunning = false;
            return;
        }

        var tokenData = parseTokenData(token);
        if (!tokenData) {
            // Fallback: se por algum motivo bizarro o token não vier com exp ou iat
            // Tentaremos renovar a cada 5 min com uma tolerância de 15 minutos fixa de emergência.
            refreshTimer = setTimeout(function() { 
                onTokenExpireTimer(15 * 60000); 
            }, 5 * 60000);
            return;
        }

        var now = Date.now();
        var timeRemaining = tokenData.exp - now;

        if (timeRemaining <= 0) {
            // Token já expirou. Avalia imediatamente passando o lifespan do token antigo.
            onTokenExpireTimer(tokenData.lifespan);
            return;
        }

        // Aguarda passar o tempo do access token (acordamos 5 segundos antes dele morrer
        // para dar tempo da requisição de refresh ir e voltar e não dar erro de API para o usuário)
        var delay = Math.max(0, timeRemaining - 5000);
        
        // Passamos dinamicamente a vida do token para a validação futura
        refreshTimer = setTimeout(function() {
            onTokenExpireTimer(tokenData.lifespan);
        }, delay);
    }

    function stop() {
        if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
        isRunning = false;
        stopActivityTracking();
    }

    // ═══════════════════ AUTO-INICIALIZAÇÃO ══════════════════════════
    startActivityTracking();

    (function autoStart() {
        var token = _getToken();
        if (token) {
            // Registra a atividade inicial do start (simula que ele acabou de mexer)
            lastActivity = Date.now();
            start();
        }
    })();

    // ═══════════════════ EXPORTS ══════════════════════════════════════
    return {
        start: start,
        stop:  stop
    };

})();

window.SessionManager = SessionManager;