/**
 * SafraLogic — VisitService
 * Serviço de domínio para operações com Visitas Técnicas.
 */
const VisitService = (function() {
    'use strict';

    return {
        /** Lista todas as visitas */
        getAll: function() {
            return ApiClient.get('/visits');
        },

        /** Busca visita por ID */
        getById: function(id) {
            return ApiClient.get('/visits/' + id);
        },

        /** Lista visitas de um talhão */
        getByField: function(fieldId) {
            return ApiClient.get('/fields/' + fieldId + '/visits');
        },

        /** Cria nova visita vinculada a um talhão */
        create: function(fieldId, data) {
            return ApiClient.post('/fields/' + fieldId + '/visits', data);
        },

        /** Atualiza visita existente */
        update: function(id, data) {
            return ApiClient.put('/visits/' + id, data);
        },

        /** Remove visita */
        delete: function(id) {
            return ApiClient.del('/visits/' + id);
        }
    };

})();

window.VisitService = VisitService;
