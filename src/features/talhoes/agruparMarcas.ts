/*
 * Distribuição das marcas da linha da safra: no máximo MAX_FAIXAS faixas. O que não
 * cabe sem encostar na vizinha vira uma marca de grupo, que leva o pior estado de
 * dentro (atrasada, depois a fazer, depois feita). Função pura, sem React.
 */

export type Situacao = 'feita' | 'atrasada' | 'pendente'

export const MAX_FAIXAS = 2
/** Largura de uma marca (32 px) mais a folga entre vizinhas. */
export const PASSO_MARCA = 36

export interface ItemDaLinha<T> {
  readonly item: T
  readonly situacao: Situacao
  /** Posição em dias desde o começo do trilho. */
  readonly dias: number
}

export interface MarcaSimples<T> extends ItemDaLinha<T> {
  readonly tipo: 'simples'
  readonly faixa: number
  readonly x: number
}

export interface MarcaDeGrupo<T> {
  readonly tipo: 'grupo'
  readonly itens: readonly ItemDaLinha<T>[]
  /** Pior estado de dentro. */
  readonly situacao: Situacao
  readonly faixa: number
  readonly x: number
}

export type Marca<T> = MarcaSimples<T> | MarcaDeGrupo<T>

const PESO: Record<Situacao, number> = { feita: 0, pendente: 1, atrasada: 2 }

export function piorSituacao(situacoes: readonly Situacao[]): Situacao {
  return situacoes.reduce<Situacao>(
    (pior, s) => (PESO[s] > PESO[pior] ? s : pior),
    'feita',
  )
}

/**
 * `ordenadas` já vem em ordem de data. Cada marca vai para a primeira faixa em que
 * cabe; se nenhuma serve, entra no grupo que já está ao alcance ou funde a última
 * marca da faixa mais próxima com a nova num grupo, que fica no lugar da marca.
 */
export function distribuirMarcas<T>(
  ordenadas: readonly ItemDaLinha<T>[],
  pixelsPorDia: number,
  faixasMax: number = MAX_FAIXAS,
): Marca<T>[] {
  const marcas: Marca<T>[] = []
  const ultima: (Marca<T> | undefined)[] = Array.from({ length: faixasMax })

  for (const item of ordenadas) {
    const x = item.dias * pixelsPorDia
    const faixaLivre = ultima.findIndex((m) => !m || x - m.x >= PASSO_MARCA)
    if (faixaLivre !== -1) {
      const marca: MarcaSimples<T> = { ...item, tipo: 'simples', faixa: faixaLivre, x }
      marcas.push(marca)
      ultima[faixaLivre] = marca
      continue
    }

    // Nenhuma faixa livre: a última marca de cada faixa está a menos de um passo.
    const alvo = ultima.reduce<number>(
      (melhor, m, i) => (m!.x > ultima[melhor]!.x ? i : melhor),
      0,
    )
    const ocupante = ultima[alvo]!
    const itens =
      ocupante.tipo === 'grupo'
        ? [...ocupante.itens, item]
        : [ocupante as ItemDaLinha<T>, item].map(({ item: i, situacao, dias }) => ({
            item: i,
            situacao,
            dias,
          }))
    const grupo: MarcaDeGrupo<T> = {
      tipo: 'grupo',
      itens,
      situacao: piorSituacao(itens.map((i) => i.situacao)),
      faixa: alvo,
      x: ocupante.x,
    }
    marcas[marcas.indexOf(ocupante)] = grupo
    ultima[alvo] = grupo
  }
  return marcas
}
