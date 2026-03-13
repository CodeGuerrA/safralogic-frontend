/**
 * SafraLogic — FieldService
 * Serviço de domínio para operações com Talhões.
 */
var FieldService = (function() {
    'use strict';

    // Função auxiliar para mapear o formato do backend para o formato do frontend
    function mapField(backendField) {
        if (!backendField) return null;
        return {
            id: backendField.id,
            propertyId: backendField.farmId || backendField.propertyId,
            name: backendField.identification || backendField.name,
            area: backendField.area,
            crop: backendField.currentCrop || backendField.crop,
            soilType: backendField.soilType,
            soil: backendField.soilType, // Alias para compatibilidade com a UI
            createdAt: backendField.createdAt,
            updatedAt: backendField.updatedAt
        };
    }

    return {
        /** Lista todos os talhões */
        getAll: function() {
            // Pode precisar buscar todos os talhoes, como o backend usa paginacao com padrao de 10 por pagina,
            // podemos passar um size grande ou usar endpoint especifico se existir
            return ApiClient.get('/fields?size=1000').then(function(res) {
                var list = res.content || res;
                if (Array.isArray(list)) {
                    return list.map(mapField);
                }
                return [];
            });
        },

        /** Busca talhão por ID */
        getById: function(id) {
            return ApiClient.get('/fields/' + id).then(mapField);
        },

        /** Lista talhões de uma propriedade com paginação */
        getByProperty: function(farmId, page, size) {
            var url = '/fields?farmId=' + farmId;
            url += '&page=' + (page || 0) + '&size=' + (size || 1000) + '&sort=identification,asc';
            return ApiClient.get(url).then(function(res) {
                var list = res.content || res;
                if (Array.isArray(list)) {
                    return list.map(mapField);
                }
                return [];
            });
        },

        /** Cria novo talhão vinculado a uma propriedade */
        create: function(farmId, data) {
            // Mapeia frontend -> backend (CreateFieldRequest)
            var payload = {
                farmId: parseInt(farmId, 10),
                identification: data.name || data.identification,
                area: parseFloat(data.area),
                currentCrop: data.crop || data.currentCrop || null,
                soilType: data.soilType || data.soil || 'Não informado'
            };
            return ApiClient.post('/fields', payload).then(mapField);
        },

        /** Atualiza talhão existente */
        update: function(id, data) {
            // Mapeia frontend -> backend (UpdateFieldRequest)
            var payload = {
                identification: data.name || data.identification,
                area: parseFloat(data.area),
                currentCrop: data.crop || data.currentCrop || null,
                soilType: data.soilType || data.soil || 'Não informado'
            };
            return ApiClient.put('/fields/' + id, payload).then(mapField);
        },

        /** Remove talhão (cascade: visitas, operações, ciclos) */
        delete: function(id) {
            return ApiClient.del('/fields/' + id);
        }
    };

})();

window.FieldService = FieldService;
