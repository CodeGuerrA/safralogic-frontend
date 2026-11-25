import { createContext } from 'react'
import type { Element } from 'hast'

/**
 * O que a tabela sabe e as células precisam: quais colunas são numéricas, em que coluna cada
 * célula está (pela identidade do nó, que o `react-markdown` repassa igual à tabela e à célula),
 * o rótulo de cada coluna e se a tabela vira blocos "rótulo: valor" quando a caixa é estreita.
 */
export interface ContextoDaTabela {
  readonly colunasNumericas: readonly boolean[]
  readonly colunaDaCelula: WeakMap<Element, number>
  readonly rotulos: readonly string[]
  readonly empilhar: boolean
}

export const TabelaContexto = createContext<ContextoDaTabela | null>(null)
