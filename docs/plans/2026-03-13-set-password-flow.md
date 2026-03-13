# Set Password Flow Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Quando o usuário logar com senha temporária, detectar o flag `isPasswordChangeRequired` e redirecionar para tela de troca de senha permanente, voltando ao login após sucesso.

**Architecture:** Backend captura a exceção de senha temporária no `AuthController` e retorna HTTP 200 com `{ isPasswordChangeRequired: true, userId }` em vez de propagar o 428. Frontend detecta o flag no `.then()` do login, salva `userId` no sessionStorage e redireciona para `set-password.html`. Após definir a senha com sucesso, o usuário é redirecionado de volta ao login.

**Tech Stack:** Java 21, Spring Boot 3, MapStruct, Vanilla JS, Bootstrap 5

---

## BACKEND — safra-logic-backend

### Task 1: Adicionar `userId` ao `LoginResponse`

**Files:**
- Modify: `src/main/java/com/safralogic/backend/modules/user/api/dto/response/LoginResponse.java`

**Step 1: Editar o record**

```java
public record LoginResponse(

        @JsonProperty("isSuccess") @Schema(description = "Indica se o login foi bem sucedido") boolean isSuccess,

        @JsonProperty("isPasswordChangeRequired") @Schema(description = "Indica se o usuario precisa definir senha permanente") boolean isPasswordChangeRequired,

        @Schema(description = "ID do usuario no Keycloak (presente apenas quando isPasswordChangeRequired=true)") String userId,

        @Schema(description = "Token de acesso JWT") String accessToken,

        @Schema(description = "Token de refresh") String refreshToken,

        @Schema(description = "Tempo de expiracao do token em segundos") Long expiresIn) {

    public static LoginResponse success(String accessToken, String refreshToken, Long expiresIn) {
        return new LoginResponse(true, false, null, accessToken, refreshToken, expiresIn);
    }

    public static LoginResponse passwordChangeRequired(String userId) {
        return new LoginResponse(false, true, userId, null, null, null);
    }
}
```

**Step 2: Verificar compilação local (opcional, Docker vai compilar)**

```bash
cd ~/safra-logic-backend && ./mvnw compile -q
```

**Step 3: Commit**

```bash
cd ~/safra-logic-backend
git add src/main/java/com/safralogic/backend/modules/user/api/dto/response/LoginResponse.java
git commit -m "feat: add userId to LoginResponse for password change flow"
```

---

### Task 2: Adicionar `findUserIdByUsername` à `AuthFacade`

**Files:**
- Modify: `src/main/java/com/safralogic/backend/modules/user/application/facade/AuthFacade.java`
- Modify: `src/main/java/com/safralogic/backend/modules/user/application/facade/AuthFacadeImpl.java`

**Step 1: Adicionar método na interface `AuthFacade`**

```java
String findUserIdByUsername(String username);
```

**Step 2: Implementar em `AuthFacadeImpl`**

```java
@Override
public String findUserIdByUsername(String username) {
    log.info("Facade: Buscando userId por username");
    return userFindPort.findIdByUsername(username);
}
```

**Step 3: Commit**

```bash
git add src/main/java/com/safralogic/backend/modules/user/application/facade/AuthFacade.java \
        src/main/java/com/safralogic/backend/modules/user/application/facade/AuthFacadeImpl.java
git commit -m "feat: expose findUserIdByUsername in AuthFacade"
```

---

### Task 3: Capturar exceção de senha temporária no `AuthController`

**Files:**
- Modify: `src/main/java/com/safralogic/backend/modules/user/api/controller/AuthController.java`

**Step 1: Adicionar imports necessários**

```java
import com.safralogic.backend.modules.user.application.exception.UserBusinessException;
import com.safralogic.backend.modules.user.domain.enums.UserErrorCode;
```

**Step 2: Envolver o método `login()` com try-catch**

```java
@PostMapping("/login")
@Operation(summary = "Realiza login", description = "Autentica o usuário e retorna tokens de acesso")
@ApiResponses({
        @ApiResponse(responseCode = "200", description = "Login realizado com sucesso ou senha temporária detectada"),
        @ApiResponse(responseCode = "401", description = "Credenciais inválidas")
})
public ResponseEntity<LoginResponse> login(@RequestBody @Valid LoginRequest request) {
    log.info("Recebida requisição de login");

    try {
        AuthTokenResult result = authFacade.login(request.username(), request.password());
        log.info("Login realizado com sucesso");
        return ResponseEntity.ok(
                LoginResponse.success(
                        result.accessToken(),
                        result.refreshToken(),
                        result.expiresIn()));
    } catch (UserBusinessException ex) {
        if (ex.getUserErrorCode() == UserErrorCode.MANDATORY_PASSWORD_CHANGE) {
            log.info("Senha temporária detectada para usuario: {}", request.username());
            String userId = authFacade.findUserIdByUsername(request.username());
            return ResponseEntity.ok(LoginResponse.passwordChangeRequired(userId));
        }
        throw ex;
    }
}
```

**Step 3: Commit**

```bash
git add src/main/java/com/safralogic/backend/modules/user/api/controller/AuthController.java
git commit -m "feat: return 200 with userId when temporary password detected"
```

---

### Task 4: Liberar `set-password` no SecurityConfig

**Files:**
- Modify: `src/main/java/com/safralogic/backend/shared/config/security/SecurityConfig.java`

**Step 1: Adicionar regra `permitAll` para o endpoint set-password**

No bloco `.authorizeHttpRequests(auth -> auth`, adicionar antes de `.anyRequest().authenticated()`:

```java
.requestMatchers(HttpMethod.PUT, "/api/v1/users/*/set-password")
.permitAll()
```

O bloco completo fica:

```java
.authorizeHttpRequests(auth -> auth
        .requestMatchers(
                "/v3/api-docs/**",
                "/swagger-ui/**",
                "/swagger-ui.html",
                "/api/v1/auth/**",
                "/actuator/health")
        .permitAll()
        .requestMatchers(HttpMethod.POST, "/api/v1/users")
        .permitAll()
        .requestMatchers(HttpMethod.PUT, "/api/v1/users/*/set-password")
        .permitAll()
        .anyRequest().authenticated())
```

**Step 2: Commit**

```bash
git add src/main/java/com/safralogic/backend/shared/config/security/SecurityConfig.java
git commit -m "feat: allow unauthenticated access to set-password endpoint"
```

---

## FRONTEND — safralogic-frontend-main

### Task 5: Adicionar set-password aos endpoints públicos no `api-client.js`

**Files:**
- Modify: `js/services/api-client.js`

**Step 1: Modificar `isPublicEndpoint` para suportar o padrão `/users/*/set-password`**

Localizar a função `isPublicEndpoint` e substituir por:

```javascript
function isPublicEndpoint(endpoint) {
    for (var i = 0; i < PUBLIC_ENDPOINTS.length; i++) {
        if (endpoint === PUBLIC_ENDPOINTS[i]) return true;
    }
    // Padrão dinâmico: /users/{id}/set-password
    if (/^\/users\/[^/]+\/set-password$/.test(endpoint)) return true;
    return false;
}
```

**Step 2: Commit**

```bash
cd ~/safralogic-frontend-main
git add js/services/api-client.js
git commit -m "feat: add set-password pattern to public endpoints"
```

---

### Task 6: Detectar `isPasswordChangeRequired` no `scripts.js`

**Files:**
- Modify: `js/scripts.js`

**Step 1: Substituir o bloco `.then()` do `AuthService.login()`**

O `.then()` atual redireciona sempre para dashboard. Substituir por:

```javascript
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
```

**Step 2: Commit**

```bash
git add js/scripts.js
git commit -m "feat: redirect to set-password page when isPasswordChangeRequired=true"
```

---

### Task 7: Criar `set-password.html`

**Files:**
- Create: `set-password.html`

**Step 1: Criar o arquivo** com a mesma estrutura visual de `forgot-password.html`:

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SafraLogic - Definir senha permanente</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="css/base.css" rel="stylesheet">
    <link href="css/notifications.css" rel="stylesheet">
    <link href="css/login.css" rel="stylesheet">
    <link href="css/forgot-password.css" rel="stylesheet">
</head>
<body class="font-inter forgot-password-page">
    <main class="forgot-password-main animate-fade-in">
        <div class="glass-card forgot-password-card animate-slide-up">
            <div class="text-center mb-4">
                <div class="d-inline-flex align-items-center justify-content-center forgot-logo mb-3">
                    <i class="fas fa-key"></i>
                </div>
                <h1 class="h4 fw-bold mb-2 tracking-tight">Definir senha permanente</h1>
                <p class="text-muted small mb-0">
                    Sua senha atual é temporária. Defina uma senha permanente para continuar.
                </p>
            </div>

            <form id="setPasswordForm" class="needs-validation" novalidate>
                <!-- Nova senha -->
                <div class="mb-3">
                    <div class="form-floating with-icon">
                        <input type="password" class="form-control" id="newPassword"
                               placeholder="Nova senha" required minlength="8">
                        <label for="newPassword">Nova senha</label>
                        <i class="fas fa-lock form-icon"></i>
                        <button type="button" class="btn btn-link position-absolute end-0 top-50 translate-middle-y pe-3 text-muted"
                                id="toggleNewPassword" tabindex="-1" style="z-index:5;">
                            <i class="fas fa-eye"></i>
                        </button>
                        <div class="invalid-feedback ps-1">
                            A senha deve ter no mínimo 8 caracteres, letra maiúscula, minúscula, número e caractere especial.
                        </div>
                    </div>
                </div>

                <!-- Confirmar senha -->
                <div class="mb-4">
                    <div class="form-floating with-icon">
                        <input type="password" class="form-control" id="confirmPassword"
                               placeholder="Confirmar senha" required minlength="8">
                        <label for="confirmPassword">Confirmar senha</label>
                        <i class="fas fa-lock form-icon"></i>
                        <button type="button" class="btn btn-link position-absolute end-0 top-50 translate-middle-y pe-3 text-muted"
                                id="toggleConfirmPassword" tabindex="-1" style="z-index:5;">
                            <i class="fas fa-eye"></i>
                        </button>
                        <div class="invalid-feedback ps-1">
                            As senhas não coincidem.
                        </div>
                    </div>
                </div>

                <div id="setPasswordFeedback" class="alert d-none small mb-3" role="alert"></div>

                <div class="d-grid mb-3">
                    <button type="submit" class="btn btn-vibrant py-3 d-flex align-items-center justify-content-center gap-2"
                            id="setPasswordBtn">
                        <span class="fw-bold" id="setPasswordBtnText">Definir senha</span>
                        <i class="fas fa-check small opacity-75"></i>
                        <span class="spinner-border spinner-border-sm d-none" id="setPasswordSpinner"
                              role="status" aria-hidden="true"></span>
                    </button>
                </div>
            </form>

            <div class="text-center">
                <a href="index.html" class="text-primary-vibrant text-decoration-none fw-semibold small hover-underline">
                    <i class="fas fa-arrow-left me-1"></i>Voltar para o login
                </a>
            </div>
        </div>
    </main>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <script src="js/notification-system.js"></script>
    <script src="js/services/mock-backend.js"></script>
    <script src="js/services/api-client.js"></script>
    <script src="js/services/modules/token-service.js"></script>
    <script src="js/page-transition.js"></script>
    <script src="js/pages/set-password.js"></script>
</body>
</html>
```

**Step 2: Commit**

```bash
git add set-password.html
git commit -m "feat: add set-password.html page"
```

---

### Task 8: Criar `js/pages/set-password.js`

**Files:**
- Create: `js/pages/set-password.js`

**Step 1: Criar o arquivo com toda a lógica**

```javascript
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
```

**Step 2: Commit**

```bash
git add js/pages/set-password.js
git commit -m "feat: add set-password page logic"
```

---

## Verificação Final

### Reconstruir o Docker e testar o fluxo

```bash
cd ~/safra-logic-backend && docker compose up --build
```

**Fluxo esperado:**
1. Usuário abre `index.html` e entra com login + senha temporária
2. Backend retorna `{ isPasswordChangeRequired: true, userId: "uuid...", isSuccess: false }`
3. Frontend redireciona para `set-password.html`
4. Usuário digita nova senha + confirmação e clica em "Definir senha"
5. Backend retorna 204 No Content
6. Frontend limpa sessionStorage e redireciona para `index.html`
7. Usuário loga normalmente com a nova senha

**Verificações:**
- [ ] Login com senha temporária redireciona para `set-password.html`
- [ ] Login com senha inválida mostra erro normal (não redireciona)
- [ ] Acessar `set-password.html` diretamente (sem userId no sessionStorage) redireciona para login
- [ ] Senha fraca exibe mensagem de validação
- [ ] Senhas diferentes exibem mensagem de validação
- [ ] Senha válida salva e redireciona para login
- [ ] Login normal (senha já permanente) vai direto para o dashboard
