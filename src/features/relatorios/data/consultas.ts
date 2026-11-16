import { queryOptions } from '@tanstack/react-query'
import { listarCiclosDoTalhao, listarRelatorios } from '@/api/recursos'

export {
  MOTIVO_FALHA_RELATORIO,
  ROTULO_SITUACAO_RELATORIO,
  ROTULO_TIPO_RELATORIO,
} from '@/api/tipos'
export type { Relatorio } from '@/api/tipos'
export { baixarPdfRelatorio } from '@/api/recursos'

/** Os relatórios do usuário. Quem acompanha a geração define o `refetchInterval` na tela. */
export const relatoriosOptions = () =>
  queryOptions({ queryKey: ['relatorios'], queryFn: listarRelatorios })

/** Safras de um talhão, para dar nome à safra de cada relatório. A chave leva o id como texto. */
export const ciclosDoRelatorioOptions = (fieldId: number) =>
  queryOptions({
    queryKey: ['ciclos', String(fieldId)] as const,
    queryFn: () => listarCiclosDoTalhao(fieldId),
  })
