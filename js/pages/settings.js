/**
 * SafraLogic - Settings Page
 * Persists global UI preferences through UserSettings module.
 */
(function() {
    'use strict';

    function byId(id) {
        return document.getElementById(id);
    }

    function setLoading(button, spinner, textEl, loading) {
        if (!button || !spinner || !textEl) return;
        button.disabled = !!loading;
        spinner.classList.toggle('d-none', !loading);
        textEl.textContent = loading ? 'Salvando...' : 'Salvar configuracoes';
    }

    function showFeedback(type, message) {
        var el = byId('settingsFeedback');
        if (!el) return;
        el.className = 'alert mb-3 small';
        el.classList.add(type === 'success' ? 'alert-success' : 'alert-danger');
        el.textContent = message;
        el.classList.remove('d-none');
    }

    function hideFeedback() {
        var el = byId('settingsFeedback');
        if (!el) return;
        el.classList.add('d-none');
    }

    function collect() {
        return {
            compactMode: !!byId('settingCompactMode').checked,
            reducedMotion: !!byId('settingReducedMotion').checked,
            hideHeaderContext: !!byId('settingHideHeaderContext').checked,
            autoCollapseSidebar: !!byId('settingAutoCollapseSidebar').checked,
            notificationDuration: byId('settingNotificationDuration').value
        };
    }

    function bind(settings) {
        byId('settingCompactMode').checked = !!settings.compactMode;
        byId('settingReducedMotion').checked = !!settings.reducedMotion;
        byId('settingHideHeaderContext').checked = !!settings.hideHeaderContext;
        byId('settingAutoCollapseSidebar').checked = !!settings.autoCollapseSidebar;
        byId('settingNotificationDuration').value = settings.notificationDuration || 'normal';
    }

    function getNotificationDurationMs(mode) {
        if (mode === 'short') return 2000;
        if (mode === 'long') return 6000;
        return 4000;
    }

    document.addEventListener('DOMContentLoaded', function() {
        if (!window.UserSettings) return;

        var form = byId('settingsForm');
        var saveBtn = byId('saveSettingsBtn');
        var spinner = byId('saveSettingsSpinner');
        var btnText = byId('saveSettingsBtnText');
        var resetBtn = byId('resetSettingsBtn');
        if (!form || !saveBtn || !spinner || !btnText || !resetBtn) return;

        bind(window.UserSettings.load());

        form.addEventListener('submit', function(event) {
            event.preventDefault();
            hideFeedback();
            setLoading(saveBtn, spinner, btnText, true);

            setTimeout(function() {
                try {
                    var payload = collect();
                    var saved = window.UserSettings.save(payload);
                    bind(saved);
                    showFeedback('success', 'Configurações atualizadas com sucesso.');
                    if (typeof NotificationSystem !== 'undefined') {
                        NotificationSystem.success(
                            'Preferências globais aplicadas.',
                            'Configurações salvas',
                            getNotificationDurationMs(saved.notificationDuration)
                        );
                    }
                } catch (err) {
                    console.error('[SettingsPage] Falha ao salvar configurações:', err);
                    showFeedback('danger', 'Não foi possível salvar as configurações.');
                    if (typeof NotificationSystem !== 'undefined') {
                        NotificationSystem.error('Não foi possível salvar as configurações.', 'Erro ao salvar', 4500);
                    }
                } finally {
                    setLoading(saveBtn, spinner, btnText, false);
                }
            }, 200);
        });

        resetBtn.addEventListener('click', function() {
            hideFeedback();
            try {
                var defaults = window.UserSettings.reset();
                bind(defaults);
                showFeedback('success', 'Configurações restauradas para o padrão.');
                if (typeof NotificationSystem !== 'undefined') {
                    NotificationSystem.info('Preferências restauradas.', 'Padrão aplicado', 3200);
                }
            } catch (err) {
                console.error('[SettingsPage] Falha ao restaurar padrão:', err);
                showFeedback('danger', 'Não foi possível restaurar o padrão.');
            }
        });
    });
})();
