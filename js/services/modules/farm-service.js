/**
 * SafraLogic — FarmService
 * Serviço de domínio para operações com Fazendas.
 */
var FarmService = (function() {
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
        /** Lista fazendas de um produtor com paginação */
        getByProducer: function(producerId, page, size) {
            var url = '/farms?';
            if (producerId !== null && producerId !== undefined) {
                url += 'producerId=' + producerId + '&';
            }
            url += 'page=' + (page || 0) + '&size=' + (size || 20) + '&sort=name,asc';
            return ApiClient.get(url).then(function(res) {
                var list = res.content || res;
                if (Array.isArray(list)) {
                    return list.map(mapFarm);
                }
                return [];
            });
        },

        /** Busca fazenda por ID */
        getById: function(id) {
            return ApiClient.get('/farms/' + id).then(mapFarm);
        },

        /** Cria nova fazenda vinculada a um produtor */
        create: function(data) {
            return ApiClient.post('/farms', data).then(mapFarm);
        },

        /** Atualiza fazenda existente */
        update: function(id, data) {
            return ApiClient.put('/farms/' + id, data).then(mapFarm);
        },

        /** Remove fazenda (soft delete) */
        delete: function(id) {
            return ApiClient.del('/farms/' + id);
        }
    };

})();

window.FarmService = FarmService;
