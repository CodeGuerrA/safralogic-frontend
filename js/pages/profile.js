/**
 * SafraLogic - Profile Page
 * Handles profile form state and persistence via UserProfile local storage module.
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
        textEl.textContent = loading ? 'Salvando...' : 'Salvar alteracoes';
    }

    function showInlineFeedback(type, message) {
        var feedback = byId('profileFeedback');
        if (!feedback) return;
        feedback.className = 'alert mb-0 small';
        feedback.classList.add(type === 'success' ? 'alert-success' : 'alert-danger');
        feedback.textContent = message;
    }

    var ROLE_LABELS = {
        'AGRONOMO': 'Agrônomo',
        'DEV': 'Desenvolvedor'
    };

    function formatRole(role) {
        return ROLE_LABELS[String(role || '').toUpperCase()] || role || '-';
    }

    function emailLooksValid(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
    }

    function slugifyName(name) {
        var normalized = String(name || '').trim().toLowerCase();
        if (typeof normalized.normalize === 'function') {
            normalized = normalized.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        }
        normalized = normalized.replace(/[^\w\s.-]/g, ' ').replace(/\s+/g, '.').replace(/\.+/g, '.').replace(/^\./, '').replace(/\.$/, '');
        return normalized || 'usuario';
    }

    function resolveUsername(profile) {
        if (profile && profile.username) return String(profile.username).trim().toLowerCase();
        if (profile && profile.email && String(profile.email).indexOf('@') !== -1) {
            return String(profile.email).split('@')[0].trim().toLowerCase();
        }
        return slugifyName(profile && profile.name ? profile.name : '');
    }

    function bindSummary(profile) {
        var avatar = byId('profileAvatarLarge');
        var username = byId('profileSummaryUsername');
        var role = byId('profileSummaryRole');
        var email = byId('profileSummaryEmail');
        var phone = byId('profileSummaryPhone');

        if (avatar) avatar.textContent = profile.initials || 'SL';
        if (username) username.textContent = resolveUsername(profile);
        if (role) role.textContent = formatRole(profile.role);
        if (email) email.textContent = profile.email || '-';
        if (phone) phone.textContent = Formatter.formatPhone(profile.phone);
    }

    function bindForm(profile) {
        var form = byId('profileForm');
        if (!form) return;
        byId('profileRole').value = profile.role || '';
        byId('profileEmail').value = profile.email || '';
        byId('profilePhone').value = profile.phone || '';
    }

    function collectFormPayload(currentProfile) {
        return {
            name: (currentProfile && currentProfile.name) ? currentProfile.name : '',
            username: resolveUsername({
                username: currentProfile ? currentProfile.username : '',
                email: byId('profileEmail').value.trim(),
                name: currentProfile ? currentProfile.name : ''
            }),
            userId: (currentProfile && currentProfile.userId) ? currentProfile.userId : '',
            role: byId('profileRole').value.trim(),
            email: byId('profileEmail').value.trim(),
            phone: byId('profilePhone').value.trim(),
            department: (currentProfile && currentProfile.department) ? currentProfile.department : '',
            location: (currentProfile && currentProfile.location) ? currentProfile.location : ''
        };
    }

    function validate(payload) {
        if (!payload.role || !payload.email) {
            return 'Preencha os campos obrigatorios (cargo e e-mail).';
        }
        if (!emailLooksValid(payload.email)) {
            return 'Informe um e-mail valido.';
        }
        return '';
    }

    document.addEventListener('DOMContentLoaded', function() {
        if (!window.UserProfile) return;

        var form = byId('profileForm');
        var saveBtn = byId('saveProfileBtn');
        var spinner = byId('saveProfileSpinner');
        var btnText = byId('saveProfileBtnText');
        var resetPasswordBtn = byId('resetPasswordBtn');
        if (!form || !saveBtn || !spinner || !btnText) return;

        var currentProfile = window.UserProfile.load();
        bindForm(currentProfile);
        bindSummary(currentProfile);

        form.addEventListener('submit', function(event) {
            event.preventDefault();
            showInlineFeedback('danger', '');
            byId('profileFeedback').classList.add('d-none');

            var payload = collectFormPayload(currentProfile);
            var validationError = validate(payload);
            if (validationError) {
                showInlineFeedback('danger', validationError);
                byId('profileFeedback').classList.remove('d-none');
                if (typeof NotificationSystem !== 'undefined') {
                    NotificationSystem.error(validationError, 'Dados invalidos', 4500);
                }
                return;
            }

            setLoading(saveBtn, spinner, btnText, true);

            setTimeout(function() {
                try {
                    var saved = window.UserProfile.save(payload);
                    currentProfile = saved;
                    bindSummary(saved);
                    showInlineFeedback('success', 'Perfil atualizado com sucesso.');
                    byId('profileFeedback').classList.remove('d-none');
                    if (typeof NotificationSystem !== 'undefined') {
                        NotificationSystem.success('Perfil atualizado com sucesso.', 'Dados salvos', 3200);
                    }
                } catch (err) {
                    console.error('[ProfilePage] Falha ao salvar perfil:', err);
                    showInlineFeedback('danger', 'Nao foi possivel salvar o perfil. Tente novamente.');
                    byId('profileFeedback').classList.remove('d-none');
                    if (typeof NotificationSystem !== 'undefined') {
                        NotificationSystem.error('Nao foi possivel salvar o perfil.', 'Falha ao salvar', 4500);
                    }
                } finally {
                    setLoading(saveBtn, spinner, btnText, false);
                }
            }, 250);
        });

        if (resetPasswordBtn) {
            resetPasswordBtn.addEventListener('click', function() {
                var tokenInfo = (typeof TokenService !== 'undefined' && typeof TokenService.getUserInfo === 'function')
                    ? TokenService.getUserInfo()
                    : null;
                var userId = (tokenInfo && (tokenInfo.userId || tokenInfo.id)) || currentProfile.userId || '';

                if (!userId) {
                    if (typeof NotificationSystem !== 'undefined') {
                        NotificationSystem.warning('Nao foi possivel identificar o usuario logado para resetar a senha.', 'Usuario nao identificado', 4500);
                    }
                    return;
                }

                sessionStorage.setItem('safraLogic_set_password_userId', String(userId));
                window.location.href = '../set-password.html';
            });
        }
    });
})();
