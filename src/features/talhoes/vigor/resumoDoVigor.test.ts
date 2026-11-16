import { describe, expect, it } from 'vitest'
import type { ImagemVigor, PeriodoVigor } from '@/api/tipos'
import { diasDesdeOInicio, frase, imagensSemNuvem } from './resumoDoVigor'

function img(date: string, ndvi: number, quality: ImagemVigor['quality'] = 'CLEAR'): ImagemVigor {
  return { date, ndvi, evi: ndvi - 0.05, quality, pixels: 25 }
}

function periodo(inicio: string, observations: ImagemVigor[]): PeriodoVigor {
  return {
    label: 'Soja',
    start: inicio,
    end: '2026-12-31',
    partial: false,
    scenesTotal: observations.length,
    scenesFailed: 0,
    scenesRead: observations.length,
    observations,
  }
}

describe('resumoDoVigor', () => {
  it('só as imagens sem nuvem entram na leitura', () => {
    const p = periodo('2026-10-01', [
      img('2026-10-10', 0.4),
      img('2026-10-15', 0.1, 'CLOUDY'),
      img('2026-10-20', 0.5, 'UNRELIABLE'),
    ])
    expect(imagensSemNuvem(p)).toHaveLength(1)
  })

  it('conta os dias desde o início da safra', () => {
    expect(diasDesdeOInicio('2026-10-01', '2026-10-31')).toBe(30)
  })

  it('diz a queda nas últimas 2 imagens contra as 2 anteriores', () => {
    const p = periodo('2026-10-01', [
      img('2026-11-01', 0.9),
      img('2026-11-06', 0.9),
      img('2026-11-11', 0.74),
      img('2026-11-16', 0.74),
    ])
    expect(frase(p, null, 'ndvi').titulo).toBe(
      'Queda de 18% nas últimas 2 imagens, de 0,90 para 0,74',
    )
  })

  it('diz alta e estabilidade', () => {
    const alta = periodo('2026-10-01', [img('2026-10-05', 0.4), img('2026-10-10', 0.6)])
    expect(frase(alta, null, 'ndvi').titulo).toBe('Alta de 50% na última imagem, de 0,40 para 0,60')

    const estavel = periodo('2026-10-01', [img('2026-10-05', 0.8), img('2026-10-10', 0.81)])
    expect(frase(estavel, null, 'ndvi').titulo).toBe('Vigor estável na última imagem, em 0,81')
  })

  it('com menos de 2 imagens sem nuvem, não afirma tendência', () => {
    const p = periodo('2026-10-01', [img('2026-10-05', 0.8), img('2026-10-10', 0.2, 'CLOUDY')])
    expect(frase(p, null, 'ndvi').titulo).toBe(
      'Poucas imagens sem nuvem para dizer se o vigor subiu ou caiu',
    )
  })

  it('compara com a safra anterior no mesmo dia da safra', () => {
    const atual = periodo('2026-10-01', [img('2026-11-01', 0.7), img('2026-11-11', 0.8)])
    const anterior = periodo('2025-10-05', [img('2025-11-02', 0.6), img('2025-11-15', 0.9)])
    // Última imagem clara da atual: dia 41. Na anterior, a mais próxima (dia 41 = 15/11): 0,90 .
    expect(frase(atual, anterior, 'ndvi').comparacao).toBe(
      'No período anterior, nesta mesma época, estava em 0,90 (11% abaixo)',
    )
  })

  it('sem imagem da anterior perto da época, não compara', () => {
    const atual = periodo('2026-10-01', [img('2026-11-01', 0.7), img('2026-11-11', 0.8)])
    const anterior = periodo('2025-10-05', [img('2025-12-30', 0.6)])
    expect(frase(atual, anterior, 'ndvi').comparacao).toBeNull()
  })

  it('usa o índice escolhido', () => {
    const p = periodo('2026-10-01', [img('2026-10-05', 0.8), img('2026-10-10', 0.81)])
    expect(frase(p, null, 'evi').titulo).toBe('Vigor estável na última imagem, em 0,76')
  })
})
