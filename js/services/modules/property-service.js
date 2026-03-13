/**
 * SafraLogic — PropertyService
 * Serviço de domínio para operações com Propriedades.
 */
var PropertyService = (function() {
    'use strict';

    // Função auxiliar para mapear o formato do backend para o formato do frontend
    function mapFarm(backendFarm) {
        if (!backendFarm) return null;
        return {
            id: backendFarm.id,
            producerId: backendFarm.producerId,
            name: backendFarm.name,
            city: backendFarm.city,
            region: backendFarm.state, // state do backend mapeia para region no front
            state: backendFarm.state,
            fieldCount: backendFarm.fieldCount || 0,
            createdAt: backendFarm.createdAt,
            updatedAt: backendFarm.updatedAt
        };
    }

    return {
        /** Lista todas as propriedades */
        getAll: function() {
            return ApiClient.get('/farms?size=1000').then(function(res) {
                var list = res.content || res;
                if (Array.isArray(list)) {
                    return list.map(mapFarm);
                }
                return [];
            });
        },

        /** Busca propriedade por ID */
        getById: function(id) {
            return ApiClient.get('/farms/' + id).then(mapFarm);
        },

        /** Lista propriedades de um produtor */
        getByProducer: function(producerId) {
            return ApiClient.get('/farms?producerId=' + producerId + '&size=1000').then(function(res) {
                var list = res.content || res;
                if (Array.isArray(list)) {
                    return list.map(mapFarm);
                }
                return [];
            });
        },

        /** Cria nova propriedade vinculada a um produtor */
        create: function(producerId, data) {
            // No backend novo, o producerId vai no corpo do JSON
            var payload = {
                producerId: parseInt(producerId, 10),
                name: data.name,
                city: data.city,
                state: data.state || data.region
            };
            return ApiClient.post('/farms', payload).then(mapFarm);
        },

        /** Atualiza propriedade existente */
        update: function(id, data) {
            var payload = {
                name: data.name,
                city: data.city,
                state: data.state || data.region
            };
            return ApiClient.put('/farms/' + id, payload).then(mapFarm);
        },

        /** Remove propriedade (cascade: talhões, visitas, etc.) */
        delete: function(id) {
            return ApiClient.del('/farms/' + id);
        }
    };

})();

window.PropertyService = PropertyService;
