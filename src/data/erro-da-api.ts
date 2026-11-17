/**
 * O erro que a API devolve. As páginas decidem a mensagem pelo status dele, mas não importam
 * `@/api`: só a borda `data/` fala com a camada de acesso (solid-dip), então a reexportação mora
 * aqui, uma vez, em vez de repetida em cada feature (dry).
 */
import { ApiError } from '@/api/client'

export { ApiError }

/** A mensagem que o servidor mandou, ou `padrao` quando o erro não veio dele (rede, bug). */
export function mensagemDoErro(error: unknown, padrao: string): string {
  return error instanceof ApiError ? error.message : padrao
}
