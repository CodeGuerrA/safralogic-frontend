doc/**
 * SafraLogic — CatalogService
 * Serviço de domínio para gerenciamento da Biblioteca Agrícola (Diagnósticos).
 * Conectado ao endpoint real: /agricultural-libraries
 */
var CatalogService = (function() {
    'use strict';

    var RESOURCE = '/agricultural-libraries';

    // Mapeia tipo do backend (PEST/DISEASE/DEFICIENCY) para o frontend (praga/doenca/deficiencia)
    var TYPE_FROM_BACKEND = {
        'PEST': 'praga',
        'DISEASE': 'doenca',
        'DEFICIENCY': 'deficiencia'
    };

    // Mapeia tipo do frontend (praga/doenca/deficiencia) para o backend (PEST/DISEASE/DEFICIENCY)
    var TYPE_TO_BACKEND = {
        'praga': 'PEST',
        'doenca': 'DISEASE',
        'deficiencia': 'DEFICIENCY'
    };

    function mapFromBackend(item) {
        if (!item) return null;
        return {
            id: item.id,
            nome: item.name,
            tipo: TYPE_FROM_BACKEND[item.type] || item.type
        };
    }

    function mapToBackend(data) {
        return {
            name: data.nome || data.name,
            type: TYPE_TO_BACKEND[data.tipo] || data.tipo
        };
    }

    return {
        /** Lista todos os diagnósticos (pragas, doenças, deficiências) */
        getAll: function() {
            return ApiClient.get(RESOURCE + '?size=1000').then(function(res) {
                var list = res.content || res;
                if (Array.isArray(list)) {
                    return list.map(mapFromBackend);
                }
                return [];
            });
        },

        /** Busca diagnóstico por ID */
        getById: function(id) {
            return ApiClient.get(RESOURCE + '/' + id).then(mapFromBackend);
        },

        /** Filtra por tipo: 'praga', 'doenca', 'deficiencia' */
        getByType: function(tipo) {
            return this.getAll().then(function(all) {
                var filtered = [];
                for (var i = 0; i < all.length; i++) {
                    if (all[i].tipo === tipo) filtered.push(all[i]);
                }
                return filtered;
            });
        },

        /** Cria novo diagnóstico */
        create: function(data) {
            return ApiClient.post(RESOURCE, mapToBackend(data)).then(mapFromBackend);
        },

        /** Atualiza diagnóstico existente */
        update: function(id, data) {
            return ApiClient.put(RESOURCE + '/' + id, mapToBackend(data)).then(mapFromBackend);
        },

        /** Remove diagnóstico */
        delete: function(id) {
            return ApiClient.del(RESOURCE + '/' + id);
        }
    };

})();

window.CatalogService = CatalogService;
