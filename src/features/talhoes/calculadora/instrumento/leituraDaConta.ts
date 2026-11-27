import type { PassoCalculo } from '@/api/tipos'
import { ROTULO_CAMPO } from './entradas'

/**
 * Como a conta passo a passo é explicada sem pedir que o agrônomo decore as letras. Tudo sai
 * do que já existe: os nomes dos passos que o backend manda ("Soma de bases
 * (SB)") e os nomes dos campos informados ("saturação desejada (V2)"). Nenhuma
 * regra agronômica mora aqui — só a leitura do texto.
 */

export interface PartesDaConta {
  /** Os números colocados na fórmula, sem o resultado. */
  readonly conta: string
  /** O resultado que vale (o arredondado, quando houve arredondamento). */
  readonly resultado: string | null
  /** O valor antes do arredondamento pela NBR 5891, quando houve. */
  readonly exato: string | null
}

/** O backend escreve " = " antes do resultado e "exato → arredondado" quando arredonda. */
export function partesDaConta(substituicao: string): PartesDaConta {
  const posicao = substituicao.lastIndexOf(' = ')
  if (posicao < 0) return { conta: substituicao, resultado: null, exato: null }
  const conta = substituicao.slice(0, posicao)
  const depois = substituicao.slice(posicao + 3)
  const seta = depois.indexOf(' → ')
  return seta < 0
    ? { conta, resultado: depois, exato: null }
    : { conta, resultado: depois.slice(seta + 3), exato: depois.slice(0, seta) }
}

/** "Soma de bases (SB)" → SB e "Soma de bases"; "PRNT do calcário" → PRNT. */
function letraDoNome(nome: string): { simbolo: string; significado: string } | null {
  const entreParenteses = /^(.*\S)\s*\(([^()]+)\)\s*$/.exec(nome)
  const significado = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)
  if (entreParenteses) {
    return { simbolo: entreParenteses[2]!, significado: significado(entreParenteses[1]!) }
  }
  const sigla = /^([A-Z]{2,})\b/.exec(nome)
  return sigla ? { simbolo: sigla[1]!, significado: significado(nome) } : null
}

/** Letras dos dados informados (laudo, calcário, aplicação), pelos nomes dos campos. */
const LETRAS_INFORMADAS: ReadonlyMap<string, string> = new Map(
  Object.values(ROTULO_CAMPO)
    .map(letraDoNome)
    .filter((letra): letra is { simbolo: string; significado: string } => letra !== null)
    .map((letra) => [letra.simbolo, letra.significado]),
)

/** H+Al é uma letra só; o resto são sequências de letras e dígitos (V1, m%, PRNT). */
const LETRA = /H\+Al|[A-Za-z][A-Za-z0-9%]*/g

function letrasDe(texto: string): string[] {
  return [...new Set(texto.match(LETRA) ?? [])]
}

export interface OrigemDaLetra {
  readonly simbolo: string
  /** Número do passo (a partir de 1) que calculou a letra; null quando foi informada. */
  readonly passo: number | null
}

/**
 * De onde vem cada letra do lado direito da fórmula: de um passo anterior da conta
 * ou dos dados informados. Palavras que não são letras de conta ("dose aplicada")
 * ficam de fora.
 */
export function origensDoPasso(
  passo: PassoCalculo,
  anteriores: readonly PassoCalculo[],
): OrigemDaLetra[] {
  const igual = passo.formula.indexOf('=')
  const ladoDireito = igual < 0 ? passo.formula : passo.formula.slice(igual + 1)
  const calculadas = new Map<string, number>()
  anteriores.forEach((anterior, indice) => {
    const letra = letraDoNome(anterior.label)
    if (letra) calculadas.set(letra.simbolo, indice + 1)
  })
  return letrasDe(ladoDireito)
    .filter((simbolo) => calculadas.has(simbolo) || LETRAS_INFORMADAS.has(simbolo))
    .map((simbolo) => ({ simbolo, passo: calculadas.get(simbolo) ?? null }))
}

export interface LetraDaLegenda {
  readonly simbolo: string
  readonly significado: string
}

/** As letras que aparecem nas fórmulas desta conta, com o nome por extenso. */
export function legendaDasLetras(passos: readonly PassoCalculo[]): LetraDaLegenda[] {
  const calculadas = new Map<string, string>()
  for (const passo of passos) {
    const letra = letraDoNome(passo.label)
    if (letra) calculadas.set(letra.simbolo, letra.significado)
  }
  const usadas = [...new Set(passos.flatMap((passo) => letrasDe(passo.formula)))]
  return usadas.flatMap((simbolo) => {
    const significado = calculadas.get(simbolo) ?? LETRAS_INFORMADAS.get(simbolo)
    return significado ? [{ simbolo, significado }] : []
  })
}
