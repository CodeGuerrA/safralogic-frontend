/**
 * SafraLogic — ProducerService
 * Serviço de domínio para operações com Produtores.
 */
var ProducerService = (function() {
    'use strict';

    // ═══════════════════ VARIÁVEIS PRIVADAS ═══════════════════════
    var RESOURCE = '/producers';

    // ═══════════════════ API PÚBLICA ══════════════════════════════
    return {
        /** Lista todos os produtores */
        getAll: function() {
            return ApiClient.get(RESOURCE);
        },

        /** Lista produtores com paginação server-side */
        getPage: function(page, size) {
            return ApiClient.get(RESOURCE + '?page=' + page + '&size=' + (size || 20) + '&sort=name,asc');
        },

        /** Busca produtor por ID */
        getById: function(id) {
            return ApiClient.get(RESOURCE + '/' + id);
        },

        /** Cria novo produtor */
        create: function(data) {
            return ApiClient.post(RESOURCE, data);
        },

        /** Atualiza produtor existente */
        update: function(id, data) {
            return ApiClient.put(RESOURCE + '/' + id, data);
        },

        /** Remove produtor (cascade as propriedades e talhões) */
        delete: function(id) {
            return ApiClient.del(RESOURCE + '/' + id);
        },

        /** Busca produtores por query (nome ou documento) */
        search: function(query, page, size) {
            var url = RESOURCE + '/search?query=' + encodeURIComponent(query);
            if (page !== undefined) {
                url += '&page=' + page + '&size=' + (size || 20) + '&sort=name,asc';
            }
            return ApiClient.get(url);
        }
    };

})();

// Exportação explícita
window.ProducerService = ProducerService;
