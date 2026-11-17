import { ApiError, mensagemDoErro } from '@/data/erro-da-api'
import { ehMotivoDeIndisponibilidade, indisponibilidadeDaJanela } from '../consequencia'

/** O `code` do corpo do erro do servidor (AdvancedErrorResponse): no ZARC, o motivo da recusa. */
function codigoDoErro(error: unknown): unknown {
  if (!(error instanceof ApiError)) return undefined
  const corpo = error.details
  if (typeof corpo !== 'object' || corpo === null) return undefined
  return (corpo as { code?: unknown }).code
}

/**
 * A mensagem em português para o erro do ZARC. Quando o servidor recusa por falta de janela, o
 * `code` traz o motivo, e a tela diz o motivo e o que fazer; nos outros casos vale a mensagem do
 * próprio servidor, e sem resposta dele (rede, bug), `padrao`.
 */
export function mensagemDoErroZarc(error: unknown, padrao: string): string {
  const codigo = codigoDoErro(error)
  if (ehMotivoDeIndisponibilidade(codigo)) {
    const { motivo, proximoPasso } = indisponibilidadeDaJanela(codigo)
    return `${motivo} ${proximoPasso}`
  }
  return mensagemDoErro(error, padrao)
}
