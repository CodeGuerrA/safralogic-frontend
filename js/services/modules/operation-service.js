/**
 * SafraLogic — OperationService
 * Serviço de domínio para operações (plantio, colheita, adubação, etc.)
 */
var OperationService = (function() {
    'use strict';

    var RESOURCE = '/operations';

    // Data Mapper para compatibilidade Frontend <-> Backend
    function mapOperation(backendOp) {
        if (!backendOp) return null;
        
        // Mapeia Tipo
        var tipoLabel = backendOp.type;
        switch(backendOp.type) {
            case 'PLANTING': tipoLabel = 'Plantio'; break;
            case 'SPRAYING': tipoLabel = 'Pulverização'; break;
            case 'FERTILIZING': tipoLabel = 'Adubação'; break;
            case 'HARVESTING': tipoLabel = 'Colheita'; break;
            case 'LIMING': tipoLabel = 'Calagem'; break;
            case 'OTHER': tipoLabel = 'Outro'; break;
        }

        var statusLabel = backendOp.status === 'COMPLETED' ? 'completed' : 'pending';

        return {
            id: backendOp.id,
            fieldId: backendOp.fieldId,
            cycleId: backendOp.cycleId,
            tipo: tipoLabel,
            type: backendOp.type, // Alias nativo
            status: statusLabel,
            date: backendOp.date,
            hora: backendOp.time ? backendOp.time.substring(0, 5) : '', // 'HH:MM:SS' para 'HH:MM'
            time: backendOp.time,
            produto: backendOp.productDescription,
            dosagem: backendOp.dosage,
            area: backendOp.area,
            equipamento: backendOp.equipment,
            operador: backendOp.operator,
            estimativa: backendOp.estimatedYield,
            umidade: backendOp.grainMoisture,
            destino: backendOp.destination,
            visitaVinculada: backendOp.visitaVinculada
        };
    }

    function mapToBackend(frontendOp) {
        var opType = 'OTHER';
        var tipo = frontendOp.tipo ? frontendOp.tipo.toUpperCase() : '';
        if (tipo.includes('PLANTIO')) opType = 'PLANTING';
        else if (tipo.includes('PULVERIZAÇÃO') || tipo.includes('APLICAÇÃO FUNGICIDA')) opType = 'SPRAYING';
        else if (tipo.includes('ADUBAÇÃO')) opType = 'FERTILIZING';
        else if (tipo.includes('COLHEITA')) opType = 'HARVESTING';
        else if (tipo.includes('CALAGEM')) opType = 'LIMING';

        var opStatus = frontendOp.status === 'completed' ? 'COMPLETED' : 'PENDING';
        
        var parsedArea = parseFloat(frontendOp.area);
        if (isNaN(parsedArea)) parsedArea = 0;

        return {
            fieldId: parseInt(frontendOp.fieldId) || null,
            cycleId: frontendOp.cycleId,
            type: opType,
            status: opStatus,
            date: frontendOp.date,
            time: frontendOp.hora && frontendOp.hora.length === 5 ? frontendOp.hora + ':00' : frontendOp.hora || '00:00:00',
            area: parsedArea,
            equipment: frontendOp.equipamento,
            operator: frontendOp.operador,
            productDescription: frontendOp.produto,
            dosage: frontendOp.dosagem,
            estimatedYield: frontendOp.estimativa ? parseFloat(frontendOp.estimativa) : null,
            grainMoisture: frontendOp.umidade ? parseFloat(frontendOp.umidade) : null,
            destination: frontendOp.destino,
            visitaVinculada: frontendOp.visitaVinculada ? parseInt(frontendOp.visitaVinculada) : null
        };
    }

    return {
        /** Lista todas as operações */
        getAll: function() {
            return ApiClient.get(RESOURCE + '?size=1000').then(function(res) {
                var list = res.content || res;
                if (Array.isArray(list)) {
                    return list.map(mapOperation);
                }
                return [];
            });
        },

        /** Busca operação por ID */
        getById: function(id) {
            return ApiClient.get(RESOURCE + '/' + id).then(mapOperation);
        },

        /** Busca operações de um ciclo específico (mapeadas) */
        getByCycle: function(cycleId) {
            return ApiClient.get('/cycles/' + cycleId + '/operations?size=1000').then(function(res) {
                var list = Array.isArray(res) ? res : (res && Array.isArray(res.content) ? res.content : []);
                return list.map(mapOperation);
            });
        },

        /** Busca operações de um talhão específico */
        getByField: function(fieldId) {
            return ApiClient.get('/operations?fieldId=' + fieldId + '&size=1000').then(function(res) {
                var list = res.content || res;
                if (Array.isArray(list)) {
                    return list.map(mapOperation);
                }
                return [];
            });
        },

        /** Cria nova operação (pode passar fieldId no corpo) */
        create: function(data) {
            var payload = mapToBackend(data);
            return ApiClient.post(RESOURCE, payload).then(mapOperation);
        },

        /** Atualiza operação existente */
        update: function(id, data) {
            var payload = mapToBackend(data);
            return ApiClient.put(RESOURCE + '/' + id, payload).then(mapOperation);
        },

        /** Finaliza operação (marca como COMPLETED) */
        finalize: function(id) {
            return ApiClient.put(RESOURCE + '/' + id + '/finalize', {}).then(mapOperation);
        },

        /** Remove operação */
        delete: function(id) {
            return ApiClient.del(RESOURCE + '/' + id);
        }
    };

})();

window.OperationService = OperationService;
