/**
 * SafraLogic - ReportService
 * Servico de dominio para geracao, persistencia e envio de relatorios.
 */
const ReportService = (function() {
    'use strict';

    return {
        /** Lista todos os relatorios */
        getAll: function() {
            return ApiClient.get('/reports');
        },

        /** Busca relatorio por ID */
        getById: function(id) {
            return ApiClient.get('/reports/' + id);
        },

        /** Cria novo relatorio */
        create: function(data) {
            return ApiClient.post('/reports', data);
        },

        /** Atualiza um relatorio existente */
        update: function(id, data) {
            return ApiClient.put('/reports/' + id, data);
        },

        /** Remove relatorio (cascade: historico de envio) */
        delete: function(id) {
            return ApiClient.del('/reports/' + id);
        },

        /** Lista todos os envios de relatorio */
        getAllSends: function() {
            return ApiClient.get('/report_sends');
        },

        /** Lista envios de um relatorio */
        getSendsByReport: function(reportId) {
            return ApiClient.get('/reports/' + reportId + '/report_sends');
        },

        /** Registra envio de relatorio */
        createSend: function(reportId, data) {
            return ApiClient.post('/reports/' + reportId + '/report_sends', data);
        }
    };
})();

window.ReportService = ReportService;
