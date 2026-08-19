import type { ReagendamentoPayload } from '@/api/recursos'

const doisDigitos = (n: number) => String(n).padStart(2, '0')

/**
 * Converte a data que o calendário entrega ao soltar a operação no formato que
 * o backend espera.
 *
 * Formatado a partir dos getters LOCAIS, nunca com `toISOString()`: no fuso do
 * Brasil (-03) o fim do dia já é o dia seguinte em UTC, então 23:30 do dia 27
 * viraria dia 28 e a operação reapareceria numa data que o usuário não
 * escolheu. É o mesmo cuidado que a versão vanilla tinha.
 */
export function paraPayloadReagendamento(quando: Date): ReagendamentoPayload {
  const data = [
    quando.getFullYear(),
    doisDigitos(quando.getMonth() + 1),
    doisDigitos(quando.getDate()),
  ].join('-')

  const hora = [
    doisDigitos(quando.getHours()),
    doisDigitos(quando.getMinutes()),
    doisDigitos(quando.getSeconds()),
  ].join(':')

  return { date: data, time: hora }
}
