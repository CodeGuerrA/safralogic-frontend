/**
 * SafraLogic — OperationService
 * Serviço de domínio para operações (plantio, colheita, adubação, etc.)
 */
const OperationService = (function() {
    'use strict';

    const RESOURCE = '/operations';

    return {
        /** Lista todas as operações */
        getAll: function() {
            return ApiClient.get(RESOURCE);
        },

        /** Busca operação por ID */
        getById: function(id) {
            return ApiClient.get(RESOURCE + '/' + id);
        },

        /** Busca operações de um talhão específico */
        getByField: function(fieldId) {
            return ApiClient.get('/fields/' + fieldId + '/operations');
        },

        /** Cria nova operação (pode passar fieldId no corpo) */
        create: function(data) {
            return ApiClient.post(RESOURCE, data);
        },

        /** Atualiza operação existente */
        update: function(id, data) {
            return ApiClient.put(RESOURCE + '/' + id, data);
        },

        /** Remove operação */
        delete: function(id) {
            return ApiClient.del(RESOURCE + '/' + id);
        }
    };

})();

window.OperationService = OperationService;
