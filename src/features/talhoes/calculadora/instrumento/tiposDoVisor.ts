export interface LeituraVisor {
  readonly rotulo: string
  /** Como o backend devolve: a escala do número faz parte da recomendação. */
  readonly valor: string | number | null | undefined
  readonly unidade?: string
  /** O que o número significa ("adequado, faixa 2 a 5") ou por que não há número. */
  readonly nota?: string
}

/** Um dado que falta ou precisa de correção, com o campo para onde o foco vai ao tocar nele. */
export interface ItemDoResultado {
  readonly rotulo: string
  /** Id do campo na tela; nulo quando o item não tem campo próprio (some o link). */
  readonly campoId: string | null
}
