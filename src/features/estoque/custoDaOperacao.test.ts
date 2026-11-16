import { describe, expect, it } from 'vitest'
import { formatarMoeda } from '@/lib/formatadores'
import { linhasDoCusto, somaDosCustos } from './custoDaOperacao'

const rotulos = (linhas: ReturnType<typeof linhasDoCusto>) => linhas.map((l) => l.rotulo)

describe('somaDosCustos', () => {
  it('soma em centavos, sem a sobra de ponto flutuante', () => {
    expect(somaDosCustos([0.1, 0.2])).toBe(0.3)
    expect(somaDosCustos([])).toBe(0)
  })
})

describe('linhasDoCusto', () => {
  it('sem insumo, mostra só o custo informado (ou que não há)', () => {
    expect(linhasDoCusto({ informado: 10, insumos: [] })).toEqual([
      { rotulo: 'Custo informado', valor: formatarMoeda(10), vazio: 'Sem custo informado' },
    ])
    const vazio = linhasDoCusto({ informado: undefined, insumos: [] })
    expect(rotulos(vazio)).toEqual(['Custo informado'])
    expect(vazio[0]!.valor).toBeUndefined()
  })

  it('com insumo, separa o informado, o do estoque e o total, um por linha', () => {
    const linhas = linhasDoCusto({ informado: 10, insumos: [160] })
    expect(rotulos(linhas)).toEqual([
      'Custo informado',
      'Insumos do estoque',
      'Custo total da operação',
    ])
    expect(linhas.map((l) => l.valor)).toEqual([formatarMoeda(10), formatarMoeda(160), formatarMoeda(170)])
  })

  it('sem custo informado, o total é só o dos insumos e o informado diz que não há', () => {
    const linhas = linhasDoCusto({ informado: undefined, insumos: [120, 40] })
    expect(linhas[0]!.valor).toBeUndefined()
    expect(linhas[0]!.vazio).toBe('Sem custo informado')
    expect(linhas[1]!.valor).toBe(formatarMoeda(160))
    expect(linhas[2]!.valor).toBe(formatarMoeda(160))
  })

  it('no agendamento o valor é previsto, e o rótulo diz isso', () => {
    const linhas = linhasDoCusto({ informado: undefined, insumos: [160], previsto: true })
    expect(rotulos(linhas)).toEqual([
      'Custo informado',
      'Insumos do estoque (previsto)',
      'Custo total previsto',
    ])
  })
})
