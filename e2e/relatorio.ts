import { execSync } from 'node:child_process'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter'
import type { Inspecao } from './inspecao'
import { CELULAR, COMPUTADOR, LARGURAS, TELAS } from './telas'

/** Larguras cujo print entra sempre no relatório: são o "antes/depois" de cada tela no UI-04. */
const PRINTS_SEMPRE = new Set([CELULAR, COMPUTADOR])

interface Celula {
  status: TestResult['status']
  inspecao?: Inspecao
  erro?: string
  print?: string
  axe?: { regra: string; impacto: string; ajuda: string; ocorrencias: number }[]
}

function anexo(result: TestResult, nome: string) {
  const a = result.attachments.find((x) => x.name === nome)
  return a?.body ? JSON.parse(a.body.toString()) : undefined
}

/**
 * Gera o relatório do UI-02 em markdown quando RELATORIO_DIR está definido
 * (ex.: docs/qa/responsividade/antes). Sem a variável, não escreve nada.
 */
export default class Relatorio implements Reporter {
  private readonly resp = new Map<string, Celula>()
  private readonly aa = new Map<string, Celula>()

  onTestEnd(test: TestCase, result: TestResult) {
    const largura = Number(test.parent.project()?.name.replace('w', ''))
    const ehAxe = test.title.startsWith('AA ')
    const tela = ehAxe ? test.title.slice(3) : test.title
    const chave = `${tela}@${largura}`
    if (ehAxe) {
      if (result.status !== 'skipped') {
        this.aa.set(chave, { status: result.status, axe: anexo(result, 'axe') })
      }
      return
    }
    this.resp.set(chave, {
      status: result.status,
      inspecao: anexo(result, 'inspecao'),
      erro: result.errors[0]?.message?.split('\n')[0],
      print: result.attachments.find((x) => x.name === 'print')?.path,
    })
  }

  onEnd() {
    const dir = process.env.RELATORIO_DIR
    if (!dir) return
    mkdirSync(join(dir, 'prints'), { recursive: true })

    const commit = execSync('git rev-parse --short HEAD').toString().trim()
    const larguras = LARGURAS.map((l) => l.largura)
    const linhas: string[] = [
      `# Relatório de responsividade e acessibilidade (UI-02)`,
      '',
      `Gerado em ${new Date().toISOString().slice(0, 10)} sobre o commit \`${commit}\`, modo demo, Chromium.`,
      'Checagens: rolagem horizontal da página, elemento interativo fora da tela ou cortado, elementos interativos sobrepostos, e elemento fixo (botão do assistente) cobrindo controle mesmo no fim da rolagem.',
      'Legenda: ✓ sem falha · ✗ N falhas · ⏸ falha conhecida (test.fixme) · ⚠ a tela não abriu',
      '',
      `| Tela | ${larguras.join(' | ')} |`,
      `|---|${larguras.map(() => '---').join('|')}|`,
    ]

    const simbolo = (c?: Celula) => {
      if (!c) return '—'
      if (c.status === 'skipped') return '⏸'
      if (!c.inspecao) return '⚠'
      const n = c.inspecao.problemas.length
      return n === 0 ? '✓' : `✗ ${n}`
    }
    for (const t of TELAS) {
      linhas.push(
        `| ${t.nome} | ${larguras.map((l) => simbolo(this.resp.get(`${t.nome}@${l}`))).join(' | ')} |`,
      )
    }

    linhas.push('', '## Detalhes por tela', '')
    for (const t of TELAS) {
      linhas.push(`### ${t.nome} (\`${t.rota}\`)`, '')
      for (const l of larguras) {
        const c = this.resp.get(`${t.nome}@${l}`)
        if (!c) continue
        const temFalha = (c.inspecao?.problemas.length ?? 0) > 0 || !c.inspecao
        let link = ''
        if (c.print && (temFalha || PRINTS_SEMPRE.has(l))) {
          const destino = `prints/${t.nome}-${l}.jpg`
          copyFileSync(c.print, join(dir, destino))
          link = ` [print](${destino})`
        }
        if (!c.inspecao) {
          linhas.push(`- **${l}px**: a tela não abriu: ${c.erro ?? c.status}${link}`)
          continue
        }
        const { problemas, rolagensInternas } = c.inspecao
        if (problemas.length === 0 && rolagensInternas.length === 0) {
          if (link) linhas.push(`- **${l}px**: sem falha.${link}`)
          continue
        }
        linhas.push(`- **${l}px**:${link}`)
        for (const p of problemas) linhas.push(`  - ✗ ${p.tipo}: ${p.detalhe}`)
        for (const r of rolagensInternas) linhas.push(`  - aviso, rolagem interna: ${r}`)
      }
      linhas.push('')
    }

    if (this.aa.size > 0) {
      linhas.push(
        '## Acessibilidade AA (axe, só impacto serious/critical)',
        '',
        `| Tela | ${CELULAR} | ${COMPUTADOR} |`,
        '|---|---|---|',
      )
      const contagem = (c?: Celula) => {
        if (!c) return '—'
        if (!c.axe) return '⚠'
        return c.axe.length === 0 ? '✓' : `✗ ${c.axe.length}`
      }
      for (const t of TELAS) {
        linhas.push(
          `| ${t.nome} | ${contagem(this.aa.get(`${t.nome}@${CELULAR}`))} | ${contagem(this.aa.get(`${t.nome}@${COMPUTADOR}`))} |`,
        )
      }
      linhas.push('')
      for (const t of TELAS) {
        const violacoes = [CELULAR, COMPUTADOR].flatMap((l) =>
          (this.aa.get(`${t.nome}@${l}`)?.axe ?? []).map((v) => ({ ...v, l })),
        )
        if (violacoes.length === 0) continue
        linhas.push(`### AA: ${t.nome}`, '')
        for (const v of violacoes) {
          linhas.push(
            `- ${v.l}px · \`${v.regra}\` (${v.impacto}, ${v.ocorrencias}×): ${v.ajuda}`,
          )
        }
        linhas.push('')
      }
    }

    writeFileSync(join(dir, 'README.md'), linhas.join('\n'))
  }
}
