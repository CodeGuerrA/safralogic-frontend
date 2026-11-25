/**
 * A borda de acesso do assistente ao servidor: só este arquivo importa a camada `@/api`
 * (regra "data/ aos poucos", Carlos, 16/11/2026). O restante da feature pede o stream, a decisão
 * e o texto do erro por aqui.
 */
import { ApiError } from '@/api/client'

export { decidirAcao, descartarTarefa, enviarMensagemAssistente, retomarTarefa } from '@/api/assistente'
export type { DecisaoAcao, EventoAssistente, TarefaEmEspera } from '@/api/assistente'

/** O motivo que o servidor deu, quando deu; senão o texto de fallback (rede caída, resposta ilegível). */
export function mensagemDoErro(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback
}
