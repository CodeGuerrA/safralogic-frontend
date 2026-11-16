/**
 * Chave de idempotência de um envio de e-mail: gerada uma vez por abertura do compositor e reusada em
 * toda tentativa daquele envio. O servidor aceita de 8 a 64 caracteres entre letras, números, hífen e
 * sublinhado.
 */
export function novaChaveDeEnvio(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `envio-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}
