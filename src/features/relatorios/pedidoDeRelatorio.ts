import { ApiError } from '@/api/client'
import type { GerarRelatorioPayload } from '@/api/recursos'
import type { Relatorio } from '@/api/tipos'

/** Chave de idempotência do pedido: a mesma em cada reenvio, outra num pedido novo. */
export function novoPedidoId(): string {
  return crypto.randomUUID()
}

/** Os mesmos dados de um relatório que falhou, como pedido novo. */
export function pedidoRepetido(relatorio: Relatorio): GerarRelatorioPayload {
  return {
    farmId: relatorio.farmId,
    fieldIds: [relatorio.fieldId],
    cycleId: relatorio.cycleId ?? null,
    type: relatorio.type,
    observation: relatorio.observation ?? undefined,
    useAi: relatorio.useAi,
    clientRequestId: novoPedidoId(),
  }
}

/**
 * O 429 do teto de relatórios em geração já vem com o texto do backend. O 429 do limite por minuto
 * vem do filtro de taxa, com o código cru em "error" (RATE_LIMIT_EXCEEDED): esse ganha texto próprio.
 */
export function mensagemDeErroDoPedido(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Não foi possível pedir o relatório.'
  const codigo = (error.details as { code?: string } | undefined)?.code
  if (error.status === 429 && codigo !== 'REPORTS_IN_PROGRESS_LIMIT') {
    return 'Muitos pedidos em pouco tempo. Espere um minuto e peça de novo.'
  }
  return error.message
}
