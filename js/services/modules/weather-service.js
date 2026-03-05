/**
 * SafraLogic — Weather Service (Mock)
 * Simula integração com OpenWeather API para validação climática.
 */
var WeatherService = (function () {
    'use strict';

    // Simula previsão baseada em hash da data para consistência
    function getSimulatedWeather(dateStr) {
        // Ex: 2023-10-25
        var day = parseInt(dateStr.split('-')[2]);
        var month = parseInt(dateStr.split('-')[1]);
        
        // Pseudo-random determinístico
        var seed = (day * month) % 10;

        // Padrões simulados
        // seed 0-2: Chuva
        // seed 3-5: Vento forte
        // seed 6-9: Bom tempo
        
        if (seed < 3) {
            return {
                condition: 'Rain',
                temp: 22,
                humidity: 85,
                windSpeed: 15,
                description: 'Chuva moderada'
            };
        } else if (seed < 6) {
            return {
                condition: 'Cloudy',
                temp: 26,
                humidity: 60,
                windSpeed: 25, // Vento forte
                description: 'Nublado com ventos fortes'
            };
        } else {
            return {
                condition: 'Clear',
                temp: 28,
                humidity: 45,
                windSpeed: 5,
                description: 'Céu limpo'
            };
        }
    }

    // Regras de Risco
    function analyzeRisk(operationType, weather) {
        var risks = [];
        var type = operationType.toLowerCase();

        // 1. Pulverização: Vento > 10km/h ou Chuva ou Umidade < 50% (idealmente entre 50-80%)
        if (type.includes('pulverização') || type.includes('aplicação')) {
            if (weather.windSpeed > 10) {
                risks.push({ level: 'high', message: 'Vento de ' + weather.windSpeed + 'km/h inadequado (Deriva).' });
            }
            if (weather.condition === 'Rain') {
                risks.push({ level: 'high', message: 'Chuva prevista (Lavagem do produto).' });
            }
            if (weather.humidity < 50) {
                risks.push({ level: 'medium', message: 'Umidade baixa (' + weather.humidity + '%). Risco de evaporação.' });
            }
        }

        // 2. Plantio: Chuva excessiva (barro) ou Seca extrema
        if (type.includes('plantio')) {
             if (weather.condition === 'Rain' && seed < 1) { // Chuva forte
                risks.push({ level: 'medium', message: 'Solo pode estar encharcado.' });
            }
        }

        // 3. Colheita: Chuva é bloqueante
        if (type.includes('colheita')) {
             if (weather.condition === 'Rain') {
                risks.push({ level: 'high', message: 'Chuva impede colheita (Umidade do grão).' });
            }
        }

        return {
            safe: risks.length === 0,
            risks: risks,
            weather: weather
        };
    }

    return {
        getForecast: function (lat, lon, dateStr) {
            return new Promise(function(resolve) {
                setTimeout(function() {
                    resolve(getSimulatedWeather(dateStr));
                }, 300); // Latency simulation
            });
        },

        checkOperation: function (operationType, dateStr) {
            return this.getForecast(0, 0, dateStr).then(function(weather) {
                return analyzeRisk(operationType, weather);
            });
        },

        findBestWindow: function (operationType, startDateStr, daysToCheck) {
            var suggestions = [];
            var start = new Date(startDateStr);
            
            // Verifica os próximos 'daysToCheck' dias
            var promises = [];
            for (var i = 1; i <= daysToCheck; i++) {
                var d = new Date(start);
                d.setDate(d.getDate() + i);
                var dStr = d.toISOString().split('T')[0];
                
                (function(date) {
                    promises.push(
                        getSimulatedWeather(date).then(function(w) {
                            var analysis = analyzeRisk(operationType, w);
                            if (analysis.safe) {
                                return { date: date, weather: w };
                            }
                            return null;
                        })
                    );
                })(dStr);
            }

            return Promise.all(promises).then(function(results) {
                return results.filter(function(r) { return r !== null; });
            });
        }
    };
})();
