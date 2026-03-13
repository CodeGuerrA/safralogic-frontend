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

    function bindSummary(profile) {
        var avatar = byId('profileAvatarLarge');
        var name = byId('profileSummaryName');
        var role = byId('profileSummaryRole');
        var email = byId('profileSummaryEmail');
        var phone = byId('profileSummaryPhone');
        var department = byId('profileSummaryDepartment');
        var location = byId('profileSummaryLocation');

        if (avatar) avatar.textContent = profile.initials || 'SL';
        if (name) name.textContent = profile.name || '-';
        if (role) role.textContent = formatRole(profile.role);
        if (email) email.textContent = profile.email || '-';
        if (phone) phone.textContent = Formatter.formatPhone(profile.phone);
        if (department) department.textContent = profile.department || '-';
        if (location) location.textContent = profile.location || '-';
    }

    function bindForm(profile) {
        var form = byId('profileForm');
        if (!form) return;
        byId('profileName').value = profile.name || '';
        byId('profileRole').value = profile.role || '';
        byId('profileEmail').value = profile.email || '';
        byId('profilePhone').value = profile.phone || '';
        byId('profileDepartment').value = profile.department || '';
        byId('profileLocation').value = profile.location || '';
    }

    function collectFormPayload() {
        return {
            name: byId('profileName').value.trim(),
            role: byId('profileRole').value.trim(),
            email: byId('profileEmail').value.trim(),
            phone: byId('profilePhone').value.trim(),
            department: byId('profileDepartment').value.trim(),
            location: byId('profileLocation').value.trim()
        };
    }

    function validate(payload) {
        if (!payload.name || !payload.role || !payload.email) {
            return 'Preencha os campos obrigatorios (nome, cargo e e-mail).';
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
        if (!form || !saveBtn || !spinner || !btnText) return;

        var currentProfile = window.UserProfile.load();
        bindForm(currentProfile);
        bindSummary(currentProfile);

        form.addEventListener('submit', function(event) {
            event.preventDefault();
            showInlineFeedback('danger', '');
            byId('profileFeedback').classList.add('d-none');

            var payload = collectFormPayload();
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
    });
})();
