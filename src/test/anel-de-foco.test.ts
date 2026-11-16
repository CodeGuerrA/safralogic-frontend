/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// O Vitest roda com `css: false`, que esvazia o `?raw` do CSS: lê o arquivo direto.
const indexCss = readFileSync('src/index.css', 'utf8')

/**
 * Trava o padrão do anel de foco (nota principios/frontend-accessibility.md, item 3).
 * O anel é `outline` desenhado por UMA regra global em index.css. `ring` do Tailwind é
 * box-shadow e o modo de cores forçadas (Alto Contraste do Windows) o descarta.
 */
const arquivos = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

const ANEL_NO_FOCO = /(?:^|[\s"'`:])(?:has-)?focus(?:-visible|-within)?:(?:ring|ring-[^\s"'`]+)/
const SEM_CONTORNO = /(?:focus(?:-visible)?:)?outline-none/

function linhasComProblema(regra: RegExp, aceitaMotivo: boolean) {
  const achados: string[] = []
  for (const [caminho, texto] of Object.entries(arquivos)) {
    texto.split('\n').forEach((linha, indice) => {
      if (!regra.test(linha)) return
      if (aceitaMotivo && linha.includes('design-ok:')) return
      achados.push(`${caminho}:${indice + 1}`)
    })
  }
  return achados
}

describe('anel de foco', () => {
  it('varre os arquivos de tela (a busca não pode estar vazia)', () => {
    expect(Object.keys(arquivos).length).toBeGreaterThan(50)
  })

  it('nenhum componente escreve anel de foco com ring (box-shadow some nas cores forçadas)', () => {
    expect(linhasComProblema(ANEL_NO_FOCO, false)).toEqual([])
  })

  it('nenhum outline-none sem motivo escrito (design-ok)', () => {
    expect(linhasComProblema(SEM_CONTORNO, true)).toEqual([])
  })

  it('o token --ring existe e a regra global usa outline', () => {
    expect(indexCss).toMatch(/--ring:\s*#[0-9a-fA-F]{6}/)
    // Carlos, 16/11/2026: anel de 3 px.
    expect(indexCss).toMatch(/--ring-width:\s*3px/)
    expect(indexCss).toMatch(/:focus-visible\s*\{[^}]*outline-width:\s*var\(--ring-width\)[^}]*\}/)
    expect(indexCss).toMatch(/:focus-visible\s*\{[^}]*outline-ring[^}]*\}/)
    expect(indexCss).toMatch(/\.moldura :focus-visible\s*\{[^}]*outline-white[^}]*\}/)
  })
})
