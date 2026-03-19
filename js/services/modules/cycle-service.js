/**
 * SafraLogic — CycleService
 * Serviço de domínio para gerenciamento de Ciclos de Cultura.
 */
var CycleService = (function() {
    'use strict';

    return {
        /** Lista todos os ciclos (apenas para debug ou dashboard geral) */
        getAll: function() {
            return ApiClient.get('/cycles');
        },

        /** Busca ciclo por ID */
        getById: function(id) {
            return ApiClient.get('/cycles/' + id);
        },

        /** Lista ciclos de um talhão */
        getByField: function(fieldId) {
            return ApiClient.get('/fields/' + fieldId + '/cycles');
        },

        /** Retorna o ciclo ativo de um talhão (status === 'ACTIVE') */
        getActiveCycle: function(fieldId) {
            return this.getByField(fieldId).then(function(cycles) {
                var active = null;
                for (var i = 0; i < cycles.length; i++) {
                    if (cycles[i].status === 'ACTIVE') { active = cycles[i]; break; }
                }
                return active;
            });
        },

        /** Retorna ciclos encerrados de um talhão */
        getHistory: function(fieldId) {
            return this.getByField(fieldId).then(function(cycles) {
                var completed = [];
                for (var i = 0; i < cycles.length; i++) {
                    if (cycles[i].status === 'COMPLETED' || cycles[i].status === 'completed') completed.push(cycles[i]);
                }
                return completed;
            });
        },

        /** Inicia novo ciclo de cultura */
        startCycle: function(fieldId, data) {
            // O backend espera um CreateCycleRequest (vazio no momento)
            // mas usa o path /fields/{fieldId}/cycles para saber o talhão.
            return ApiClient.post('/fields/' + fieldId + '/cycles', data || {});
        },

        /** Encerra ciclo ativo */
        endCycle: function(cycleId, data) {
            return ApiClient.put('/cycles/' + cycleId + '/finalize', {});
        },

        /** Remove ciclo */
        delete: function(id) {
            return ApiClient.del('/cycles/' + id);
        }
    };

})();

window.CycleService = CycleService;
