import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { LARGURA_DA_TELA_LARGA, useTelaLarga } from './useTelaLarga'

/* O vitest não carrega CSS como texto; a leitura é direta do arquivo. */
const temaDoTailwind = readFileSync(createRequire(import.meta.url).resolve('tailwindcss/theme.css'), 'utf8')
const cssDoApp = readFileSync(path.resolve(import.meta.dirname, '../index.css'), 'utf8')

const matchMediaOriginal = globalThis.matchMedia

/** Um matchMedia que deixa o teste ligar e desligar a consulta e disparar o "change". */
function simularTela(larga: boolean) {
  let atual = larga
  const ouvintes = new Set<() => void>()
  const consultas: string[] = []
  globalThis.matchMedia = ((consulta: string) => {
    consultas.push(consulta)
    return {
      get matches() {
        return atual
      },
      media: consulta,
      addEventListener: (_: string, ouvinte: () => void) => ouvintes.add(ouvinte),
      removeEventListener: (_: string, ouvinte: () => void) => ouvintes.delete(ouvinte),
    }
  }) as unknown as typeof globalThis.matchMedia
  return {
    consultas,
    ouvintes,
    mudarPara(valor: boolean) {
      atual = valor
      ouvintes.forEach((avisar) => avisar())
    },
  }
}

afterEach(() => {
  globalThis.matchMedia = matchMediaOriginal
  vi.restoreAllMocks()
})

describe('useTelaLarga', () => {
  it('telaEstreita_devolveFalso', () => {
    simularTela(false)
    const { result } = renderHook(() => useTelaLarga())
    expect(result.current).toBe(false)
  })

  it('telaLarga_devolveVerdadeiroNaPrimeiraRenderizacao', () => {
    simularTela(true)
    const { result } = renderHook(() => useTelaLarga())
    expect(result.current).toBe(true)
  })

  it('passarDoCorte_atualizaOValorSemRecarregar', () => {
    const tela = simularTela(false)
    const { result } = renderHook(() => useTelaLarga())
    expect(result.current).toBe(false)

    act(() => tela.mudarPara(true))
    expect(result.current).toBe(true)

    act(() => tela.mudarPara(false))
    expect(result.current).toBe(false)
  })

  it('aoDesmontar_removeOOuvinteDaConsulta', () => {
    const tela = simularTela(true)
    const { unmount } = renderHook(() => useTelaLarga())
    expect(tela.ouvintes.size).toBe(1)

    unmount()
    expect(tela.ouvintes.size).toBe(0)
  })

  it('perguntaPelaLarguraMinimaDeXl', () => {
    const tela = simularTela(true)
    renderHook(() => useTelaLarga())
    expect(tela.consultas).toContain('(min-width: 1280px)')
  })
})

/*
 * As classes `xl:` do Instrumento (Tailwind) e a consulta deste hook precisam cortar na
 * mesma largura, senão a barra fixa e o botão de salvar aparecem juntos (ou nenhum). O
 * Tailwind guarda o corte em rem; aqui se trava a igualdade com a constante em px.
 */
describe('corte de tela larga', () => {
  it('igualaOBreakpointXlDoTailwind', () => {
    const rem = /--breakpoint-xl:\s*([\d.]+)rem/.exec(temaDoTailwind)?.[1]
    expect(rem).toBeDefined()
    expect(Number(rem) * 16).toBe(LARGURA_DA_TELA_LARGA)
  })

  it('oAppNaoRedefineOBreakpointXl', () => {
    expect(cssDoApp).not.toMatch(/--breakpoint-xl\s*:/)
  })
})
