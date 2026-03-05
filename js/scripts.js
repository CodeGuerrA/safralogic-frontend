// SafraLogic Login Scripts

document.addEventListener('DOMContentLoaded', () => {
    // 1. Password Visibility Toggle
    const togglePassword = document.getElementById('togglePassword');
    const passwordInput = document.getElementById('password');

    if (togglePassword && passwordInput) {
        togglePassword.addEventListener('click', function () {
            // Toggle the type attribute
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            
            // Toggle the eye icon
            const icon = this.querySelector('i');
            icon.classList.toggle('fa-eye');
            icon.classList.toggle('fa-eye-slash');
        });
    }

    const loginForm = document.getElementById('loginForm');
    const loginBtn = document.getElementById('loginBtn');
    
    if (loginForm) {
        loginForm.addEventListener('submit', function (event) {
            // Check form validity using Bootstrap's API
            if (!loginForm.checkValidity()) {
                event.preventDefault();
                event.stopPropagation();
            } else {
                // If valid, show loading state
                event.preventDefault(); 
                
                const usernameInput = document.getElementById('username').value;
                const passwordInput = document.getElementById('password').value;
                
                // Show spinner
                const spinner = loginBtn.querySelector('.spinner-border');
                if (spinner) spinner.classList.remove('d-none');
                loginBtn.classList.add('disabled');
                
                // Use AuthService to authenticate
                if (typeof AuthService !== 'undefined') {
                    AuthService.login(usernameInput, passwordInput)
                        .then(function() {
                            // Login success
                            window.location.href = 'dashboard.html';
                        })
                        .catch(function(error) {
                            // Login failed
                            if (spinner) spinner.classList.add('d-none');
                            loginBtn.classList.remove('disabled');
                            
                            // Show error via NotificationSystem if available
                            if (typeof NotificationSystem !== 'undefined') {
                                NotificationSystem.error(
                                    error.message || 'Credenciais inválidas. Verifique seu usuário e senha.',
                                    'Falha no Login'
                                );
                            } else {
                                alert('Erro no login: ' + (error.message || 'Credenciais inválidas.'));
                            }
                        });
                } else {
                    console.error('AuthService not loaded!');
                    // Fallback to simulation if service not loaded
                    setTimeout(() => {
                        window.location.href = 'dashboard.html';
                    }, 1500);
                }
            }

            loginForm.classList.add('was-validated');
        }, false);
    }
});
