/**
 * SafraLogic — SoilAnalysisService
 * Serviço de domínio para operações de Análise de Solo.
 */
var SoilAnalysisService = (function() {
    'use strict';

    return {
        /** Lista histórico de análises do talhão */
        getByField: function(fieldId) {
            return ApiClient.get('/fields/' + fieldId + '/soil_analyses');
        },

        /** 
         * Simula upload de PDF e OCR.
         * Retorna promise com dados extraídos aleatórios para demonstração.
         */
        uploadPdf: function(fieldId, file) {
            return new Promise(function(resolve, reject) {
                // Simula delay de processamento (2 segundos)
                setTimeout(function() {
                    if (!file) {
                        reject({ message: "Nenhum arquivo selecionado." });
                        return;
                    }

                    // Textura (Garantir soma = 100%)
                    var areia = Math.floor(20 + Math.random() * 40);
                    var silte = Math.floor(10 + Math.random() * 20);
                    var argila = 100 - areia - silte;
                    
                    // Derivar classe textural (Embrapa)
                    var classeTextural = 'Arenoso';
                    if (argila >= 60) classeTextural = 'Muito Argiloso';
                    else if (argila >= 36) classeTextural = 'Argiloso';
                    else if (argila >= 26) classeTextural = 'Média/Barro';
                    else if (argila >= 16) classeTextural = 'Arenosa/Média';

                    // Bases
                    var caCmolc = 1.5 + Math.random() * 3;
                    var mgCmolc = 0.5 + Math.random() * 1.5;
                    var kMg = 30 + Math.random() * 100;
                    var kCmolc = kMg / 391;
                    
                    // Sódio (10% chance de ter sódio para testar PST)
                    var naCmolc = Math.random() > 0.9 ? +(0.1 + Math.random() * 1.0).toFixed(2) : 0.0;

                    // Cálculos estruturais (Prova Real Padrão)
                    var sbCmolc = caCmolc + mgCmolc + kCmolc + naCmolc;
                    var alCmolc = 0 + Math.random() * 0.5;
                    var halCmolc = 2 + Math.random() * 3;
                    
                    var tEfetiva = sbCmolc + alCmolc;
                    var tPh7 = sbCmolc + halCmolc;
                    
                    var satBases = (sbCmolc / tPh7) * 100;
                    var satAl = (alCmolc / tEfetiva) * 100;
                    var satNa = (naCmolc / tPh7) * 100;

                    // Lógica Coerente de pH: Água > CaCl2
                    var phC = +(4.0 + Math.random() * 2.0).toFixed(1);
                    var phW = +(phC + 0.5 + Math.random() * 0.3).toFixed(1); // 0.5 a 0.8 acima

                    // Lógica Coerente de P-rem baseado em Argila
                    var pR;
                    if (argila >= 60) pR = (4 + Math.random() * 6).toFixed(1); // Baixo P-rem para mtta argila
                    else if (argila >= 36) pR = (10 + Math.random() * 10).toFixed(1); // Médio
                    else pR = (20 + Math.random() * 20).toFixed(1); // Muito P-rem para pouca argila

                    // Mock de dados extraídos via OCR
                    var mockData = {
                        phWater: phW.toFixed(1),
                        phCaCl2: phC.toFixed(1),
                        phKcl: '',
                        indiceSMP: '',
                        mo: (2.0 + Math.random() * 3).toFixed(1),
                        
                        p: (5 + Math.random() * 20).toFixed(1),
                        pExtrator: 'mehlich1',
                        pRem: pR,
                        
                        k: kMg.toFixed(1),
                        ca: caCmolc.toFixed(1),
                        mg: mgCmolc.toFixed(1),
                        s: (5 + Math.random() * 10).toFixed(1),
                        na: naCmolc.toFixed(2),
                        
                        al: alCmolc.toFixed(1),
                        hAl: halCmolc.toFixed(1),
                        hTrocavel: '',
                        
                        sb: sbCmolc.toFixed(2),
                        ctc: tPh7.toFixed(1),
                        ctcEfetiva: tEfetiva.toFixed(1),
                        v: satBases.toFixed(0),
                        m: satAl.toFixed(0),
                        pst: satNa.toFixed(1),
                        
                        // Micronutrientes
                        b: (0.1 + Math.random() * 0.5).toFixed(2),
                        cu: (0.5 + Math.random() * 1).toFixed(1),
                        fe: (20 + Math.random() * 50).toFixed(1),
                        mn: (5 + Math.random() * 20).toFixed(1),
                        zn: (1 + Math.random() * 5).toFixed(1),
                        microExtrator: 'mehlich1',
                        boroExtrator: 'aguaQuente',
                        
                        // Especiais
                        condutividadeEletrica: '',

                        // Textura
                        areia: areia.toString(),
                        silte: silte.toString(),
                        argila: argila.toString(),
                        classeTextural: classeTextural,
                        
                        // Metadados
                        sampleId: "AMO-" + Math.floor(Math.random() * 1000),
                        culture: Math.random() > 0.5 ? "Soja" : "Milho",
                        depth: Math.random() > 0.5 ? "0-20" : "20-40",
                        lab: "Laboratório Solo Fértil (Exemplo)",
                        labCode: "LSF-" + Math.floor(Math.random() * 10000),
                        date: new Date().toISOString().split('T')[0],
                        reportDate: new Date().toISOString().split('T')[0],
                        pdfFileName: file.name
                    };
                    
                    resolve({
                        success: true,
                        extractedData: mockData
                    });
                }, 2000);
            });
        },

        /** Salva a análise confirmada */
        create: function(fieldId, data) {
            return ApiClient.post('/fields/' + fieldId + '/soil_analyses', data);
        },

        /** Atualiza uma análise existente */
        update: function(id, data) {
            return ApiClient.put('/soil_analyses/' + id, data);
        },

        /** Remove análise */
        delete: function(id) {
            return ApiClient.del('/soil_analyses/' + id);
        }
    };

})();

window.SoilAnalysisService = SoilAnalysisService;
