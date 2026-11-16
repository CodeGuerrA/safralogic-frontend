import { useMemo } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import { fazendasOptions } from '@/features/fazendas/data/consultas'
import { produtoresOptions, type Produtor } from '@/features/produtores/data/consultas'
import { ciclosDoRelatorioOptions, type Relatorio } from '@/features/relatorios/data/relatorios'
import { talhoesOptions } from '@/features/talhoes/data/lista'

/**
 * Os nomes que a lista de relatórios mostra e o envio usa: o talhão de cada relatório, a safra dele e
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

  return { nomeTalhao, nomeCiclo, produtorDoTalhao }
}
