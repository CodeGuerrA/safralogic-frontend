import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  VISITAS_POR_PAGINA,
  finalizarVisita,
  listarVisitas,
} from '@/api/recursos'
import { ciclosOptions } from '@/features/talhoes/data/fichaDoTalhao'
import { chaveVisitasTodas, invalidarVisitas } from '../chavesDeVisitas'

/*
 * Borda de acesso da lista de todas as visitas: só esta pasta (data/) fala com a camada api.
 * A tela recebe hooks prontos e quem troca o serviço (ou o cache) mexe aqui.
 */

export { VISITAS_POR_PAGINA }

/** O que os filtros da lista pedem ao servidor: período (datas ISO) e talhão; vazio é "todos". */
export interface ConsultaDasVisitas {
  readonly de: string
  readonly ate: string
  readonly talhaoId: string
}

/** Uma página das visitas de todos os talhões; trocar de página mantém a anterior até a nova chegar. */
export function useVisitasDeTodosOsTalhoes(consulta: ConsultaDasVisitas, pagina: number) {
  const { de, ate, talhaoId } = consulta
  return useQuery({
    queryKey: chaveVisitasTodas(de, ate, pagina, talhaoId),
    queryFn: () =>
      listarVisitas(
        {
          from: de || undefined,
          to: ate || undefined,
          fieldId: talhaoId ? Number(talhaoId) : undefined,
        },
        pagina,
      ),
    placeholderData: keepPreviousData,
  })
}

/** As safras do talhão da visita aberta, para o detalhe escrever o nome da safra. */
export function useSafrasDoTalhaoDaVisita(talhaoId: number | undefined) {
  return useQuery({ ...ciclosOptions(talhaoId ?? 0), enabled: talhaoId !== undefined })
}

/** Busca de novo as listas de visitas (a do talhão e a de todos), depois de gravar uma. */
export function useAtualizarVisitas() {
  const queryClient = useQueryClient()
  return () => invalidarVisitas(queryClient)
}

/** Finaliza a visita e só termina depois de as listas de visitas serem buscadas de novo. */
export function useFinalizarVisita() {
  const atualizar = useAtualizarVisitas()
  return useMutation({
    mutationFn: (id: number) => finalizarVisita(id),
    onSuccess: atualizar,
  })
}
