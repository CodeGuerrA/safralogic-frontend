import { describe, expect, it } from 'vitest'
import { paraPayloadReagendamento } from './reagendamento'

describe('paraPayloadReagendamento', () => {
  it('usa a data local, nao a UTC', () => {
    /*
     * A armadilha que motiva esta função existir: no fuso do Brasil (-03),
     * 23:30 do dia 27 é 02:30 do dia 28 em UTC. Formatar com toISOString()
     * jogaria a operação para o dia seguinte — o usuário solta a pílula num
     * dia e ela reaparece no outro. Por isso a versão vanilla montava a
     * string com getFullYear/getMonth/getDate na mão.
     */
    const local = new Date(2026, 7, 27, 23, 30, 0) // 27/08/2026 23:30 local

    expect(paraPayloadReagendamento(local)).toEqual({
      date: '2026-08-27',
      time: '23:30:00',
    })
  })

  it('preenche mes, dia e hora com zero a esquerda', () => {
    const local = new Date(2026, 0, 5, 7, 4, 0) // 05/01/2026 07:04

    expect(paraPayloadReagendamento(local)).toEqual({
      date: '2026-01-05',
      time: '07:04:00',
    })
  })

  it('manda os segundos, que o backend exige', () => {
    const local = new Date(2026, 11, 31, 0, 0, 0)

    expect(paraPayloadReagendamento(local).time).toBe('00:00:00')
  })
})
