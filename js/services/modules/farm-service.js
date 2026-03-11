/**
 * SafraLogic — FarmService
 * Serviço de domínio para operações com Fazendas.
 */
var FarmService = (function() {
    'use strict';

    return {
        /** Lista fazendas de um produtor com paginação */
        getByProducer: function(producerId, page, size) {
            var url = '/farms?';
            if (producerId !== null && producerId !== undefined) {
                url += 'producerId=' + producerId + '&';
            }
            url += 'page=' + (page || 0) + '&size=' + (size || 20) + '&sort=name,asc';
            return ApiClient.get(url);
        },

        /** Busca fazenda por ID */
        getById: function(id) {
            return ApiClient.get('/farms/' + id);
        },

        /** Cria nova fazenda vinculada a um produtor */
        create: function(data) {
            return ApiClient.post('/farms', data);
        },

        /** Atualiza fazenda existente */
        update: function(id, data) {
            return ApiClient.put('/farms/' + id, data);
        },

        /** Remove fazenda (soft delete) */
        delete: function(id) {
            return ApiClient.del('/farms/' + id);
        }
    };

})();

window.FarmService = FarmService;
