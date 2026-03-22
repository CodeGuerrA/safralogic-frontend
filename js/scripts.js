// Scripts da página de Login do SafraLogic
// Espera o documento HTML ser completamente carregado antes de executar o JS
document.addEventListener('DOMContentLoaded', () => {
    // 1. Alternar visibilidade da senha (mostrar/esconder)
    // Busca o botão de "olho" no formulário
    const togglePassword = document.getElementById('togglePassword');
    // Busca o campo de entrada da senha
    const passwordInput = document.getElementById('password');

    // Se ambos os elementos existirem na página...
    if (togglePassword && passwordInput) {
        // Adiciona um evento de clique no ícone do olho
        togglePassword.addEventListener('click', function () {
            // Se o tipo for 'password', muda para 'text' (mostra). Se for 'text', volta para 'password' (esconde).
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            // Aplica o novo tipo ao campo de input
            passwordInput.setAttribute('type', type);
            
            // Busca o ícone <i> dentro do botão
            const icon = this.querySelector('i');
            // Alterna a classe do ícone para trocar o desenho do olho (aberto/fechado)
            icon.classList.toggle('fa-eye');
            // Alterna a classe do ícone riscado
            icon.classList.toggle('fa-eye-slash');
        });
    }

    // Busca o formulário de login pelo ID
    const loginForm = document.getElementById('loginForm');
    // Busca o botão de login (submit) pelo ID
    const loginBtn = document.getElementById('loginBtn');
    
    // Se o formulário de login existir na página...
    if (loginForm) {
        // Escuta o evento de envio (quando o usuário tenta logar)
        loginForm.addEventListener('submit', function (event) {
            // Verifica a validade do formulário usando as regras nativas do Bootstrap/HTML5
            if (!loginForm.checkValidity()) {
                // Se for inválido, impede o envio
                event.preventDefault();
                // Impede que o evento suba na árvore do DOM
                event.stopPropagation();
            } else {
                // Se os campos forem válidos, impede o recarregamento padrão da página para processar via JS
                event.preventDefault(); 
                
                // Pega o valor digitado no campo de usuário
                const usernameInput = document.getElementById('username').value;
                // Pega o valor digitado no campo de senha
                const passwordInput = document.getElementById('password').value;
                
                // Busca o spinner (círculo de carregamento) dentro do botão
                const spinner = loginBtn.querySelector('.spinner-border');
                // Se o spinner existir, remove a classe 'd-none' para mostrá-lo
                if (spinner) spinner.classList.remove('d-none');
                // Desativa o botão para evitar múltiplos cliques seguidos
                loginBtn.classList.add('disabled');
                
                // Verifica se o serviço de autenticação (AuthService) foi carregado corretamente
                if (typeof AuthService !== 'undefined') {
                    // Chama a função de login enviando usuário e senha para o backend
                    AuthService.login(usernameInput, passwordInput)
                        .then(function(response) {
                            // Senha temporária detectada: redirecionar para troca obrigatória
                            if (response && response.isPasswordChangeRequired) {
                                sessionStorage.setItem('safraLogic_set_password_userId', response.userId);
                                window.location.href = 'set-password.html';
                                return;
                            }

                            // Login normal: ir para o dashboard
                            if (typeof NotificationSystem !== 'undefined') {
                                NotificationSystem.success('Tudo certo! Você será levado ao painel agora.', 'Bem-vindo(a)');
                            }

                            setTimeout(() => {
                                window.location.href = 'dashboard.html';
                            }, 1000);
                        })
                        .catch(function(error) {
                            // Se o login falhar (Erro):
                            // Esconde o spinner de carregamento
                            if (spinner) spinner.classList.add('d-none');
                            // Reativa o botão para o usuário tentar novamente
                            loginBtn.classList.remove('disabled');
                            
                            // Se houver sistema de notificações...
                            if (typeof NotificationSystem !== 'undefined') {
                                // Tenta pegar a mensagem técnica vinda do backend (se houver)
                                // O backend retorna AdvancedErrorResponse: { messages: [...], error: "..." }
                                const technicalMsg = (error.details && error.details.messages && error.details.messages[0])
                                    || (error.details && error.details.error)
                                    || error.message;

                                // Define a mensagem amigável: se houver técnica, usa ela; senão, fallback
                                let friendlyMsg = technicalMsg || 'O usuário ou a senha estão incorretos. Verifique e tente outra vez.';
                                    
                                // Caso especial: se a senha expirou e precisa ser trocada
                                // Backend retorna HTTP 428 com { isPasswordChangeRequired: true }
                                if (error.status === 428 || (error.details && error.details.isPasswordChangeRequired) ||
                                    (technicalMsg && technicalMsg.toLowerCase().includes('password change required'))) {
                                    friendlyMsg = 'Você precisa definir uma nova senha permanente.';
                                }
                                    
                                // Exibe a notificação de erro na tela
                                NotificationSystem.error(friendlyMsg, 'Ops! Problema no Acesso');
                            } else {
                                // Se não houver sistema de notificação, usa um alerta básico do navegador
                                alert('Ops! Usuário ou senha incorretos.');
                            }
                        });
                } else {
                    // Se o AuthService não carregar (falha crítica de script), avisa no console
                    console.error('AuthService not loaded!');
                    // Simula o redirecionamento após um tempo para não travar o usuário (fallback)
                    setTimeout(() => {
                        window.location.href = 'dashboard.html';
                    }, 1500);
                }
            }

            // Adiciona a classe de validação do Bootstrap para mostrar os campos verdes/vermelhos
            loginForm.classList.add('was-validated');
        }, false);
    }
});
