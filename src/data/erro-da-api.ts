/**
 * O erro que a API devolve. As páginas decidem a mensagem pelo status dele, mas não importam
 * `@/api`: só a borda `data/` fala com a camada de acesso (solid-dip), então a reexportação mora
 * aqui, uma vez, em vez de repetida em cada feature (dry).
 */
export { ApiError } from '@/api/client'
