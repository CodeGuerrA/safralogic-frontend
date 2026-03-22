/**
 * SafraLogic — CycleService
 * Serviço de domínio para gerenciamento de Ciclos de Cultura.
 * Conectado ao backend: /fields/{fieldId}/cycles, /cycles/{id}/finalize
 */
var CycleService = (function() {
    'use strict';

    return {
        /** Lista ciclos de um talhão */
        getByField: function(fieldId) {
            return ApiClient.get('/fields/' + fieldId + '/cycles');
        },

        /** Retorna o ciclo ativo de um talhão (status === 'ACTIVE') */
        getActiveCycle: function(fieldId) {
            return this.getByField(fieldId).then(function(cycles) {
                var list = Array.isArray(cycles) ? cycles : [];
                for (var i = 0; i < list.length; i++) {
                    if (list[i].status === 'ACTIVE') return list[i];
                }
                return null;
            });
        },

        /** Retorna ciclos encerrados de um talhão */
        getHistory: function(fieldId) {
            return this.getByField(fieldId).then(function(cycles) {
                var list = Array.isArray(cycles) ? cycles : [];
                var completed = [];
                for (var i = 0; i < list.length; i++) {
                    if (list[i].status === 'COMPLETED') completed.push(list[i]);
                }
                return completed;
            });
        },

        /** Inicia novo ciclo de cultura (backend auto-gera nome e data) */
        startCycle: function(fieldId) {
            return ApiClient.post('/fields/' + fieldId + '/cycles', {});
        },

        /** Encerra ciclo ativo (backend define endDate = hoje) */
        endCycle: function(cycleId) {
            return ApiClient.put('/cycles/' + cycleId + '/finalize', {});
        },

        /** Retorna ciclo pelo ID */
        getCycleById: function(cycleId) {
            return ApiClient.get('/cycles/' + cycleId);
        },

        /** Retorna visitas de um ciclo */
        getVisits: function(cycleId) {
            return ApiClient.get('/cycles/' + cycleId + '/visits?size=1000');
        },

        /** Retorna operações de um ciclo */
        getOperations: function(cycleId) {
            return ApiClient.get('/cycles/' + cycleId + '/operations?size=1000');
        },

        /** Retorna análises de solo de um ciclo */
        getSoilAnalyses: function(cycleId) {
            return ApiClient.get('/cycles/' + cycleId + '/soil-analyses?size=1000');
        }
    };

})();

window.CycleService = CycleService;
