// SafraLogic - Forgot Password

(function() {
    'use strict';

    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    function setLoadingState(button, loading) {
        if (!button) return;
        var spinner = button.querySelector('.spinner-border');
        var icon = button.querySelector('.fa-paper-plane');
        button.disabled = !!loading;
        button.classList.toggle('disabled', !!loading);
        if (spinner) spinner.classList.toggle('d-none', !loading);
        if (icon) icon.classList.toggle('d-none', !!loading);
    }

    function showInlineFeedback(type, message) {
        var feedback = document.getElementById('forgotPasswordFeedback');
        if (!feedback) return;
        feedback.classList.remove('d-none', 'alert-success', 'alert-danger');
        feedback.classList.add(type === 'success' ? 'alert-success' : 'alert-danger');
        feedback.textContent = message;
    }

    function clearInlineFeedback() {
        var feedback = document.getElementById('forgotPasswordFeedback');
        if (!feedback) return;
        feedback.className = 'alert d-none small mb-3';
        feedback.textContent = '';
    }

    document.addEventListener('DOMContentLoaded', function() {
        var form = document.getElementById('forgotPasswordForm');
        var emailInput = document.getElementById('recoveryEmail');
        var submitBtn = document.getElementById('forgotPasswordBtn');
        var backToLoginLink = document.getElementById('backToLoginLink');

        if (backToLoginLink) {
            backToLoginLink.addEventListener('click', function(e) {
                e.preventDefault();
                if (window.TransitionSystem && typeof TransitionSystem.navigate === 'function') {
                    TransitionSystem.navigate('index.html');
                } else {
                    window.location.href = 'index.html';
                }
            });
        }

        if (!form || !emailInput || !submitBtn) return;

        form.addEventListener('submit', function(event) {
            event.preventDefault();
            event.stopPropagation();
            clearInlineFeedback();

            var email = (emailInput.value || '').trim().toLowerCase();
            var valid = !!email && isValidEmail(email);

            if (!valid) {
                form.classList.add('was-validated');
                emailInput.setCustomValidity('invalid');
                NotificationSystem.warning('Informe um e-mail valido para recuperar a senha.', 'E-mail Invalido');
                showInlineFeedback('error', 'E-mail invalido. Verifique o endereco informado.');
                return;
            }

            emailInput.setCustomValidity('');
            form.classList.add('was-validated');
            setLoadingState(submitBtn, true);

            ApiClient.post('/auth/forgot-password', { email: email })
                .then(function(response) {
                    var message = response && response.message
                        ? response.message
                        : 'Se o e-mail estiver cadastrado, voce recebera as instrucoes.';
                    NotificationSystem.success(message, 'Solicitacao Enviada');
                    showInlineFeedback('success', message);
                    form.reset();
                    form.classList.remove('was-validated');
                })
                .catch(function(error) {
                    console.error('Erro no fluxo de recuperar senha:', error);
                    var message = 'Nao foi possivel processar sua solicitacao agora.';
                    var title = 'Falha na Recuperacao';

                    if (error && error.status === 404) {
                        message = 'E-mail nao cadastrado na base de usuarios.';
                        title = 'E-mail Nao Cadastrado';
                    } else if (error && error.status === 400) {
                        message = 'Dados invalidos para recuperacao de senha.';
                        title = 'Dados Invalidos';
                    }

                    NotificationSystem.error(message, title);
                    showInlineFeedback('error', message);
                })
                .finally(function() {
                    setLoadingState(submitBtn, false);
                });
        });
    });
})();
