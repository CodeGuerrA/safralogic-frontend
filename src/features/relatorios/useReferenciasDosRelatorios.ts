import { useMemo } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import { fazendasOptions } from '@/features/fazendas/data/consultas'
import { produtoresOptions, type Produtor } from '@/features/produtores/data/consultas'
import {
  ROTULO_TIPO_RELATORIO,
  ciclosDoRelatorioOptions,
  type Relatorio,
} from '@/features/relatorios/data/relatorios'
import { talhoesOptions } from '@/features/talhoes/data/lista'

/** Relatório com os nomes que vêm de outros recursos, cruzados antes de ir para a tabela. */
export interface RelatorioNaTela extends Relatorio {
  rotulo: string
  talhao: string
  safra: string
}

/**
 * As linhas da lista de relatórios (com os nomes cruzados) e o que o envio usa: o talhão de cada relatório, a safra dele e
 * o produtor a quem o relatório vai (talhão → fazenda → produtor, para preencher o destinatário).
 * Cada relatório traz só ids; o cruzamento é no cliente porque a API não aninha.
 */
export function useReferenciasDosRelatorios(relatorios: Relatorio[] | undefined) {
  const talhoes = useQuery(talhoesOptions())
  const fazendas = useQuery(fazendasOptions())
  const produtores = useQuery(produtoresOptions())

  const fieldIdsComCiclo = useMemo(() => {
    const ids = new Set<number>()
    for (const r of relatorios ?? []) if (r.cycleId) ids.add(r.fieldId)
    return [...ids]
  }, [relatorios])

  const ciclosPorTalhao = useQueries({
    queries: fieldIdsComCiclo.map((fieldId) => ciclosDoRelatorioOptions(fieldId)),
  })

  const nomeTalhao = useMemo(() => {
    const mapa = new Map<number, string>()
    for (const t of talhoes.data ?? []) mapa.set(t.id, t.name)
    return mapa
  }, [talhoes.data])

  const nomeCiclo = useMemo(() => {
    const mapa = new Map<number, string>()
    for (const consulta of ciclosPorTalhao) {
      for (const c of consulta.data ?? []) mapa.set(c.id, c.name)
    }
    return mapa
  }, [ciclosPorTalhao])

  /** talhão → fazenda → produtor, pra prefiller o destinatário no envio. */
  const produtorDoTalhao = useMemo(() => {
    const fazendaPorId = new Map((fazendas.data ?? []).map((f) => [f.id, f]))
    const produtorPorId = new Map((produtores.data ?? []).map((p) => [p.id, p]))
    const mapa = new Map<number, Produtor | undefined>()
    for (const t of talhoes.data ?? []) {
      const fazenda = fazendaPorId.get(t.farmId)
      mapa.set(t.id, fazenda ? produtorPorId.get(fazenda.producerId) : undefined)
    }
    return mapa
  }, [talhoes.data, fazendas.data, produtores.data])

  /*
   * Nomes cruzados nos dados, como em fazendas e talhões: a busca da tabela compara o
   * valor de cada coluna, então "Safra Soja" e o nome do talhão também são buscáveis.
   */
  const linhas = useMemo<RelatorioNaTela[] | undefined>(
    () =>
      relatorios
        ?.map((r) => ({
          ...r,
          rotulo: ROTULO_TIPO_RELATORIO[r.type],
          talhao: nomeTalhao.get(r.fieldId) ?? 'Talhão removido',
          safra: (r.cycleId ? nomeCiclo.get(r.cycleId) : undefined) ?? '',
        }))
        // Do mais recente ao mais antigo, como todo histórico do portal.
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [relatorios, nomeTalhao, nomeCiclo],
  )

  return { linhas, nomeTalhao, produtorDoTalhao }
}
