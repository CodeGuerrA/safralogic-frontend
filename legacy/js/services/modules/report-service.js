/**
 * SafraLogic — ReportService
 * Serviço de domínio para geração, persistência e envio de relatórios.
 */
var ReportService = (function() {
    'use strict';

    var GENERATE_ENDPOINT = '/reports/generate';

    return {
        /**
         * Gera o relatório no backend e devolve o METADADO (não o arquivo).
         *
         * O PDF fica arquivado no servidor e é buscado depois por getPdf(), no
         * preview ou no download. Devolver os bytes aqui mandaria o arquivo duas
         * vezes para quem só quer ver a linha nova na lista.
         *
         * @param {{farmId:number, fieldIds:number[], cycleId:?number,
         *          type:string, useAi:boolean}} payload
         */
        generate: function(payload) {
            return ApiClient.post(GENERATE_ENDPOINT, payload);
        },

        /**
         * Baixa o PDF de um relatorio do historico como Blob.
         *
         * Precisa ser Blob (e nao a URL num iframe/href) por dois motivos: o
         * endpoint e autenticado, e uma URL crua nao carrega o Bearer; e o
         * Spring responde X-Frame-Options: DENY, que impede o iframe de
         * renderizar a resposta do backend. O blob: e same-origin da pagina e
         * escapa dos dois problemas.
         */
        getPdf: function(id) {
            var endpoint = '/reports/' + id + '/pdf';
            return fetch(ApiClient.getBaseUrl() + endpoint, {
                method: 'GET',
                headers: ApiClient.getHeaders(endpoint, 'application/pdf')
            }).then(function(res) {
                if (!res.ok) {
                    throw new Error('Não foi possível abrir o relatório (HTTP ' + res.status + ').');
                }
                return res.blob();
            });
        },

        /** Historico de relatorios gerados pelo usuario autenticado */
        getAll: function() {
            return ApiClient.get('/reports').then(function(res) {
                var list = Array.isArray(res) ? res : (res && Array.isArray(res.content) ? res.content : []);
                return list.map(function(r) {
                    return {
                        id: r.id,
                        // A tela filtra o historico por "fazenda" usando propertyId;
                        // no backend a mesma coisa se chama farmId.
                        propertyId: r.farmId,
                        fieldId: r.fieldId,
                        cycleId: r.cycleId,
                        type: r.type,
                        periodStart: r.periodStart,
                        periodEnd: r.periodEnd,
                        observation: r.observation,
                        useAi: r.useAi,
                        fileName: r.fileName,
                        // Nome para exibir; o id (generatedBy) so serve de reserva
                        // quando o token nao trouxe nome no momento da geracao.
                        generatedBy: r.generatedByName || r.generatedBy,
                        createdAt: r.createdAt
                    };
                });
            });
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
