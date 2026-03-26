/**
 * SafraLogic — VisitService
 * Serviço de domínio para operações com Visitas Técnicas.
 * Conectado ao backend: /fields/{fieldId}/visits, /visits/{id}
 */
var VisitService = (function() {
    'use strict';

    // Mapeia tipo do backend (PEST/DISEASE/DEFICIENCY) para frontend (praga/doenca/deficiencia)
    var TYPE_FROM_BACKEND = {
        'PEST': 'praga',
        'DISEASE': 'doenca',
        'DEFICIENCY': 'deficiencia'
    };

    /** Mapeia um item diagnóstico do formato backend para frontend */
    function mapDiagnosticoFromBackend(d) {
        if (!d) return null;
        return {
            id: d.id,
            nome: d.name || '',
            tipo: TYPE_FROM_BACKEND[d.type] || d.type || '',
            nivel: d.nivel || 'LEVE'
        };
    }

    /** Converte HH:MM:SS para HH:MM */
    function stripSeconds(timeStr) {
        if (!timeStr) return '';
        var parts = timeStr.split(':');
        if (parts.length >= 2) return parts[0] + ':' + parts[1];
        return timeStr;
    }

    /** Mapeia uma visita do formato backend para frontend */
    function mapFromBackend(visit) {
        if (!visit) return null;
        return {
            id: visit.id,
            fieldId: visit.fieldId,
            cycleId: visit.cycleId,
            title: visit.title || '',
            date: visit.date || '',
            horaInicio: stripSeconds(visit.horaInicio),
            dataFim: visit.dataFim || '',
            horaFim: stripSeconds(visit.horaFim),
            diagnostico: visit.diagnostico || '',
            atividades: visit.atividades || '',
            proximasEtapas: visit.proximasEtapas || '',
            diagnosticos: Array.isArray(visit.diagnosticItems)
                ? visit.diagnosticItems.map(mapDiagnosticoFromBackend).filter(Boolean)
                : [],
            fotos: Array.isArray(visit.fotos)
                ? visit.fotos.map(function(key) {
                    return {
                        id: key,
                        dataUrl: ApiClient.getBaseUrl() + '/visits/photos/' + encodeURIComponent(key),
                        fileName: key.replace(/^[0-9a-f-]+-/, '') || 'foto.jpg',
                        mimeType: 'image/jpeg',
                        sizeBytes: 0,
                        createdAt: visit.createdAt || '',
                        fieldName: ''
                    };
                })
                : [],
            status: visit.status || 'OPEN',
            createdAt: visit.createdAt || '',
            updatedAt: visit.updatedAt || ''
        };
    }

    /** Converte diagnósticos selecionados para o formato esperado pelo backend */
    function extractDiagnosticItems(diagnosticos) {
        if (!Array.isArray(diagnosticos)) return [];
        return diagnosticos
            .filter(function(d) { return d.nome; })
            .map(function(d) { return { name: d.nome, nivel: d.nivel || 'LEVE' }; });
    }

    /** Monta o body de criação (sem fotos, horaInicio, horaFim, cycleId) */
    function mapCreateToBackend(data) {
        return {
            title: data.title,
            date: data.date,
            diagnostico: data.diagnostico || '',
            atividades: data.atividades || '',
            proximasEtapas: data.proximasEtapas || '',
            diagnosticItems: extractDiagnosticItems(data.diagnosticos)
        };
    }

    /** Monta o body de update (inclui fotos remanescentes para sincronizar remoções) */
    function mapUpdateToBackend(data) {
        var result = {
            title: data.title,
            diagnostico: data.diagnostico || '',
            atividades: data.atividades || '',
            proximasEtapas: data.proximasEtapas || '',
            diagnosticItems: extractDiagnosticItems(data.diagnosticos)
        };
        if (data.fotos !== undefined) {
            result.fotos = extractRemainingFotoKeys(data.fotos);
        }
        return result;
    }

    /** Extrai objectKeys das fotos existentes (sem rawFile = já estão no MinIO) */
    function extractRemainingFotoKeys(fotos) {
        if (!Array.isArray(fotos)) return [];
        return fotos
            .filter(function(p) { return !p.rawFile && !p.markedForRemoval; })
            .map(function(p) { return p.id; });
    }

    return {
        /** Lista visitas de um ciclo específico (mapeadas) */
        getByCycle: function(cycleId) {
            return ApiClient.get('/cycles/' + cycleId + '/visits?size=1000').then(function(res) {
                var list = Array.isArray(res) ? res : (res && Array.isArray(res.content) ? res.content : []);
                return list.map(mapFromBackend);
            });
        },

        /** Lista visitas de um talhão (todas, sem limite de paginação) */
        getByField: function(fieldId) {
            return ApiClient.get('/fields/' + fieldId + '/visits?size=1000').then(function(res) {
                var list = res && res.content ? res.content : (Array.isArray(res) ? res : []);
                return list.map(mapFromBackend);
            });
        },

        /** Busca visita por ID */
        getById: function(id) {
            return ApiClient.get('/visits/' + id).then(mapFromBackend);
        },

        /** Cria nova visita vinculada a um talhão (sem fotos — upload separado) */
        create: function(fieldId, data) {
            return ApiClient.post('/fields/' + fieldId + '/visits', mapCreateToBackend(data)).then(mapFromBackend);
        },

        /** Atualiza visita existente (sem fotos, sem horaFim) */
        update: function(id, data) {
            return ApiClient.put('/visits/' + id, mapUpdateToBackend(data)).then(mapFromBackend);
        },

        /** Finaliza visita (define horaFim = agora no servidor) */
        finalize: function(id) {
            return ApiClient.put('/visits/' + id + '/finalize', {}).then(mapFromBackend);
        },

        /**
         * Faz upload de uma foto para a visita (multipart/form-data).
         * @param {number} visitId
         * @param {File} file - Arquivo de imagem do input
         * @returns {Promise} VisitResponse atualizada
         */
        uploadPhoto: function(visitId, file) {
            var formData = new FormData();
            formData.append('file', file);
            return ApiClient.upload('/visits/' + visitId + '/photos', formData).then(mapFromBackend);
        },

        /** Remove visita (soft delete no backend, retorna 204) */
        delete: function(id) {
            return ApiClient.del('/visits/' + id);
        }
    };

})();

window.VisitService = VisitService;
