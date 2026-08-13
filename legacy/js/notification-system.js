var NotificationSystem = (function () {
    'use strict';

    /**
     * Renders Enterprise Dialog HTML template
     */
    function renderDialogHTML(type, title, message) {
        const icons = {
            danger: 'fas fa-trash-alt',
            warning: 'fas fa-exclamation-triangle',
            success: 'fas fa-check-circle',
            info: 'fas fa-info-circle'
        };
        
        return `
            <div class="v-dialog-header">
                <div class="v-dialog-icon v-icon-${type}">
                    <i class="${icons[type]}"></i>
                </div>
                <h2 class="swal2-title">${title}</h2>
                <div class="swal2-html-container">${message}</div>
            </div>
        `;
    }

    /**
     * Renders Enterprise Toast HTML with an inline action button
     */
    function renderToastWithActionHTML(type, title, message, actionLabel) {
        const icons = {
            success: 'fas fa-check-circle text-success',
            danger: 'fas fa-times-circle text-danger',
            warning: 'fas fa-exclamation-circle text-warning',
            info: 'fas fa-info-circle text-info'
        };

        return `
            <div class="toast-content-wrapper d-flex gap-3 align-items-start">
                <div class="fs-4 flex-shrink-0">
                    <i class="${icons[type]}"></i>
                </div>
                <div style="flex: 1;">
                    <div class="fw-bold text-dark small">${title}</div>
                    <div class="text-muted small" style="font-size: 0.8rem;">${message}</div>
                    <button class="v-toast-action-btn">${actionLabel}</button>
                </div>
            </div>
        `;
    }

    /**
     * Renders Enterprise Toast HTML template
     */
    function renderToastHTML(type, title, message) {
        const icons = {
            success: 'fas fa-check-circle text-success',
            danger: 'fas fa-times-circle text-danger',
            warning: 'fas fa-exclamation-circle text-warning',
            info: 'fas fa-info-circle text-info'
        };

        return `
            <div class="toast-content-wrapper d-flex gap-3 align-items-center">
                <div class="fs-4 flex-shrink-0">
                    <i class="${icons[type]}"></i>
                </div>
                <div>
                    <div class="fw-bold text-dark small">${title}</div>
                    <div class="text-muted small" style="font-size: 0.8rem;">${message}</div>
                </div>
            </div>
        `;
    }

    // ========== MIXINS BASE (ENTERPRISE) ==========

    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 4000,
        timerProgressBar: false, // Cleaner minimalist look
        background: '#ffffff',
        backdrop: false, // Prevents unintended backdrop backgrounds/blur
        showClass: { popup: 'v-toast-in' },
        hideClass: { popup: 'animate__animated animate__fadeOut' }
    });

    const BaseSwal = Swal.mixin({
        background: '#ffffff',
        showClass: { popup: 'v-anim-in' },
        hideClass: { popup: 'animate__animated animate__fadeOut animate__faster' },
        buttonsStyling: false
    });

    // ========== API PÚBLICA ==========

    return {
        success: function (message, title) {
            Toast.fire({
                customClass: { popup: 'vanguard-toast vanguard-toast-success' },
                html: renderToastHTML('success', title || 'Sucesso', message)
            });
        },

        error: function (message, title) {
            Toast.fire({
                customClass: { popup: 'vanguard-toast vanguard-toast-error' },
                html: renderToastHTML('danger', title || 'Erro no Sistema', message),
                timer: 6000
            });
        },

        warning: function (message, title) {
            Toast.fire({
                customClass: { popup: 'vanguard-toast vanguard-toast-warning' },
                html: renderToastHTML('warning', title || 'Atenção Requerida', message)
            });
        },

        info: function (message, title) {
            Toast.fire({
                customClass: { popup: 'vanguard-toast vanguard-toast-info' },
                html: renderToastHTML('info', title || 'Informação', message)
            });
        },

        /**
         * Toast com botão de ação inline (ex: Desfazer).
         * @param {string}   type           - 'info' | 'success' | 'warning' | 'danger'
         * @param {string}   message        - Texto principal
         * @param {string}   title          - Título em negrito
         * @param {string}   actionLabel    - Texto do botão (ex: 'Desfazer')
         * @param {Function} actionCallback - Chamado ao clicar no botão
         * @param {number}   [timeout=8000] - Auto-fechar após N ms
         */
        showWithAction: function (type, message, title, actionLabel, actionCallback, timeout) {
            var typeKey = type === 'info' ? 'info' : type;
            var actionCalled = false;

            Toast.fire({
                customClass: { popup: 'vanguard-toast vanguard-toast-' + typeKey },
                html: renderToastWithActionHTML(typeKey, title, message, actionLabel),
                timer: timeout || 8000,
                didOpen: function (popup) {
                    var btn = popup.querySelector('.v-toast-action-btn');
                    if (btn) {
                        btn.addEventListener('click', function () {
                            if (!actionCalled) {
                                actionCalled = true;
                                Swal.close();
                                actionCallback();
                            }
                        });
                    }
                }
            });
        },

        /**
         * Confirmação Enterprise (Vanguard Elite)
         */
        confirm: function (options) {
            if (!options) return Promise.reject('Options required');
            
            const type = options.type || 'warning';
            const confirmBtnClass = options.confirmClass && options.confirmClass.indexOf('danger') !== -1 ? 'v-btn-danger' : 'v-btn-primary';

            return BaseSwal.fire({
                customClass: { popup: 'vanguard-dialog' },
                html: renderDialogHTML(type, options.title || 'Confirmar Ação', options.message || 'Deseja prosseguir com esta operação?'),
                showCancelButton: true,
                showConfirmButton: true,
                confirmButtonText: options.confirmText || 'Confirmar',
                cancelButtonText: options.cancelText || 'Cancelar',
                // Custom Actions injection
                didOpen: (popup) => {
                    const actions = document.createElement('div');
                    actions.className = 'vanguard-actions';
                    
                    const cancelBtn = document.createElement('button');
                    cancelBtn.className = 'v-btn v-btn-ghost';
                    cancelBtn.innerText = options.cancelText || 'Cancelar';
                    cancelBtn.onclick = () => Swal.clickCancel();
                    
                    const confirmBtn = document.createElement('button');
                    confirmBtn.className = `v-btn ${confirmBtnClass}`;
                    confirmBtn.innerText = options.confirmText || 'Confirmar';
                    confirmBtn.onclick = () => Swal.clickConfirm();
                    
                    actions.appendChild(cancelBtn);
                    actions.appendChild(confirmBtn);
                    
                    popup.appendChild(actions);
                }
            }).then((result) => {
                if (result.isConfirmed && typeof options.onConfirm === 'function') {
                    options.onConfirm();
                } else if (result.dismiss && typeof options.onCancel === 'function') {
                    options.onCancel();
                }
                return result;
            });
        },

        showLoading: function (title) {
            BaseSwal.fire({
                customClass: { popup: 'vanguard-dialog text-center' },
                html: `
                    <div class="v-dialog-header">
                        <div class="spinner-border text-primary mb-4" style="width: 3rem; height: 3rem;" role="status"></div>
                        <h2 class="swal2-title">${title || 'Carregando...'}</h2>
                    </div>
                `,
                allowOutsideClick: false,
                didOpen: () => {
                    // No need for Swal.showLoading() as we use our custom spinner
                }
            });
        },

        close: function () {
            Swal.close();
        }
    };
})();

window.NotificationSystem = NotificationSystem;
