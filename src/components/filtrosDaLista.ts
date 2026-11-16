/*
 * Regras puras dos filtros de lista (sem React): o que cada campo aceita, como
 * aplicar e contar. A tela (BarraDeFiltros) só mostra; o estado mora na URL.
 */

export interface OpcaoDeFiltro {
  readonly valor: string
  readonly rotulo: string
}

export interface FiltroDaLista<T> {
  /** Nome do parâmetro na URL (?fazenda=10). */
  readonly id: string
  /** O que a pessoa lê no botão: "Fazenda". */
  readonly rotulo: string
  /** Texto da opção que tira o filtro: "Todas as fazendas". */
  readonly todas: string
  readonly opcoes: readonly OpcaoDeFiltro[]
  /** Valor (de `opcoes`) que este item tem neste campo. */
  readonly valorDe: (item: T) => string
}

export interface OrdenacaoDaLista {
  readonly valor: string
  readonly rotulo: string
  /** Id da coluna da tabela. Sem coluna = a ordem que a tela já entrega (a primeira opção). */
  readonly coluna?: string
  readonly decrescente?: boolean
}

export type ValoresDosFiltros = Readonly<Record<string, string>>

/** Itens que passam por todos os filtros, menos (opcionalmente) o `exceto`. */
export function aplicarFiltros<T>(
  dados: readonly T[],
  filtros: readonly FiltroDaLista<T>[],
  valores: ValoresDosFiltros,
  exceto?: string,
): T[] {
  const ativos = filtros.filter((f) => f.id !== exceto && valores[f.id])
  if (ativos.length === 0) return [...dados]
  return dados.filter((item) => ativos.every((f) => f.valorDe(item) === valores[f.id]))
}

/** Quantos itens cada opção deixaria na lista, dados os OUTROS filtros ativos. */
export function contarOpcoes<T>(
  dados: readonly T[],
  filtros: readonly FiltroDaLista<T>[],
  valores: ValoresDosFiltros,
  filtro: FiltroDaLista<T>,
): Map<string, number> {
  const base = aplicarFiltros(dados, filtros, valores, filtro.id)
  const contagem = new Map<string, number>()
  for (const item of base) {
    const valor = filtro.valorDe(item)
    contagem.set(valor, (contagem.get(valor) ?? 0) + 1)
  }
  return contagem
}

/** Valor da URL só vale se a opção existe; senão o filtro é ignorado. */
export function valoresValidos<T>(
  filtros: readonly FiltroDaLista<T>[],
  bruto: (id: string) => string | null,
): Record<string, string> {
  const valores: Record<string, string> = {}
  for (const filtro of filtros) {
    const valor = bruto(filtro.id)
    if (valor && filtro.opcoes.some((o) => o.valor === valor)) valores[filtro.id] = valor
  }
  return valores
}
