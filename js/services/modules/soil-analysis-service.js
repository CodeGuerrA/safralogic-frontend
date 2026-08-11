/**
 * SafraLogic — SoilAnalysisService
 * Serviço de domínio para operações de Análise de Solo.
 * Backend: POST/GET /fields/{fieldId}/soil-analyses, DELETE /soil-analyses/{id}
 * PDF:     GET /soil-analyses/pdf/{objectKey}
 */
var SoilAnalysisService = (function() {
    'use strict';

    var PDF_PATH = '/soil-analyses/pdf/';

    function mapAnalysis(item) {
        return {
            id: item.id,
            fieldId: item.fieldId,
            fileName: item.fileName,
            objectKey: item.objectKey,
            createdAt: item.createdAt
        };
    }

    return {
        /** Lista análises de solo de um ciclo específico (mapeadas) */
        getByCycle: function(cycleId) {
            return ApiClient.get('/cycles/' + cycleId + '/soil-analyses?size=1000').then(function(res) {
                var list = Array.isArray(res) ? res : (res && Array.isArray(res.content) ? res.content : []);
                return list.map(mapAnalysis);
            });
        },

        /** Lista análises de solo do talhão */
        getByField: function(fieldId) {
            return ApiClient.get('/fields/' + fieldId + '/soil-analyses').then(function(res) {
                var list = Array.isArray(res) ? res : (res && Array.isArray(res.content) ? res.content : []);
                return list.map(mapAnalysis);
            });
        },

        /** Faz upload do PDF para o backend via multipart/form-data */
        uploadPdf: function(fieldId, file) {
            var formData = new FormData();
            formData.append('file', file);
            return ApiClient.upload('/fields/' + fieldId + '/soil-analyses', formData)
                .then(mapAnalysis);
        },

        /** Remove análise e PDF do storage */
        delete: function(id) {
            return ApiClient.del('/soil-analyses/' + id);
        },

        /** Retorna a URL pública para abrir o PDF no navegador */
        getPdfUrl: function(objectKey) {
            // Deriva do ApiClient em vez de repetir a URL do backend: a cópia
            // hardcoded aqui ficou apontando para uma porta morta (8082 vs 8092).
            // Resolvido na chamada, não na carga do módulo, porque a ordem dos
            // <script> não garante que ApiClient já exista neste ponto.
            return ApiClient.getBaseUrl() + PDF_PATH + objectKey;
        }
    };

})();

window.SoilAnalysisService = SoilAnalysisService;
