import {
  queryOptions,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  excluirTalhao,
  listarAnalisesSolo,
  listarCiclosDoTalhao,
  listarFazendas,
  listarOperacoes,
  listarTalhoes,
  listarVisitasDaSafra,
  listarVisitasDoTalhao,
  restaurarTalhao,
} from '@/api/recursos'
import { ApiError } from '@/api/client'

/**
 * Borda de acesso da ficha do talhão: só esta pasta (data/) fala com a camada api. A página
 * recebe hooks e mensagens prontas, e quem troca o serviço (ou o cache) mexe aqui.
 * As chaves são as mesmas dos painéis, então as contagens das abas não fazem requisição a mais.
 */
const talhoesOptions = () =>
  queryOptions({ queryKey: ['talhoes'], queryFn: listarTalhoes })
const fazendasOptions = () =>
  queryOptions({ queryKey: ['fazendas'], queryFn: listarFazendas })
const operacoesOptions = () =>
  queryOptions({ queryKey: ['operacoes'], queryFn: listarOperacoes })
const visitasOptions = (talhaoId: number) =>
  queryOptions({
    queryKey: ['visitas', talhaoId],
    queryFn: () => listarVisitasDoTalhao(talhaoId),
  })
const laudosOptions = (talhaoId: number) =>
  queryOptions({
    queryKey: ['analises-solo', talhaoId],
    queryFn: () => listarAnalisesSolo(talhaoId),
  })
/** As safras do talhão; a mesma chave do painel de operações, que procura a em andamento. */
export const ciclosOptions = (talhaoId: number) =>
  queryOptions({
    queryKey: ['ciclos', talhaoId],
    queryFn: () => listarCiclosDoTalhao(talhaoId),
  })

/** As listas de que a ficha faz o join no cliente: o talhão da rota e a fazenda dele. */
export function useTalhoesEFazendas() {
  const [talhoes, fazendas] = useQueries({
    queries: [talhoesOptions(), fazendasOptions()],
  })
  return { talhoes, fazendas }
}

/** O que alimenta as abas e as contagens: operações, visitas, laudos e safras do talhão. */
export function useAbasDoTalhao(talhaoId: number) {
  const [operacoes, visitas, laudos, ciclos] = useQueries({
    queries: [
      operacoesOptions(),
      visitasOptions(talhaoId),
      laudosOptions(talhaoId),
      ciclosOptions(talhaoId),
    ],
  })
  return { operacoes, visitas, laudos, ciclos }
}

/** As visitas de uma safra encerrada (a lista do talhão traz só a em andamento). */
export function useVisitasDaSafra(safraId: number | undefined, habilitada: boolean) {
  return useQuery({
    queryKey: ['visitas-da-safra', safraId],
    queryFn: () => listarVisitasDaSafra(safraId!),
    enabled: habilitada,
  })
}

/** Exclui o talhão e renova a lista; o servidor recusa (409) com safra em andamento. */
export function useExcluirTalhao() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (talhaoId: number) => excluirTalhao(talhaoId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: talhoesOptions().queryKey }),
  })
}

/** O "Desfazer" da exclusão: restaura no servidor e renova a lista de talhões. */
export function useRestaurarTalhao() {
  const queryClient = useQueryClient()
  return {
    restaurar: (talhaoId: number) => restaurarTalhao(talhaoId),
    aoRestaurar: () =>
      queryClient.invalidateQueries({ queryKey: talhoesOptions().queryKey }),
  }
}

/** A mensagem que o servidor mandou, ou a de reserva quando o erro não veio dele. */
export function mensagemDoErro(error: unknown, reserva: string): string {
  return error instanceof ApiError ? error.message : reserva
}
