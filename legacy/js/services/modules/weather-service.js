/**
 * SafraLogic — Weather Service
 *
 * Consulta a avaliação de risco climático no backend, que aplica as regras
 * agronômicas sobre a previsão real (Open-Meteo) para a localização da fazenda.
 *
 * As regras NÃO moram mais aqui: ficam em
 * modules/weather/domain/service/OperationWeatherRiskAnalyzer.java, testadas e
 * como fonte única. Este arquivo só transporta e formata.
 */
var WeatherService = (function () {
    'use strict';

    // Espelha OperationType do backend. Mesmo mapeamento usado em
    // operation-service.js — o formulário guarda o rótulo em português.
    function toOperationType(tipo) {
        var normalized = tipo ? tipo.toUpperCase() : '';
        if (normalized.indexOf('PLANTIO') !== -1) return 'PLANTING';
        if (normalized.indexOf('PULVERIZAÇÃO') !== -1 || normalized.indexOf('APLICAÇÃO FUNGICIDA') !== -1) return 'SPRAYING';
        if (normalized.indexOf('ADUBAÇÃO') !== -1) return 'FERTILIZING';
        if (normalized.indexOf('COLHEITA') !== -1) return 'HARVESTING';
        if (normalized.indexOf('CALAGEM') !== -1) return 'LIMING';
        return 'OTHER';
    }

    return {
        /**
         * Avalia o risco climático de uma operação.
         *
         * Nunca rejeita: qualquer falha vira availability UNAVAILABLE, porque o
         * agendamento não pode ser bloqueado por uma informação acessória.
         */
        assessOperation: function (fieldId, tipo, dateStr) {
            var query = '?fieldId=' + encodeURIComponent(fieldId)
                + '&type=' + encodeURIComponent(toOperationType(tipo))
                + '&date=' + encodeURIComponent(dateStr);

            return ApiClient.get('/weather/operation-risk' + query)
                .catch(function (error) {
                    console.warn('Falha ao consultar previsão:', error);
                    return {
                        availability: 'UNAVAILABLE',
                        safe: false,
                        reason: 'Não foi possível consultar a previsão.',
                        risks: [],
                        forecast: null
                    };
                });
        },

        /**
         * Linhas do veredito, em ordem de leitura.
         *
         * Devolve texto puro — quem renderiza usa textContent. Nada de HTML aqui:
         * o motivo de indisponibilidade carrega cidade/estado digitados pelo usuário.
         */
        panelLines: function (assessment) {
            if (!assessment) return [];

            if (assessment.availability !== 'AVAILABLE') {
                return [{
                    icon: 'fas fa-cloud-question',
                    text: assessment.reason || 'Sem previsão para esta data.'
                }];
            }

            if (!assessment.risks || assessment.risks.length === 0) {
                return [{ icon: 'fas fa-circle-check', text: 'Condições favoráveis para esta operação.' }];
            }

            return assessment.risks.map(function (risk) {
                return {
                    icon: risk.level === 'HIGH' ? 'fas fa-triangle-exclamation' : 'fas fa-circle-exclamation',
                    text: risk.message
                };
            });
        },

        /** Os números que sustentam o veredito. Vazio quando não há previsão. */
        panelDataLine: function (assessment) {
            if (!assessment || !assessment.forecast) return '';
            var f = assessment.forecast;
            return 'Vento ' + f.windSpeedKmh.toFixed(0) + ' km/h · chuva '
                + f.precipitationMm.toFixed(1) + ' mm · umidade '
                + f.humidityPercent.toFixed(0) + '% · '
                + f.minTemperatureCelsius.toFixed(0) + '–' + f.maxTemperatureCelsius.toFixed(0) + ' °C';
        },

        /** Cor da borda: a gravidade mais alta manda. */
        panelVariant: function (assessment) {
            if (!assessment || assessment.availability !== 'AVAILABLE') return 'unknown';
            if (!assessment.risks || assessment.risks.length === 0) return 'clear';
            return assessment.risks.some(function (r) { return r.level === 'HIGH'; }) ? 'high' : 'medium';
        }
    };
})();
