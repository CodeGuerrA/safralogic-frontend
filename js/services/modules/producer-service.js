/**
 * SafraLogic — ProducerService
 * Serviço de domínio para operações com Produtores.
 */
var ProducerService = (function() {
    'use strict';

    // ═══════════════════ VARIÁVEIS PRIVADAS ═══════════════════════
    var RESOURCE = '/producers';

    // Função auxiliar para mapear o formato do backend para o formato do frontend
    function mapProducer(backendProducer) {
        if (!backendProducer) return null;
        return {
            id: backendProducer.id,
            name: backendProducer.name,
            document: backendProducer.document,
            whatsapp: backendProducer.whatsapp,
            phone: backendProducer.whatsapp, // Alias para UI
            email: backendProducer.email,
            farmCount: backendProducer.farmCount || 0,
            createdAt: backendProducer.createdAt,
            updatedAt: backendProducer.updatedAt
        };
    }

    // ═══════════════════ API PÚBLICA ══════════════════════════════
    return {
        /** Lista todos os produtores */
        getAll: function() {
            return ApiClient.get(RESOURCE + '?size=1000').then(function(res) {
                var list = res.content || res;
                if (Array.isArray(list)) {
                    return list.map(mapProducer);
                }
                return [];
            });
        },

        /** Lista produtores com paginação server-side */
        getPage: function(page, size) {
            return ApiClient.get(RESOURCE + '?page=' + page + '&size=' + (size || 20) + '&sort=name,asc').then(function(res) {
                var list = res.content || res;
                if (Array.isArray(list)) {
                    return list.map(mapProducer);
                }
                return [];
            });
        },

        /** Busca produtor por ID */
        getById: function(id) {
            return ApiClient.get(RESOURCE + '/' + id).then(mapProducer);
        },

        /** Cria novo produtor */
        create: function(data) {
            var payload = Object.assign({}, data);
            if (payload.phone && !payload.whatsapp) payload.whatsapp = payload.phone;
            return ApiClient.post(RESOURCE, payload).then(mapProducer);
        },

        /** Atualiza produtor existente */
        update: function(id, data) {
            var payload = Object.assign({}, data);
            if (payload.phone && !payload.whatsapp) payload.whatsapp = payload.phone;
            return ApiClient.put(RESOURCE + '/' + id, payload).then(mapProducer);
        },

        /** Remove produtor (cascade as propriedades e talhões) */
        delete: function(id) {
            return ApiClient.del(RESOURCE + '/' + id);
        },

        /** Busca produtores por query (nome ou documento) */
        search: function(query, page, size) {
            var url = RESOURCE + '/search?query=' + encodeURIComponent(query);
            if (page !== undefined) {
                url += '&page=' + page + '&size=' + (size || 20) + '&sort=name,asc';
            }
            return ApiClient.get(url).then(function(res) {
                var list = res.content || res;
                if (Array.isArray(list)) {
                    return list.map(mapProducer);
                }
                return [];
            });
        }
    };

})();

// Exportação explícita
window.ProducerService = ProducerService;
