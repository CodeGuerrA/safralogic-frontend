/*
 * Regras puras dos filtros de lista (sem React): o que cada campo aceita, como
 * aplicar e contar. A tela (BarraDeFiltros) só mostra; o estado mora na URL.
 */

export interface OpcaoDeFiltro {
  readonly valor: string
  readonly rotulo: string
}

interface BaseDoFiltro {
  /** Nome do parâmetro na URL (?fazenda=10). */
  readonly id: string
  /** O que a pessoa lê no botão: "Fazenda". */
  readonly rotulo: string
  /** Texto da opção que tira o filtro: "Todas as fazendas". */
  readonly todas: string
  readonly opcoes: readonly OpcaoDeFiltro[]
}

/**
 * Campo de valor único (cada item tem um valor só: `valorDe`) ou de opções que se
 * sobrepõem, como "Este mês" e "Últimos 30 dias" (`passa`: o item entra na opção?).
 */
export type FiltroDaLista<T> = BaseDoFiltro &
  (
    | {
        /** Valor (de `opcoes`) que este item tem neste campo. */
        readonly valorDe: (item: T) => string
        readonly passa?: undefined
      }
    | {
        readonly passa: (item: T, valor: string) => boolean
        readonly valorDe?: undefined
      }
  )

export interface OrdenacaoDaLista<T = unknown> {
  readonly valor: string
  readonly rotulo: string
  /** Id da coluna da tabela. Sem coluna nem `comparar` = a ordem que a tela já entrega. */
  readonly coluna?: string
  readonly decrescente?: boolean
  /** Ordem própria, para o que uma coluna só não resolve ("mais próxima de hoje"). */
  readonly comparar?: (a: T, b: T) => number
}

export type ValoresDosFiltros = Readonly<Record<string, string>>

function itemPassa<T>(filtro: FiltroDaLista<T>, item: T, valor: string): boolean {
  return filtro.passa ? filtro.passa(item, valor) : filtro.valorDe(item) === valor
}

/** Nome do parâmetro na URL: com `chave`, "op-tipo"; sem ela, "tipo" (as telas de uma tabela só). */
export function nomeNaUrl(chave: string | undefined, id: string): string {
  return chave ? `${chave}-${id}` : id
}

/** Só as opções que algum item tem: opção que deixaria a lista vazia não aparece. */
export function opcoesComItens<T>(
  opcoes: readonly OpcaoDeFiltro[],
  dados: readonly T[],
  passa: (item: T, valor: string) => boolean,
): OpcaoDeFiltro[] {
  return opcoes.filter((o) => dados.some((item) => passa(item, o.valor)))
}

/** Itens que passam por todos os filtros, menos (opcionalmente) o `exceto`. */
export function aplicarFiltros<T>(
  dados: readonly T[],
  filtros: readonly FiltroDaLista<T>[],
  valores: ValoresDosFiltros,
  exceto?: string,
): T[] {
  const ativos = filtros.filter((f) => f.id !== exceto && valores[f.id])
  if (ativos.length === 0) return [...dados]
  return dados.filter((item) => ativos.every((f) => itemPassa(f, item, valores[f.id]!)))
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
  if (filtro.passa) {
    for (const opcao of filtro.opcoes) {
      contagem.set(opcao.valor, base.filter((i) => filtro.passa(i, opcao.valor)).length)
    }
    return contagem
  }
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

/** Filtro com menos de duas opções não filtra nada: some da barra em vez de enfeitá-la. */
export function filtrosUteis<T>(filtros: readonly FiltroDaLista<T>[]): FiltroDaLista<T>[] {
  return filtros.filter((f) => f.opcoes.length >= 2)
}
