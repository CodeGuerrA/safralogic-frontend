/**
 * SafraLogic - NotificationSystem
 * Sistema global de notificações toast.
 * 
 * Uso:
 *   NotificationSystem.success('Registro salvo com sucesso!', 'Título Descritivo');
 *   NotificationSystem.error('Falha ao processar.', 'Título opcional');
 *   NotificationSystem.warning('Campo obrigatório.');
 *   NotificationSystem.info('Operação realizada.');
 *   NotificationSystem.showWithAction('info', 'Arrastado', null, 'Desfazer', callback);
 *
 * ═══ REFERÊNCIA DE MENSAGENS PADRONIZADAS ═══
 *
 * SUCESSO — passado afirmativo + título descritivo:
 *   success('Operação agendada com sucesso!', 'Agendamento Criado')
 *   success('Operação atualizada com sucesso!', 'Operação Atualizada')
 *   success('Operação excluída com sucesso!', 'Operação Excluída')
 *   success('Item salvo com sucesso!', 'Item Salvo')
 *   success('Item excluído com sucesso!', 'Item Excluído')
 *   success('Visita registrada com sucesso!', 'Visita Registrada')
 *   success('Visita atualizada com sucesso!', 'Visita Atualizada')
 *   success('Visita excluída com sucesso!', 'Visita Removida')
 *
 * ERRO — sem dados técnicos, título descritivo:
 *   error('Não foi possível carregar as operações.', 'Falha no Carregamento')
 *   error('Não foi possível salvar a operação.', 'Erro ao Salvar')
 *   error('Formato inválido. Selecione um arquivo PDF.', 'Arquivo Inválido')
 *
 * WARNING — orientação ao usuário:
 *   warning('Preencha os campos obrigatórios: ...', 'Campos Obrigatórios')
 *   warning('Atenção: risco climático detectado.', 'Alerta Climático')
 *
 * INFO — neutro e informativo:
 *   info('Nenhum risco climático para os próximos 5 dias.', 'Previsão Favorável')
 *   info('Nenhum resultado encontrado para "X".', 'Busca Vazia')
 *   info('Visualizando ciclo: X', 'Ciclo Alterado')
 */

const NotificationSystem = (function () {
    'use strict';

    const SETTINGS_STORAGE_KEY = 'safraLogic_userSettings_v1';

    // Configuração padrão
    const DEFAULTS = {
        duration: 3500,
        maxVisible: 5
    };

    // Mapeamento de tipo → ícone e título padrão
    const TYPE_CONFIG = {
        success: { icon: 'fa-check',              title: 'Sucesso' },
        error:   { icon: 'fa-xmark',              title: 'Erro' },
        warning: { icon: 'fa-exclamation',         title: 'Atenção' },
        info:    { icon: 'fa-info',                title: 'Informação' }
    };

    let container = null;

    /**
     * Cria o container de notificações se não existir
     */
    function ensureContainer() {
        if (container && document.body.contains(container)) return;
        container = document.createElement('div');
        container.className = 'notification-container';
        container.setAttribute('aria-live', 'polite');
        container.setAttribute('aria-atomic', 'false');
        document.body.appendChild(container);
    }

    /**
     * Exibe uma notificação
     * @param {string} type - 'success' | 'error' | 'warning' | 'info'
     * @param {string} message - Mensagem da notificação
     * @param {string} [title] - Título customizado (opcional)
     * @param {number} [duration] - Duração em ms (opcional)
     */
    function show(type, message, title, duration) {
        ensureContainer();

        const config = TYPE_CONFIG[type] || TYPE_CONFIG.info;
        const displayTitle = title || config.title;
        const displayDuration = typeof duration === 'number' ? duration : getPreferredDuration();

        // Cria o elemento toast
        const toast = document.createElement('div');
        toast.className = 'notification-toast notification-' + type;
        toast.setAttribute('role', 'alert');

        toast.innerHTML =
            '<div class="notification-icon">' +
                '<i class="fas ' + config.icon + '"></i>' +
            '</div>' +
            '<div class="notification-content">' +
                '<div class="notification-title">' + escapeHtml(displayTitle) + '</div>' +
                '<div class="notification-message">' + escapeHtml(message) + '</div>' +
            '</div>' +
            '<button class="notification-close" aria-label="Fechar">&times;</button>' +
            '<div class="notification-progress" style="animation-duration: ' + displayDuration + 'ms;"></div>';

        // Handler de fechar
        toast.querySelector('.notification-close').addEventListener('click', function () {
            dismiss(toast);
        });

        // Limita o número de notificações visíveis
        while (container.children.length >= DEFAULTS.maxVisible) {
            dismiss(container.firstElementChild);
        }

        container.appendChild(toast);

        // Auto-dismiss após a duração
        toast._timeout = setTimeout(function () {
            dismiss(toast);
        }, displayDuration);
    }

    /**
     * Exibe uma notificação com botão de ação (ex: Desfazer)
     * @param {string} type - 'success' | 'error' | 'warning' | 'info'
     * @param {string} message - Mensagem da notificação
     * @param {string} [title] - Título customizado (opcional)
     * @param {string} actionLabel - Texto do botão de ação
     * @param {Function} actionCallback - Callback ao clicar na ação
     * @param {number} [duration] - Duração em ms (opcional)
     */
    function showWithAction(type, message, title, actionLabel, actionCallback, duration) {
        ensureContainer();

        var config = TYPE_CONFIG[type] || TYPE_CONFIG.info;
        var displayTitle = title || config.title;
        var displayDuration = duration || 8000;

        var toast = document.createElement('div');
        toast.className = 'notification-toast notification-' + type;
        toast.setAttribute('role', 'alert');

        toast.innerHTML =
            '<div class="notification-icon">' +
                '<i class="fas ' + config.icon + '"></i>' +
            '</div>' +
            '<div class="notification-content">' +
                '<div class="notification-title">' + escapeHtml(displayTitle) + '</div>' +
                '<div class="notification-message">' + escapeHtml(message) + '</div>' +
            '</div>' +
            '<button class="notification-action-btn">' + escapeHtml(actionLabel) + '</button>' +
            '<button class="notification-close" aria-label="Fechar">&times;</button>' +
            '<div class="notification-progress" style="animation-duration: ' + displayDuration + 'ms;"></div>';

        // Handler do botão de ação
        toast.querySelector('.notification-action-btn').addEventListener('click', function () {
            if (actionCallback) actionCallback();
            dismiss(toast);
        });

        // Handler de fechar
        toast.querySelector('.notification-close').addEventListener('click', function () {
            dismiss(toast);
        });

        while (container.children.length >= DEFAULTS.maxVisible) {
            dismiss(container.firstElementChild);
        }

        container.appendChild(toast);

        toast._timeout = setTimeout(function () {
            dismiss(toast);
        }, displayDuration);
    }

    /**
     * Remove uma notificação com animação
     */
    function dismiss(toast) {
        if (!toast || toast._dismissed) return;
        toast._dismissed = true;

        if (toast._timeout) {
            clearTimeout(toast._timeout);
        }

        toast.classList.add('removing');

        toast.addEventListener('animationend', function () {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        });
    }

    /**
     * Escapa HTML para prevenir XSS
     */
    function escapeHtml(text) {
        var div = document.createElement('div');
        div.appendChild(document.createTextNode(text));
        return div.innerHTML;
    }

    function getPreferredDuration() {
        try {
            var raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
            if (!raw) return DEFAULTS.duration;
            var parsed = JSON.parse(raw);
            if (parsed.notificationDuration === 'short') return 2000;
            if (parsed.notificationDuration === 'long') return 6000;
            return DEFAULTS.duration;
        } catch (err) {
            return DEFAULTS.duration;
        }
    }

    // API Pública
    return {
        success: function (message, title, duration) { show('success', message, title, duration); },
        error:   function (message, title, duration) { show('error',   message, title, duration); },
        warning: function (message, title, duration) { show('warning', message, title, duration); },
        info:    function (message, title, duration) { show('info',    message, title, duration); },
        showWithAction: function (type, message, title, actionLabel, actionCallback, duration) {
            showWithAction(type, message, title, actionLabel, actionCallback, duration);
        }
    };

})();

// Expor globalmente
window.NotificationSystem = NotificationSystem;
