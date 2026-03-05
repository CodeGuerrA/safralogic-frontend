/**
 * SafraLogic — ConfirmModal
 * Componente reutilizável de modal de confirmação.
 * Usa Bootstrap 5 + JS puro, sem dependências extras.
 *
 * Uso:
 *   ConfirmModal.show({
 *       title: 'Excluir Operação',
 *       message: 'Esta operação será removida permanentemente.',
 *       confirmText: 'Excluir',
 *       confirmClass: 'btn-danger',
 *       onConfirm: function() { ... }
 *   });
 */
var ConfirmModal = (function () {
    'use strict';

    var modalEl = null;
    var modalInstance = null;
    var currentCallback = null;

    /**
     * Cria o HTML do modal e injeta no DOM (lazy init).
     */
    function ensureModal() {
        if (modalEl && document.body.contains(modalEl)) return;

        modalEl = document.createElement('div');
        modalEl.className = 'modal fade';
        modalEl.id = 'confirmActionModal';
        modalEl.setAttribute('tabindex', '-1');
        modalEl.setAttribute('aria-hidden', 'true');

        modalEl.innerHTML =
            '<div class="modal-dialog modal-dialog-centered">' +
                '<div class="modal-content border-0 shadow-lg" style="border-radius: 12px;">' +
                    '<div class="modal-header border-0 pb-0">' +
                        '<h5 class="modal-title fw-bold" id="confirmModalTitle"></h5>' +
                        '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>' +
                    '</div>' +
                    '<div class="modal-body pt-2 pb-4">' +
                        '<p class="text-muted mb-0" id="confirmModalMessage"></p>' +
                    '</div>' +
                    '<div class="modal-footer border-0 pt-0">' +
                        '<button type="button" class="btn btn-light rounded-pill px-4" data-bs-dismiss="modal">Cancelar</button>' +
                        '<button type="button" class="btn rounded-pill px-4" id="confirmModalBtn"></button>' +
                    '</div>' +
                '</div>' +
            '</div>';

        document.body.appendChild(modalEl);

        // Bind do botão de confirmação
        document.getElementById('confirmModalBtn').addEventListener('click', function () {
            if (modalInstance) modalInstance.hide();
            if (currentCallback) {
                currentCallback();
                currentCallback = null;
            }
        });
    }

    /**
     * Exibe o modal de confirmação.
     * @param {Object} options
     * @param {string} options.title - Título do modal
     * @param {string} options.message - Mensagem descritiva
     * @param {string} [options.confirmText='Confirmar'] - Texto do botão
     * @param {string} [options.confirmClass='btn-danger'] - Classe CSS do botão
     * @param {Function} options.onConfirm - Callback ao confirmar
     */
    function show(options) {
        ensureModal();

        document.getElementById('confirmModalTitle').textContent = options.title || 'Confirmação';
        document.getElementById('confirmModalMessage').textContent = options.message || 'Tem certeza que deseja continuar?';

        var btn = document.getElementById('confirmModalBtn');
        btn.textContent = options.confirmText || 'Confirmar';
        btn.className = 'btn rounded-pill px-4 ' + (options.confirmClass || 'btn-danger');

        currentCallback = options.onConfirm || null;

        modalInstance = new bootstrap.Modal(modalEl);
        modalInstance.show();
    }

    return { show: show };
})();

window.ConfirmModal = ConfirmModal;
