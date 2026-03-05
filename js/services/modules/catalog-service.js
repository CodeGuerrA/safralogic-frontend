/**
 * SafraLogic — CatalogService
 * Serviço de domínio para gerenciamento da Biblioteca Agrícola (Diagnósticos).
 * Substitui o antigo DiagnosticsManager.
 */
var CatalogService = (function() {
    'use strict';

    return {
        /** Lista todos os diagnósticos (pragas, doenças, deficiências) */
        getAll: function() {
            return ApiClient.get('/diagnostics');
        },

        /** Busca diagnóstico por ID */
        getById: function(id) {
            return ApiClient.get('/diagnostics/' + id);
        },

        /** Filtra por tipo: 'praga', 'doenca', 'deficiencia' */
        getByType: function(tipo) {
            return this.getAll().then(function(all) {
                const filtered = [];
                for (let i = 0; i < all.length; i++) {
                    if (all[i].tipo === tipo) filtered.push(all[i]);
                }
                return filtered;
            });
        },

        /** Cria novo diagnóstico */
        create: function(data) {
            return ApiClient.post('/diagnostics', data);
        },

        /** Atualiza diagnóstico existente */
        update: function(id, data) {
            return ApiClient.put('/diagnostics/' + id, data);
        },

        /** Remove diagnóstico */
        delete: function(id) {
            return ApiClient.del('/diagnostics/' + id);
        },

        /** Reseta a biblioteca para os dados iniciais (útil para testes) */
        reset: function() {
            if (typeof MockBackend !== 'undefined') {
                MockBackend.reset();
            }
            return this.getAll();
        }
    };

})();

window.CatalogService = CatalogService;

