import { useQueries } from '@tanstack/react-query'
import { listarFazendas, listarTalhoes } from '@/api/recursos'

/**
 * O talhão da rota e a fazenda dele, pelo mesmo join no cliente de
 * TalhaoDetalhePage (as listas já ficam em cache). Usado pelas páginas da
 * calculadora e do histórico, que precisam do nome, da área e da UF.
 */
export function useTalhaoComFazenda(talhaoId: number) {
  const [talhoes, fazendas] = useQueries({
    queries: [
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
      { queryKey: ['fazendas'], queryFn: listarFazendas },
    ],
  })
  const talhao = talhoes.data?.find((t) => t.id === talhaoId)
  const fazenda = fazendas.data?.find((f) => f.id === talhao?.farmId)

  return {
    talhao,
    fazenda,
    carregando: talhoes.isPending || fazendas.isPending,
    naoEncontrado: !talhoes.isPending && !talhao,
    erro: talhoes.error ?? fazendas.error,
    tentarDeNovo: () => {
      void talhoes.refetch()
      void fazendas.refetch()
    },
  }
}
