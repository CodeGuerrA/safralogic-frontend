/**
 * SafraLogic — Utilitários de Formatação
 */
var Formatter = (function() {
    'use strict';

    return {
        /**
         * Formata CPF ou CNPJ
         * @param {string} doc - Documento puro ou com máscaras parciais
         * @returns {string} Documento formatado
         */
        formatDocument: function(doc) {
            if (!doc) return '—';
            var digits = doc.replace(/\D/g, '');
            if (digits.length === 11) {
                return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
            } else if (digits.length === 14) {
                return digits.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
            }
            return doc;
        },

        /**
         * Formata número de telefone (Brasil)
         * Suporta 10 dígitos (XX) XXXX-XXXX e 11 dígitos (XX) 9XXXX-XXXX
         * @param {string} phone - Telefone puro ou com máscaras parciais
         * @returns {string} Telefone formatado
         */
        formatPhone: function(phone) {
            if (!phone) return '—';
            var digits = phone.replace(/\D/g, '');
            
            // Remove prefixo 55 se presente
            if (digits.length > 11 && digits.startsWith('55')) {
                digits = digits.substring(2);
            }

            if (digits.length === 11) {
                // Celular: (XX) 9XXXX-XXXX
                return digits.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
            } else if (digits.length === 10) {
                // Fixo: (XX) XXXX-XXXX
                return digits.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
            } else if (digits.length === 9) {
                // Sem DDD: 9XXXX-XXXX
                return digits.replace(/(\d{5})(\d{4})/, "$1-$2");
            } else if (digits.length === 8) {
                // Sem DDD: XXXX-XXXX
                return digits.replace(/(\d{4})(\d{4})/, "$1-$2");
            }
            
            return phone;
        }
    };
})();

window.Formatter = Formatter;
