import { describe, expect, it } from 'vitest'
import { somarDias } from '@/lib/datas'
import { aplicarFiltros, contarOpcoes, filtrosUteis, nomeNaUrl } from './filtrosDaLista'
import { dentroDoPeriodo, filtroDeAno, filtroDePeriodo } from './filtrosDeData'

const HOJE = '2026-11-16'

describe('períodos', () => {
  it('somarDias atravessa mês e ano', () => {
    expect(somarDias('2026-11-16', 30)).toBe('2026-12-16')
    expect(somarDias('2026-01-05', -10)).toBe('2025-12-26')
  })

  it('cada período inclui as pontas e deixa o resto de fora', () => {
    expect(dentroDoPeriodo('2026-11-01', 'mes', HOJE)).toBe(true)
    expect(dentroDoPeriodo('2026-10-31', 'mes', HOJE)).toBe(false)
    expect(dentroDoPeriodo('2026-12-16', 'proximos-30', HOJE)).toBe(true)
    expect(dentroDoPeriodo('2026-12-17', 'proximos-30', HOJE)).toBe(false)
    expect(dentroDoPeriodo('2026-11-15', 'proximos-30', HOJE)).toBe(false)
    expect(dentroDoPeriodo('2026-10-17', 'ultimos-30', HOJE)).toBe(true)
    expect(dentroDoPeriodo('2026-10-16', 'ultimos-30', HOJE)).toBe(false)
    expect(dentroDoPeriodo('2026-01-01', 'ano', HOJE)).toBe(true)
    expect(dentroDoPeriodo('2025-12-31', 'ano', HOJE)).toBe(false)
    expect(dentroDoPeriodo('2026-11-16', 'inventado', HOJE)).toBe(false)
  })

  it('só aparecem as opções que algum item tem, e a contagem vê a sobreposição', () => {
    const datas = ['2026-11-20', '2026-11-05']
    const filtro = filtroDePeriodo({
      dados: datas,
      dataDe: (d) => d,
      periodos: ['mes', 'proximos-30', 'ultimos-30', 'ano'],
      hoje: HOJE,
    })
    expect(filtro.opcoes.map((o) => o.valor)).toEqual([
      'mes',
      'proximos-30',
      'ultimos-30',
      'ano',
    ])
    const poucas = filtroDePeriodo({
      dados: ['2026-11-05'],
      dataDe: (d) => d,
      periodos: ['mes', 'proximos-30', 'ultimos-30'],
      hoje: HOJE,
    })
    expect(poucas.opcoes.map((o) => o.valor)).toEqual(['mes', 'ultimos-30'])

    const contagem = contarOpcoes(datas, [filtro], {}, filtro)
    expect(contagem.get('mes')).toBe(2)
    expect(contagem.get('proximos-30')).toBe(1)
    expect(aplicarFiltros(datas, [filtro], { periodo: 'ultimos-30' })).toEqual(['2026-11-05'])
  })

  it('filtro com menos de duas opções some; ano vai do mais novo ao mais antigo', () => {
    const ano = filtroDeAno({ dados: ['2025-01-01', '2026-02-02', '2026-03-03'], dataDe: (d) => d })
    expect(ano.opcoes.map((o) => o.valor)).toEqual(['2026', '2025'])
    const unico = filtroDeAno({ dados: ['2026-02-02'], dataDe: (d) => d })
    expect(filtrosUteis([ano, unico])).toEqual([ano])
  })

  it('nome na URL: com chave ganha prefixo, sem chave fica como está', () => {
    expect(nomeNaUrl('op', 'tipo')).toBe('op-tipo')
    expect(nomeNaUrl(undefined, 'tipo')).toBe('tipo')
  })
})
