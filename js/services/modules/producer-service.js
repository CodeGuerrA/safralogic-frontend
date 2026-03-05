/**
 * SafraLogic — ProducerService
 * Serviço de domínio para operações com Produtores.
 */
const ProducerService = (function() {
    'use strict';

    return {
        /** Lista todos os produtores */
        getAll: function() {
            return ApiClient.get('/producers');
        },

        /** Busca produtor por ID */
        getById: function(id) {
            return ApiClient.get('/producers/' + id);
        },

        /** Cria novo produtor */
        create: function(data) {
            return ApiClient.post('/producers', data);
        },

        /** Atualiza produtor existente */
        update: function(id, data) {
            return ApiClient.put('/producers/' + id, data);
        },

        /** Remove produtor (cascade: propriedades → talhões) */
        delete: function(id) {
            return ApiClient.del('/producers/' + id);
        }
    };

})();

window.ProducerService = ProducerService;
