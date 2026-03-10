/**
 * SafraLogic — PropertyService
 * Serviço de domínio para operações com Propriedades.
 */
var PropertyService = (function() {
    'use strict';

    return {
        /** Lista todas as propriedades */
        getAll: function() {
            return ApiClient.get('/farms');
        },

        /** Busca propriedade por ID */
        getById: function(id) {
            return ApiClient.get('/farms/' + id);
        },

        /** Lista propriedades de um produtor */
        getByProducer: function(producerId) {
            return ApiClient.get('/farms?producerId=' + producerId);
        },

        /** Cria nova propriedade vinculada a um produtor */
        create: function(producerId, data) {
            // No backend novo, o producerId vai no corpo do JSON
            var farmData = Object.assign({}, data, { producerId: producerId });
            return ApiClient.post('/farms', farmData);
        },

        /** Atualiza propriedade existente */
        update: function(id, data) {
            return ApiClient.put('/farms/' + id, data);
        },

        /** Remove propriedade (cascade: talhões, visitas, etc.) */
        delete: function(id) {
            return ApiClient.del('/farms/' + id);
        }
    };

})();

window.PropertyService = PropertyService;
