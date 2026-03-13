/**
 * SafraLogic — Set Password Page
 * Exibe formulário para o usuário definir uma senha permanente
 * após login com senha temporária.
 *
 * Pré-condição: sessionStorage deve conter 'safraLogic_set_password_userId'.
 * Se não houver, redireciona para o login.
 */
document.addEventListener('DOMContentLoaded', function() {
    'use strict';

    var SESSION_KEY = 'safraLogic_set_password_userId';
    var PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    // Guarda de rota: sem userId no sessionStorage, volta ao login
    var userId = sessionStorage.getItem(SESSION_KEY);
    if (!userId) {
        window.location.href = 'index.html';
        return;
    }

    // Toggles de visibilidade
    function wireToggle(toggleId, inputId) {
        var btn = document.getElementById(toggleId);
        var input = document.getElementById(inputId);
        if (!btn || !input) return;
        btn.addEventListener('click', function() {
            var isPassword = input.type === 'password';
            input.type = isPassword ? 'text' : 'password';
            btn.querySelector('i').classList.toggle('fa-eye', !isPassword);
            btn.querySelector('i').classList.toggle('fa-eye-slash', isPassword);
        });
    }
    wireToggle('toggleNewPassword', 'newPassword');
    wireToggle('toggleConfirmPassword', 'confirmPassword');

    function showFeedback(type, message) {
        var el = document.getElementById('setPasswordFeedback');
        if (!el) return;
        el.className = 'alert small mb-3 ' + (type === 'success' ? 'alert-success' : 'alert-danger');
        el.textContent = message;
        el.classList.remove('d-none');
    }

    function setLoading(loading) {
        var btn = document.getElementById('setPasswordBtn');
        var spinner = document.getElementById('setPasswordSpinner');
        var text = document.getElementById('setPasswordBtnText');
        if (btn) btn.disabled = loading;
        if (spinner) spinner.classList.toggle('d-none', !loading);
        if (text) text.textContent = loading ? 'Salvando...' : 'Definir senha';
    }

    var form = document.getElementById('setPasswordForm');
    if (!form) return;

    form.addEventListener('submit', function(event) {
        event.preventDefault();

        var newPassword = document.getElementById('newPassword').value;
        var confirmPassword = document.getElementById('confirmPassword').value;

        // Validação de força de senha
        if (!PASSWORD_PATTERN.test(newPassword)) {
            showFeedback('danger', 'A senha deve ter no mínimo 8 caracteres, letra maiúscula, minúscula, número e caractere especial (@$!%*?&).');
            form.classList.add('was-validated');
            return;
        }

        // Validação de confirmação
        if (newPassword !== confirmPassword) {
            showFeedback('danger', 'As senhas não coincidem.');
            document.getElementById('confirmPassword').setCustomValidity('mismatch');
            form.classList.add('was-validated');
            return;
        }

        document.getElementById('confirmPassword').setCustomValidity('');
        form.classList.add('was-validated');

        setLoading(true);

        ApiClient.put('/users/' + userId + '/set-password', { newPassword: newPassword })
            .then(function() {
                sessionStorage.removeItem(SESSION_KEY);
                if (typeof NotificationSystem !== 'undefined') {
                    NotificationSystem.success('Senha definida com sucesso! Faça login com sua nova senha.', 'Pronto!');
                }
                setTimeout(function() {
                    window.location.href = 'index.html';
                }, 1500);
            })
            .catch(function(error) {
                setLoading(false);
                var msg = (error.details && error.details.messages && error.details.messages[0])
                    || (error.details && error.details.error)
                    || error.message
                    || 'Não foi possível definir a senha. Tente novamente.';
                showFeedback('danger', msg);
                if (typeof NotificationSystem !== 'undefined') {
                    NotificationSystem.error(msg, 'Erro ao definir senha');
                }
            });
    });
});
