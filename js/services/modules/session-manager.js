/**
 * SafraLogic — Session Manager (Refresh Proativo)
 *
 * Responsável por renovar o access token ANTES de ele expirar,
 * detectando se o usuário ainda está ativo na plataforma.
 *
 * CICLO DE VIDA:
 *   1. start()  → chamado após login bem-sucedido e após cada refresh
 *   2. Parseia o exp do JWT para saber quando o token expira
 *   3. Agenda timer para (75% da vida útil do token)
 *   4. Timer dispara → verifica atividade:
 *      - Ativo  → refresh silencioso → start() novamente
 *      - Inativo → aviso 60s → redireciona para login
 *   5. stop()   → chamado no logout
 *
 * DEPENDÊNCIAS (carregadas antes deste script nos HTMLs):
 *   - token-service.js  (TokenService)
 *   - api-client.js     (ApiClient.refreshTokens)
 *   - notification-system.js (NotificationSystem — opcional para aviso)
 */
var SessionManager = (function() {
    'use strict';

    // ═══════════════════ CONFIGURAÇÃO ════════════════════════════════
    var CFG = {
        REFRESH_THRESHOLD:    0.75,        // Refresh quando 75% da vida útil passou
        IDLE_TIMEOUT_MS:      15 * 60000,  // 15 min sem interação → sessão não é renovada
        WARN_BEFORE_EXPIRE_MS: 60000,      // Aviso 60 segundos antes de encerrar
        ACTIVITY_THROTTLE_MS:  30000,      // Atualiza lastActivity no máx a cada 30s
        MIN_REFRESH_INTERVAL_MS: 60000     // Nunca refreshar mais rápido que 1 min
    };

    // ═══════════════════ CHAVES DO STORAGE ═══════════════════════════
    // Idênticas às de token-service.js — mantidas em sincronia.
    var ACCESS_TOKEN_KEY  = 'safraLogic_access_token';
    var REFRESH_TOKEN_KEY = 'safraLogic_refresh_token';

    // ═══════════════════ ESTADO INTERNO ══════════════════════════════
    var lastActivity    = Date.now();
    var throttleTs      = 0;
    var lastRefreshAt   = 0;
    var isRunning       = false;

    var refreshTimer    = null;
    var warningTimer    = null;
    var expireTimer     = null;

    // ═══════════════════ ACESSO AO STORAGE ═══════════════════════════
    // Funções de fallback que funcionam mesmo sem o TokenService carregado.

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
     * Extrai o timestamp de expiração (em ms) do payload do JWT.
     * JWT = base64url(header) . base64url(payload) . signature
     * @param {string} token
     * @returns {number|null} Timestamp em ms ou null se inválido
     */
    function parseTokenExpiry(token) {
        try {
            var parts = token.split('.');
            if (parts.length !== 3) return null;

            // base64url → base64 padrão
            var b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
            // Adicionar padding se necessário
            while (b64.length % 4 !== 0) b64 += '=';

            var payload = JSON.parse(atob(b64));
            return payload.exp ? (payload.exp * 1000) : null;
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

    // ═══════════════════ TIMERS ═══════════════════════════════════════

    function clearTimers() {
        if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
        if (warningTimer) { clearTimeout(warningTimer); warningTimer = null; }
        if (expireTimer)  { clearTimeout(expireTimer);  expireTimer  = null; }
    }

    // ═══════════════════ ATIVIDADE DO USUÁRIO ════════════════════════

    function onActivity() {
        var now = Date.now();

        // Throttle: não atualizar mais rápido que ACTIVITY_THROTTLE_MS
        if (now - throttleTs < CFG.ACTIVITY_THROTTLE_MS) return;
        throttleTs   = now;
        lastActivity = now;

        // Se havia um timer de expiração por inatividade, o usuário "voltou"
        // → cancelar aviso e fazer refresh imediatamente
        if (warningTimer || expireTimer) {
            clearTimers();
            if (isRunning) {
                doProactiveRefresh();
            }
        }
    }

    function isUserActive() {
        return (Date.now() - lastActivity) < CFG.IDLE_TIMEOUT_MS;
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

    /**
     * Faz o refresh usando o ApiClient (que possui a fila anti-paralelo).
     * Fallback para fetch direto se ApiClient não estiver disponível.
     */
    function doProactiveRefresh() {
        var now = Date.now();

        // Proteção extra: não refreshar mais rápido que 1 min
        if (now - lastRefreshAt < CFG.MIN_REFRESH_INTERVAL_MS) {
            start(); // Só reagendar
            return;
        }
        lastRefreshAt = now;

        // Caminho preferencial: usar ApiClient (tem a fila de waiters)
        if (typeof ApiClient !== 'undefined' && typeof ApiClient.refreshTokens === 'function') {
            ApiClient.refreshTokens()
                .then(function(success) {
                    if (success) {
                        start(); // Token renovado → reinicia o ciclo
                    } else {
                        redirectToLogin();
                    }
                })
                .catch(function() {
                    redirectToLogin();
                });
            return;
        }

        // Fallback: fetch direto (quando ApiClient não está carregado)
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
            // Falha de rede: não deslogar (usuário pode ter perdido Wi-Fi momentaneamente)
            // Simplesmente reagendar para tentar novamente
            if (isRunning) start();
        });
    }

    /**
     * Agenda aviso + expiração quando o usuário está inativo.
     * @param {number} msUntilExpiry - ms restantes até o token expirar
     */
    function scheduleIdleExpiry(msUntilExpiry) {
        clearTimers();

        var warnAt = msUntilExpiry - CFG.WARN_BEFORE_EXPIRE_MS;

        if (warnAt > 0) {
            // Ainda há tempo antes do aviso
            warningTimer = setTimeout(function() {
                showIdleWarning();
                expireTimer = setTimeout(redirectToLogin, CFG.WARN_BEFORE_EXPIRE_MS);
            }, warnAt);

        } else if (msUntilExpiry > 500) {
            // Já está no período de aviso, mas ainda não expirou
            showIdleWarning();
            expireTimer = setTimeout(redirectToLogin, msUntilExpiry);

        } else {
            // Expirado ou prestes a expirar
            redirectToLogin();
        }
    }

    function showIdleWarning() {
        if (typeof NotificationSystem !== 'undefined') {
            NotificationSystem.warning(
                'Você ficou inativo. Sua sessão será encerrada em 60 segundos.',
                'Sessão Encerrando',
                CFG.WARN_BEFORE_EXPIRE_MS
            );
        } else {
            console.warn('[SessionManager] Sessão encerrará por inatividade em 60s.');
        }
    }

    /**
     * Handler do timer proativo.
     * Disparado quando chegou a hora de verificar se deve renovar.
     */
    function onProactiveRefreshTimer() {
        refreshTimer = null;
        if (!isRunning) return;

        if (isUserActive()) {
            // Usuário está ativo → renovar silenciosamente
            doProactiveRefresh();
        } else {
            // Usuário inativo → verificar quanto tempo resta e agendar expiração
            var token = _getToken();
            if (!token) { redirectToLogin(); return; }

            var expiry = parseTokenExpiry(token);
            if (!expiry) { redirectToLogin(); return; }

            scheduleIdleExpiry(expiry - Date.now());
        }
    }

    // ═══════════════════ API PÚBLICA ════════════════════════════════

    /**
     * Inicia (ou reinicia) o ciclo de refresh proativo.
     * Deve ser chamado após login e após cada refresh bem-sucedido.
     */
    function start() {
        clearTimers();
        isRunning    = true;
        lastActivity = Date.now(); // Considera o usuário ativo ao iniciar

        var token = _getToken();
        if (!token) {
            isRunning = false;
            return;
        }

        var expiry = parseTokenExpiry(token);
        if (!expiry) {
            // Token sem exp (improvável com Keycloak) — tentar refresh em 4 min
            refreshTimer = setTimeout(onProactiveRefreshTimer, 4 * 60000);
            return;
        }

        var now           = Date.now();
        var totalLifetime = expiry - (expiry - (Date.now() + 300000)); // estimativa fallback
        var timeRemaining = expiry - now;

        if (timeRemaining <= 0) {
            // Token já expirado — o refresh reativo do ApiClient vai tratar na próxima request
            // Mas agenda aviso/expiração para o SessionManager
            scheduleIdleExpiry(0);
            return;
        }

        // Agendamento do refresh proativo:
        // Dispara quando (1 - REFRESH_THRESHOLD) do tempo restante tiver passado
        // Ex: timeRemaining = 300s, THRESHOLD = 0.75 → delay = 300 * 0.25 = 75s
        //     Timer dispara 75s antes do token expirar
        var refreshDelay = timeRemaining * (1 - CFG.REFRESH_THRESHOLD);
        refreshDelay = Math.max(refreshDelay, CFG.MIN_REFRESH_INTERVAL_MS);
        refreshDelay = Math.min(refreshDelay, timeRemaining - 5000); // Sempre antes de expirar

        refreshTimer = setTimeout(onProactiveRefreshTimer, refreshDelay);
    }

    /**
     * Para todos os timers e o tracking de atividade.
     * Deve ser chamado no logout.
     */
    function stop() {
        clearTimers();
        isRunning = false;
        stopActivityTracking();
    }

    // ═══════════════════ AUTO-INICIALIZAÇÃO ══════════════════════════
    // Inicia o tracking de atividade imediatamente (document já existe).
    // Agenda o start() logo que o script carrega, se houver token presente.
    startActivityTracking();

    // Scripts no final do <body> executam com o DOM pronto.
    // Se o token já existe (navegação entre páginas protegidas), inicia agora.
    (function autoStart() {
        var token = _getToken();
        if (token) {
            start();
        }
    })();

    // ═══════════════════ EXPORTS ══════════════════════════════════════
    return {
        start: start,
        stop:  stop,
        isUserActive: isUserActive
    };

})();

window.SessionManager = SessionManager;
