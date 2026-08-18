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
            latitude: backendFarm.latitude,
            longitude: backendFarm.longitude,
            createdAt: backendFarm.createdAt,
            updatedAt: backendFarm.updatedAt
        };
    }

    return {
        getAll: function() {
            return ApiClient.get('/farms?size=1000').then(function(res) {
                var list = Array.isArray(res) ? res : [];
                return list.map(mapFarm);
            });
        },

        /** Busca propriedade por ID */
        getById: function(id) {
            return ApiClient.get('/farms/' + id).then(mapFarm);
        },

        getByProducer: function(producerId) {
            return ApiClient.get('/farms?producerId=' + producerId + '&size=1000').then(function(res) {
                var list = Array.isArray(res) ? res : [];
                return list.map(mapFarm);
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

        /**
         * Grava a coordenada geográfica da propriedade.
         * Endpoint dedicado (PATCH /location), separado de update(): marcar a
         * fazenda no mapa é ação distinta de editar os dados cadastrais.
         */
        updateLocation: function(id, latitude, longitude) {
            var payload = {
                latitude: latitude,
                longitude: longitude
            };
            return ApiClient.patch('/farms/' + id + '/location', payload).then(mapFarm);
        },

        /** Remove propriedade (cascade: talhões, visitas, etc.) */
        delete: function(id) {
            return ApiClient.del('/farms/' + id);
        }
    };

})();

window.PropertyService = PropertyService;
