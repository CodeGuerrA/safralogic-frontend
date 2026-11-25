import { createContext } from 'react'
import type { Element } from 'hast'

/**
 * O que a tabela sabe e as células precisam: quais colunas são numéricas e em que coluna cada
 * célula está (pela identidade do nó, que o `react-markdown` repassa igual à tabela e à célula).
 */
export interface ContextoDaTabela {
  readonly colunasNumericas: readonly boolean[]
  readonly colunaDaCelula: WeakMap<Element, number>
}

export const TabelaContexto = createContext<ContextoDaTabela | null>(null)
