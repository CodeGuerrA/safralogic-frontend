import { useMemo, useState } from 'react'
import type { Talhao } from '@/api/tipos'
import { useFazendaDoTalhao, useSafraAtivaDoTalhao } from './data/talhaoDaOperacao'

interface Entrada {
  readonly aberto: boolean
  /** Talhão dono da operação, quando quem abriu o diálogo o conhece. */
  readonly fieldId?: number
  readonly cicloAtivoId?: number | null
  /** Talhões oferecidos quando não há `fieldId`. */
  readonly talhoes?: Talhao[]
}

/**
 * De qual talhão (e de qual safra) é a operação. Com `fieldId` vem pronto; sem ele, a pessoa escolhe
 * a fazenda e depois o talhão: nome de talhão só é único dentro da fazenda ("Talhão 01" existe em
 * várias), então a cascata tira a ambiguidade e encurta a lista. O filtro é feito aqui, e não com
 * GET /fields?farmId=, porque a página já carregou todos os talhões para desenhar o calendário.
 */
export function useTalhaoDaOperacao({ aberto, fieldId, cicloAtivoId, talhoes }: Entrada) {
  const precisaEscolher = fieldId === undefined
  const [fazendaEscolhida, setFazendaEscolhida] = useState<number | null>(null)
  const [talhaoEscolhido, setTalhaoEscolhido] = useState<number | null>(null)

  const talhoesDaFazenda = useMemo(
    () => (talhoes ?? []).filter((t) => t.farmId === fazendaEscolhida),
    [talhoes, fazendaEscolhida],
  )

  // Reabrir não pode herdar a escolha anterior: seria fácil registrar a operação no lugar errado
  // sem notar. Zera durante a renderização, sem efeito (react.dev, "You Might Not Need an Effect").
  const [abertoAntes, setAbertoAntes] = useState(aberto)
  if (aberto !== abertoAntes) {
    setAbertoAntes(aberto)
    if (aberto) {
      setFazendaEscolhida(null)
      setTalhaoEscolhido(null)
    }
  }

  const talhaoEfetivo = fieldId ?? talhaoEscolhido
  // Quando o talhão vem da escolha, o ciclo ativo também sai dela.
  const safraDaEscolha = useSafraAtivaDoTalhao(talhaoEscolhido, precisaEscolher)
  const cicloEfetivo = precisaEscolher ? safraDaEscolha : (cicloAtivoId ?? null)
  const fazendaDoCadastro = useFazendaDoTalhao(talhaoEfetivo, aberto)
  const fazendaDoEstoque =
    fazendaDoCadastro ?? talhoes?.find((t) => t.id === talhaoEfetivo)?.farmId ?? null

  return {
    precisaEscolher,
    fazendaEscolhida,
    talhaoEscolhido,
    talhoesDaFazenda,
    talhaoEfetivo,
    cicloEfetivo,
    fazendaDoEstoque,
    escolherFazenda: (id: number) => {
      setFazendaEscolhida(id)
      // Trocar de fazenda invalida o talhão: mantê-lo deixaria selecionado um talhão que nem
      // aparece mais na lista.
      setTalhaoEscolhido(null)
    },
    escolherTalhao: setTalhaoEscolhido,
  }
}
