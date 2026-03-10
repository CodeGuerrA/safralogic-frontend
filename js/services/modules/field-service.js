/**
 * SafraLogic — FieldService
 * Serviço de domínio para operações com Talhões.
 */
var FieldService = (function() {
    'use strict';

    return {
        /** Lista todos os talhões */
        getAll: function() {
            return ApiClient.get('/fields');
        },

        /** Busca talhão por ID */
        getById: function(id) {
            return ApiClient.get('/fields/' + id);
        },

        /** Lista talhões de uma propriedade */
        getByProperty: function(farmId) {
            return ApiClient.get('/fields?farmId=' + farmId);
        },

        /** Cria novo talhão vinculado a uma propriedade */
        create: function(farmId, data) {
            var fieldData = Object.assign({}, data, { farmId: farmId });
            return ApiClient.post('/fields', fieldData);
        },

        /** Atualiza talhão existente */
        update: function(id, data) {
            return ApiClient.put('/fields/' + id, data);
        },

        /** Remove talhão (cascade: visitas, operações, ciclos) */
        delete: function(id) {
            return ApiClient.del('/fields/' + id);
        }
    };

})();

window.FieldService = FieldService;
