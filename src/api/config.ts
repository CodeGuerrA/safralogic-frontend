/**
 * A porta 8092 é a real: o .env.example do backend define BACKEND_PORT=8092 e
 * registra que 8082 colide com outro projeto local. Os READMEs dos dois repos
 * dizem 8082 e estão desatualizados.
 */
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8092/api/v1'

/**
 * Endpoints que nunca devem receber o header Authorization: o Spring Security
 * responde 401 ao receber um Bearer inválido mesmo em rota .permitAll().
 */
const PUBLIC_ENDPOINTS = new Set([
  '/auth/login',
  '/auth/refresh-token',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/users/email-change/confirm',
  '/users/email-change/cancel',
])

const PUBLIC_PATTERNS = [/^\/users\/[^/]+\/set-password$/]

export function isPublicEndpoint(endpoint: string) {
  const path = endpoint.split('?')[0] ?? endpoint
  return PUBLIC_ENDPOINTS.has(path) || PUBLIC_PATTERNS.some((re) => re.test(path))
}
