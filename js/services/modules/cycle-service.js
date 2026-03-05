/**
 * SafraLogic — CycleService
 * Serviço de domínio para gerenciamento de Ciclos de Cultura.
 */
const CycleService = (function() {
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

        /** Retorna o ciclo ativo de um talhão (status === 'active') */
        getActiveCycle: function(fieldId) {
            return this.getByField(fieldId).then(function(cycles) {
                let active = null;
                for (let i = 0; i < cycles.length; i++) {
                    if (cycles[i].status === 'active') { active = cycles[i]; break; }
                }
                return active;
            });
        },

        /** Retorna ciclos encerrados de um talhão */
        getHistory: function(fieldId) {
            return this.getByField(fieldId).then(function(cycles) {
                const completed = [];
                for (let i = 0; i < cycles.length; i++) {
                    if (cycles[i].status === 'completed') completed.push(cycles[i]);
                }
                return completed;
            });
        },

        /** Inicia novo ciclo de cultura */
        startCycle: function(fieldId, data) {
            data.status = 'active';
            data.fieldId = fieldId;
            return ApiClient.post('/fields/' + fieldId + '/cycles', data);
        },

        /** Encerra ciclo ativo */
        endCycle: function(cycleId, data) {
            data.status = 'completed';
            return ApiClient.put('/cycles/' + cycleId, data);
        },

        /** Remove ciclo */
        delete: function(id) {
            return ApiClient.del('/cycles/' + id);
        }
    };

})();

window.CycleService = CycleService;
