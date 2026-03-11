// SafraLogic - Lógica da Página de Catálogo (Biblioteca Agrícola)
// Consome dados de CatalogService (via ApiClient → MockBackend)

(function() {
    'use strict';

    var currentModal = null;
    var currentPage = 1;
    var itemsPerPage = 5;
    var _lastEmptyQuery = null; // Controle para não spammar notificação de busca vazia

    // ===== INICIALIZAÇÃO =====

    document.addEventListener('DOMContentLoaded', function() {
        renderTable();

        // Busca
        document.getElementById('catalogSearch').addEventListener('input', function() {
            currentPage = 1;
            renderTable();
        });

        // Filtros por tipo (Select)
        var typeFilter = document.getElementById('catalogTypeFilter');
        if (typeFilter) {
            typeFilter.addEventListener('change', function() {
                currentPage = 1;
                renderTable();
            });
        }
    });

    // ===== RENDERIZAÇÃO DA TABELA =====

    /**
     * Renderiza a tabela do catálogo com filtragem, ordenação e paginação.
     * Carrega dados via CatalogService (assíncrono).
     */
    function renderTable() {
        CatalogService.getAll().then(function(data) {
            var query = document.getElementById('catalogSearch').value.toLowerCase().trim();
            var typeFilterEl = document.getElementById('catalogTypeFilter');
            var typeFilter = typeFilterEl ? typeFilterEl.value : 'all';

            // Filtragem
            var filtered = [];
            for (var i = 0; i < data.length; i++) {
                var matchesSearch = data[i].nome.toLowerCase().indexOf(query) !== -1;
                var matchesType = typeFilter === 'all' || data[i].tipo === typeFilter;
                if (matchesSearch && matchesType) filtered.push(data[i]);
            }

            // Ordenação por nome
            filtered.sort(function(a, b) { return a.nome.localeCompare(b.nome); });

            var totalItems = filtered.length;
            var totalPages = Math.ceil(totalItems / itemsPerPage) || 1;

            if (currentPage > totalPages) currentPage = totalPages;

            // Paginação
            var startIndex = (currentPage - 1) * itemsPerPage;
            var endIndex = Math.min(startIndex + itemsPerPage, totalItems);
            var paginatedData = filtered.slice(startIndex, endIndex);

            var tbody = document.getElementById('catalogTableBody');
            var emptyState = document.getElementById('emptyState');
            var paginationFooter = document.getElementById('paginationFooter');

            if (filtered.length === 0) {
                tbody.innerHTML = '';
                emptyState.classList.remove('d-none');
                paginationFooter.classList.add('d-none');

                // Notificação contextual
                if (query || typeFilter !== 'all') {
                    var searchTerm = query || typeFilter;
                    if (_lastEmptyQuery !== searchTerm) {
                        _lastEmptyQuery = searchTerm;
                        NotificationSystem.info('Nenhum resultado encontrado para "' + searchTerm + '".', 'Busca Vazia');
                    }
                } else if (data.length === 0) {
                    NotificationSystem.info('Nenhum item cadastrado. Adicione o primeiro item à biblioteca.', 'Biblioteca Vazia');
                }
            } else {
                _lastEmptyQuery = null; // Reset quando há resultados
                emptyState.classList.add('d-none');
                paginationFooter.classList.remove('d-none');

                var typeLabels = {
                    'praga': '<span class="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill">Praga</span>',
                    'doenca': '<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill">Doença</span>',
                    'deficiencia': '<span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill">Deficiência</span>'
                };

                var html = '';
                for (var j = 0; j < paginatedData.length; j++) {
                    var item = paginatedData[j];
                    html += '<tr>' +
                        '<td class="ps-4 fw-semibold text-dark">' + item.nome + '</td>' +
                        '<td>' + (typeLabels[item.tipo] || item.tipo) + '</td>' +
                        '<td class="text-end pe-4">' +
                            '<button class="btn btn-sm btn-light text-primary me-2 btn-edit-item" data-id="' + item.id + '" title="Editar">' +
                                '<i class="fas fa-edit"></i>' +
                            '</button>' +
                            '<button class="btn btn-sm btn-light text-danger btn-delete-item" data-id="' + item.id + '" title="Excluir">' +
                                '<i class="fas fa-trash-alt"></i>' +
                            '</button>' +
                        '</td>' +
                    '</tr>';
                }
                tbody.innerHTML = html;

                // Aplica animação escalonada (staggered)
                var rows = tbody.querySelectorAll('tr');
                for (var k = 0; k < rows.length; k++) {
                    rows[k].classList.add('animate-table-row');
                    rows[k].style.animationDelay = (k * 0.02) + 's';
                }

                // Event delegation para botões
                bindTableActions();

                // Atualiza informações da paginação
                document.getElementById('showingStart').textContent = totalItems > 0 ? startIndex + 1 : 0;
                document.getElementById('showingEnd').textContent = endIndex;
                document.getElementById('totalItems').textContent = totalItems;

                renderPagination(totalPages);
            }
        }).catch(function(err) {
            console.error('Erro ao carregar catálogo:', err);
            NotificationSystem.error('Não foi possível carregar os dados da biblioteca.', 'Falha no Carregamento');
        });
    }

    // ===== EVENT DELEGATION =====

    /**
     * Vincula ações de editar/excluir nos botões da tabela via data-id
     */
    function bindTableActions() {
        var editBtns = document.querySelectorAll('.btn-edit-item');
        for (var i = 0; i < editBtns.length; i++) {
            editBtns[i].addEventListener('click', function() {
                editItem(this.getAttribute('data-id'));
            });
        }

        var deleteBtns = document.querySelectorAll('.btn-delete-item');
        for (var j = 0; j < deleteBtns.length; j++) {
            deleteBtns[j].addEventListener('click', function() {
                deleteItem(this.getAttribute('data-id'));
            });
        }
    }

    // ===== PAGINAÇÃO =====

    /**
     * Renderiza os controles de paginação (Padronizado com Operações)
     */
    function renderPagination(totalPages) {
        var container = document.getElementById('paginationControls');
        var html = '';

        // Botão Anterior
        html += '<li class="page-item ' + (currentPage === 1 ? 'disabled' : '') + '">' +
                    '<a class="page-link border-0 bg-transparent page-nav" href="#" data-page="' + (currentPage - 1) + '">Anterior</a>' +
                '</li>';

        // Números das páginas (Exibe max 5 páginas ao redor da atual)
        var startPage = Math.max(1, currentPage - 2);
        var endPage = Math.min(totalPages, startPage + 4);
        
        if (endPage - startPage < 4) {
            startPage = Math.max(1, endPage - 4);
        }

        for (var i = startPage; i <= endPage; i++) {
            var activeClass = i === currentPage ? 'active' : '';
            var activeStyle = i === currentPage ? 'style="background-color: var(--color-primary); border-color: var(--color-primary);"' : '';
            
            html += '<li class="page-item ' + activeClass + '">' +
                        '<a class="page-link border-0 rounded-2 page-nav" href="#" data-page="' + i + '" ' + activeStyle + '>' + i + '</a>' +
                    '</li>';
        }

        // Botão Próximo
        html += '<li class="page-item ' + (currentPage === totalPages ? 'disabled' : '') + '">' +
                    '<a class="page-link border-0 bg-transparent page-nav" href="#" data-page="' + (currentPage + 1) + '">Próximo</a>' +
                '</li>';

        container.innerHTML = html;

        // Vincula event listeners nos controles de paginação
        var navLinks = container.querySelectorAll('.page-nav');
        for (var j = 0; j < navLinks.length; j++) {
            navLinks[j].addEventListener('click', function(e) {
                e.preventDefault();
                var page = parseInt(this.getAttribute('data-page'));
                if (page >= 1 && page <= totalPages) {
                    currentPage = page;
                    renderTable();
                }
            });
        }
    }

    // ===== MODAL: ADICIONAR =====

    window.openAddModal = function() {
        document.getElementById('modalTitle').textContent = 'Novo Item';
        document.getElementById('itemForm').reset();
        document.getElementById('itemId').value = '';

        currentModal = new bootstrap.Modal(document.getElementById('itemModal'));
        currentModal.show();
    };

    // ===== MODAL: EDITAR =====

    function editItem(id) {
        CatalogService.getById(id).then(function(item) {
            document.getElementById('modalTitle').textContent = 'Editar Item';
            document.getElementById('itemId').value = item.id;
            document.getElementById('itemName').value = item.nome;
            document.getElementById('itemType').value = item.tipo;

            currentModal = new bootstrap.Modal(document.getElementById('itemModal'));
            currentModal.show();
        }).catch(function() {
            NotificationSystem.error('Não foi possível localizar o item selecionado.', 'Item Não Encontrado');
        });
    }

    // ===== SALVAR ITEM =====

    window.saveItem = function() {
        var id = document.getElementById('itemId').value;
        var nome = document.getElementById('itemName').value.trim();
        var tipo = document.getElementById('itemType').value;

        if (!nome) {
            NotificationSystem.warning('Por favor, informe o nome do item.', 'Campos Obrigatórios');
            return;
        }

        var promise;
        if (id) {
            // Edição
            promise = CatalogService.update(id, { nome: nome, tipo: tipo });
        } else {
            // Novo item
            promise = CatalogService.create({ nome: nome, tipo: tipo });
        }

        promise.then(function() {
            if (currentModal) currentModal.hide();
            renderTable();
            NotificationSystem.success(id ? 'Item atualizado com sucesso!' : 'Item adicionado com sucesso!', 'Item Salvo');
        }).catch(function(err) {
            console.error('Erro ao salvar item:', err);
            NotificationSystem.error('Não foi possível salvar o item.', 'Erro ao Salvar');
        });
    };

    // ===== EXCLUIR ITEM =====

    function deleteItem(id) {
        NotificationSystem.confirm({
            title: 'Excluir Item',
            message: 'Este item será removido permanentemente da biblioteca.',
            confirmText: 'Excluir',
            confirmClass: 'btn-danger',
            onConfirm: function() {
                CatalogService.delete(id).then(function() {
                    renderTable();
                    NotificationSystem.success('Item excluído com sucesso!', 'Item Excluído');
                }).catch(function(err) {
                    console.error('Erro ao excluir item:', err);
                    NotificationSystem.error('Não foi possível excluir o item.', 'Erro ao Excluir');
                });
            }
        });
    }

})();
