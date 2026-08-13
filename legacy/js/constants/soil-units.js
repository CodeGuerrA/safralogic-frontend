/**
 * SafraLogic — SoilUnits
 * Constantes universais para cálculos e conversões agronômicas (Padrão Brasil - Embrapa/IAC).
 */
const SoilUnits = (function() {
    'use strict';

    /* 
     * Tabela de Fatores de Conversão (Validação Científica)
     *--------------------------------------------------------------------------
     * Elemento | Massa Atômica | Valência | Fator Exato | Fator Prático (adotado)
     *--------------------------------------------------------------------------
     * K+       | 39.098        | 1        | 390.98      | 391
     * Ca2+     | 40.078        | 2        | 200.39      | 200
     * Mg2+     | 24.305        | 2        | 121.525     | 120 (absorvido na tolerância de 5%)
     * Na+      | 22.990        | 1        | 229.90      | 230
     * Al3+     | 26.982        | 3        | 89.94       | 90
     */

    return {
        // CONVERSÕES DE mg/dm³ PARA cmolc/dm³ (Bases Trocáveis)
        K_MG_TO_CMOLC: 1 / 391,
        CA_MG_TO_CMOLC: 1 / 200, // Raramente usado, ca costuma vir em cmolc
        MG_MG_TO_CMOLC: 1 / 120, // Raramente usado
        NA_MG_TO_CMOLC: 1 / 230, // Se na vier em mg/dm³
        AL_MG_TO_CMOLC: 1 / 90,  // Raramente usado

        // CONVERSÕES DE cmolc/dm³ PARA mg/dm³
        K_CMOLC_TO_MG: 391,
        CA_CMOLC_TO_MG: 200,
        MG_CMOLC_TO_MG: 120,
        NA_CMOLC_TO_MG: 230,
        AL_CMOLC_TO_MG: 90,

        // CONVERSÕES GERAIS
        CMOLC_TO_MMOLC: 10,
        MMOLC_TO_CMOLC: 1 / 10,

        // MATÉRIA ORGÂNICA E CARBONO
        MO_TO_CARBON: 1 / 1.724, 
        CARBON_TO_MO: 1.724,

        // EQUIVALÊNCIAS DE UNIDADES GERAIS (DOCUMENTAÇÃO)
        // 1 dag/kg = 1 % = 10 g/dm³
        // 1 g/kg = 0.1 % = 1 g/dm³
        // 1 mg/dm³ = 1 ppm = 1 mg/L

        /** Parse seguro evitando NaN */
        parseNum: function(value, defaultVal = 0) {
            var n = parseFloat(value);
            return isNaN(n) ? defaultVal : n;
        },

        /** Formata para N casas decimais evitando NaN */
        formatNum: function(value, decimals) {
            var n = parseFloat(value);
            return isNaN(n) ? (0).toFixed(decimals) : n.toFixed(decimals);
        },

        /** Calcula a tolerância relativa (default: 5%), tratando divisões por zero */
        isWithinTolerance: function(calculated, informed, tolerance = 0.05) {
            var c = this.parseNum(calculated);
            var i = this.parseNum(informed);
            
            // Se ambos são zero ou muito próximos de zero absoluto
            if (Math.abs(c) < 0.001 && Math.abs(i) < 0.001) return true;
            // Se o informado é zero e há valor calculado real
            if (Math.abs(i) < 0.001) return false;
            
            return (Math.abs(c - i) / i) <= tolerance;
        },

        /** Classifica a textura do solo com base no teor de argila (Manual Brasileiro) */
        getClassificacaoTextural: function(argilaPercent) {
            var argila = parseFloat(argilaPercent) || 0;
            if (argila >= 60) return "Muito Argiloso";
            if (argila >= 36) return "Argiloso";
            if (argila >= 26) return "Média/Barro";
            if (argila >= 16) return "Arenosa/Média";
            return "Arenoso";
        },

        /** Classifica o grau de Sodicidade (Embrapa Semiárido) baseado na PST (Porcentagem de Saturação por Sódio) */
        getClassificacaoPST: function(pst) {
            var val = parseFloat(pst) || 0;
            if (val > 15) return { status: "Sódico", alert: "danger" };
            if (val >= 6) return { status: "Solódico", alert: "warning" };
            return { status: "Normal", alert: "success" };
        },

        /** Classifica Condutividade Elétrica do Extrato de Saturação (dS/m) */
        getClassificacaoCE: function(ce) {
            var val = parseFloat(ce) || 0;
            if (val >= 4) return { status: "Salino", alert: "danger" };
            return { status: "Não Salino", alert: "success" };
        }
    };

})();

window.SoilUnits = SoilUnits;
