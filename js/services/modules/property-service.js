/**
 * SafraLogic — PropertyService
 * Serviço de domínio para operações com Propriedades.
 */
const PropertyService = (function() {
    'use strict';

    return {
        /** Lista todas as propriedades */
        getAll: function() {
            return ApiClient.get('/properties');
        },

        /** Busca propriedade por ID */
        getById: function(id) {
            return ApiClient.get('/properties/' + id);
        },

        /** Lista propriedades de um produtor */
        getByProducer: function(producerId) {
            return ApiClient.get('/producers/' + producerId + '/properties');
        },

        /** Cria nova propriedade vinculada a um produtor */
        create: function(producerId, data) {
            return ApiClient.post('/producers/' + producerId + '/properties', data);
        },

        /** Atualiza propriedade existente */
        update: function(id, data) {
            return ApiClient.put('/properties/' + id, data);
        },

        /** Remove propriedade (cascade: talhões, visitas, etc.) */
        delete: function(id) {
            return ApiClient.del('/properties/' + id);
        }
    };

})();

window.PropertyService = PropertyService;
