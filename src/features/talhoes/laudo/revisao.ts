import type {
  CamadaAnalise,
  CampoRevisavel,
  UnidadeDoLaudo,
  UnidadeMateriaOrganica,
  ValorForaDaFaixa,
} from '@/api/tipos'
import { lerDecimal } from '@/lib/formatadores'
import { CAMPO, CAMPOS_EM_ORDEM, type DescricaoCampo } from './leituraDoLaudo'

/** Um número com a unidade em que aparece na tela (null: pH, SMP, MO e P, sem conversão). */
export interface ValorNaUnidade {
  readonly valor: number | null
  readonly unidade: UnidadeDoLaudo | null
}

export interface CampoNaTela {
  readonly campo: CampoRevisavel
  readonly descricao: DescricaoCampo
  /** O valor atual, como o laudo imprime quando há leitura; senão, na canônica. */
  readonly atual: ValorNaUnidade
  /** Veio da leitura do laudo (número exato como impresso)? */
  readonly comoImpresso: boolean
  /** O valor gravado na canônica, quando a unidade na tela é outra ("= 0,1995 cmolc/dm³"). */
  readonly equivalente: number | null
  /** O que tinha sido lido, quando o campo foi corrigido. */
  readonly lido: ValorNaUnidade | null
  readonly foraDaFaixa?: ValorForaDaFaixa
}

/**
 * Monta o que a tela mostra de cada campo, só com o que o backend devolveu —
 * nenhum número é convertido aqui. Com leitura, o valor é o impresso; camada
 * lida antes das leituras mostra o canônico.
 */
export function camposDaCamada(camada: CamadaAnalise): CampoNaTela[] {
  return CAMPOS_EM_ORDEM.map((campo) => {
    const descricao = descricaoNaCamada(campo, camada)
    const gravado = camada[descricao.chave] ?? null
    const leitura = camada.readings?.find((l) => l.field === campo)
    const corrigido = camada.editedFields?.find((e) => e.field === campo)

    const atual: ValorNaUnidade = leitura
      ? { valor: leitura.value, unidade: leitura.unit }
      : { valor: gravado, unidade: descricao.canonica }

    let lido: ValorNaUnidade | null = null
    if (corrigido) {
      lido =
        corrigido.originalReadingValue != null && corrigido.originalReadingUnit
          ? {
              valor: corrigido.originalReadingValue,
              unidade: corrigido.originalReadingUnit,
            }
          : { valor: corrigido.originalValue ?? null, unidade: descricao.canonica }
    }

    return {
      campo,
      descricao,
      atual,
      comoImpresso: !!leitura,
      equivalente: leitura && leitura.unit !== descricao.canonica ? gravado : null,
      lido,
      foraDaFaixa: camada.outOfRangeValues?.find(
        (v) => descricao.faixa && v.attribute === descricao.faixa,
      ),
    }
  })
}

const UNIDADE_MO: Record<UnidadeMateriaOrganica, string> = {
  G_DM3: 'g/dm³',
  PERCENT: '%',
  G_KG: 'g/kg',
  DAG_KG: 'dag/kg',
}

/**
 * MO e P com a unidade que a leitura registrou (EXT-07): a MO na do laudo, o P em mg/dm³.
 * Camada lida antes disso fica sem unidade — melhor que afirmar uma que o laudo não disse.
 */
function descricaoNaCamada(campo: CampoRevisavel, camada: CamadaAnalise): DescricaoCampo {
  const descricao = CAMPO[campo]
  if (campo === 'ORGANIC_MATTER' && camada.organicMatterUnit) {
    return { ...descricao, rotuloCanonica: UNIDADE_MO[camada.organicMatterUnit] }
  }
  if (campo === 'PHOSPHORUS' && camada.phosphorusMethod) {
    return { ...descricao, rotuloCanonica: 'mg/dm³' }
  }
  return descricao
}

/** O que o agrônomo digitou num campo: o texto e a unidade escolhida. */
export interface Rascunho {
  readonly texto: string
  readonly unidade: UnidadeDoLaudo | null
}

export type Rascunhos = Partial<Record<CampoRevisavel, Rascunho>>

/** Número para o campo de texto: vírgula decimal e sem separador de milhar (que o campo recusaria). */
export function paraTexto(valor: number | null): string {
  return valor === null ? '' : String(valor).replace('.', ',')
}

/** O campo antes de qualquer edição: o valor atual, na unidade em que aparece. */
export function rascunhoInicial(campo: CampoNaTela): Rascunho {
  return { texto: paraTexto(campo.atual.valor), unidade: campo.atual.unidade }
}

export type ResultadoRevisao =
  | {
      readonly tipo: 'pronto'
      readonly valores: Partial<Record<CampoRevisavel, string | null>>
      readonly unidades: Partial<Record<CampoRevisavel, UnidadeDoLaudo>>
    }
  | { readonly tipo: 'invalido'; readonly erros: Partial<Record<CampoRevisavel, string>> }

/**
 * Transforma os rascunhos no corpo do PATCH. Só vai o campo que mudou (número
 * ou unidade); em branco apaga o teor ("o laudo não traz"). O número segue como
 * texto com ponto, com a escala digitada, e a unidade junto quando o campo tem
 * uma — a conversão para a canônica é do backend.
 */
export function montarRevisao(
  campos: readonly CampoNaTela[],
  rascunhos: Partial<Record<CampoRevisavel, Rascunho>>,
): ResultadoRevisao {
  const valores: Partial<Record<CampoRevisavel, string | null>> = {}
  const unidades: Partial<Record<CampoRevisavel, UnidadeDoLaudo>> = {}
  const erros: Partial<Record<CampoRevisavel, string>> = {}

  for (const campo of campos) {
    const rascunho = rascunhos[campo.campo]
    if (!rascunho || !mudou(campo, rascunho)) continue

    const leitura = lerDecimal(rascunho.texto)
    if (leitura.tipo === 'invalido') {
      erros[campo.campo] = 'Use só números, com vírgula para os decimais.'
      continue
    }
    if (leitura.tipo === 'numero' && leitura.valor < 0) {
      erros[campo.campo] = 'O teor não pode ser negativo.'
      continue
    }
    valores[campo.campo] =
      leitura.tipo === 'vazio' ? null : rascunho.texto.trim().replace(',', '.')
    if (leitura.tipo === 'numero' && rascunho.unidade) {
      unidades[campo.campo] = rascunho.unidade
    }
  }

  return Object.keys(erros).length > 0
    ? { tipo: 'invalido', erros }
    : { tipo: 'pronto', valores, unidades }
}

/** Mudou o número (pelo valor, não pela escala: "5,20" é 5,2) ou a unidade. */
export function mudou(campo: CampoNaTela, rascunho: Rascunho): boolean {
  const leitura = lerDecimal(rascunho.texto)
  if (leitura.tipo === 'invalido') return true
  const digitado = leitura.tipo === 'vazio' ? null : leitura.valor
  if (digitado !== campo.atual.valor) return true
  return digitado !== null && rascunho.unidade !== campo.atual.unidade
}

export type SituacaoDaCamada = 'atencao' | 'confere' | 'sem-conferencia'

/** O resumo da camada vem da conferência do backend: o front não refaz conta. */
export function situacaoDaCamada(camada: CamadaAnalise): SituacaoDaCamada {
  switch (camada.consistencyStatus) {
    case 'DIVERGENT':
    case 'OUT_OF_RANGE':
      return 'atencao'
    case 'OK':
      return 'confere'
    default:
      return 'sem-conferencia'
  }
}
