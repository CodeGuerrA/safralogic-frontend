/**
 * SafraLogic - Sistema de Transição de Páginas
 * Gerencia a animação de saída (fade out) antes da navegação para evitar "pisca" (white flash).
 */

const TransitionSystem = (function() {
    'use strict';

    let isNavigating = false;

    /**
     * Navega para uma URL com animação de saída.
     * @param {string} url - URL de destino
     */
    function navigate(url) {
        if (isNavigating) return;
        isNavigating = true;

        // Adiciona classe de saída ao conteúdo principal
        const content = document.querySelector('.page-content') || document.body;
        content.classList.add('animate-page-exit');

        // Aguarda a animação terminar antes de navegar
        setTimeout(function() {
            window.location.href = url;
        }, 150); // 150ms corresponde à duração da animação no CSS
    }

    /**
     * Inicializa interceptação de links comuns (sidebar, etc)
     */
    function init() {
        // Intercepta cliques em links da sidebar para transição suave
        document.addEventListener('click', function(e) {
            const link = e.target.closest('a');
            
            // Verifica se é um link interno válido e não tem target=_blank
            if (link && 
                link.href && 
                link.hostname === window.location.hostname && 
                !link.target && 
                !link.hasAttribute('download') && 
                !link.getAttribute('href').startsWith('#') &&
                !link.dataset.bsToggle && // Ignora toggles do Bootstrap
                !link.dataset.noTransition // Permite opt-out manual
            ) {
                e.preventDefault();
                navigate(link.href);
            }
        });
        
        // Expose globalmente para uso em onclick="TransitionSystem.navigate(...)"
        window.TransitionSystem = {
            navigate: navigate
        };
    }

    // Auto-inicializa se o DOM já estiver carregado
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    return {
        navigate: navigate
    };
})();
