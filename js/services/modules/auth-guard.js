/**
 * SafraLogic — Auth Guard
 *
 * Guard de rota para páginas protegidas. Deve ser o PRIMEIRO script carregado
 * em qualquer página que exige autenticação.
 *
 * Comportamento:
 *   - Lê o access token diretamente do sessionStorage (não depende do TokenService
 *     para poder rodar antes de qualquer outro script).
 *   - Se não houver token → redireciona imediatamente para o login.
 *   - Detecta automaticamente se a página está em views/ para calcular o caminho
 *     correto do redirect (../index.html vs index.html).
 *
 * CHAVE: deve ser idêntica à definida em token-service.js.
 */
(function() {
    'use strict';

    var ACCESS_TOKEN_KEY = 'safraLogic_access_token';

    // Verifica se o token de acesso existe no sessionStorage
    var token = sessionStorage.getItem(ACCESS_TOKEN_KEY);

    if (!token) {
        // Detecta se está em uma sub-pasta (views/) para calcular o caminho relativo correto
        var isInViews = window.location.pathname.indexOf('/views/') !== -1;
        var loginPath = isInViews ? '../index.html' : 'index.html';

        // replace() impede que a página protegida fique no histórico de navegação
        window.location.replace(loginPath);

        // Lança uma exceção para interromper imediatamente qualquer JS que venha depois
        // (scripts inline no HTML carregados antes dos externos, por exemplo)
        throw new Error('[SafraLogic] Sessão não encontrada. Redirecionando para o login.');
    }

})();
