/**
 * Armazenamento dos tokens do Keycloak.
 *
 * sessionStorage e não localStorage: é limpo ao fechar a aba, o que reduz a
 * janela de exposição a XSS. Decisão herdada do sistema anterior e mantida —
 * ver ADR-7 no vault. A solução definitiva seria cookie httpOnly, que exige
 * mudança no backend.
 */

const ACCESS_TOKEN_KEY = 'safraLogic_access_token'
const REFRESH_TOKEN_KEY = 'safraLogic_refresh_token'

export interface UserInfo {
  name: string
  email: string
  role: string
  username: string
  userId: string
}

/** Roles internas do Keycloak que não representam papel de negócio. */
const IGNORED_ROLES = ['default-roles-safra-logic', 'offline_access', 'uma_authorization']

interface JwtPayload {
  name?: string
  given_name?: string
  family_name?: string
  preferred_username?: string
  email?: string
  sub?: string
  exp?: number
  realm_access?: { roles?: string[] }
}

export function setTokens(accessToken: string, refreshToken?: string | null) {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
  if (refreshToken) sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
}

export function getAccessToken() {
  return sessionStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken() {
  return sessionStorage.getItem(REFRESH_TOKEN_KEY)
}

export function clearTokens() {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  sessionStorage.removeItem(REFRESH_TOKEN_KEY)
}

function decodePayload(token: string): JwtPayload | null {
  const parts = token.split('.')
  if (parts.length !== 3 || !parts[1]) return null
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    // decodeURIComponent + escape preserva acentos, que atob sozinho corrompe.
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    )
    return JSON.parse(json) as JwtPayload
  } catch {
    return null
  }
}

/** Dados do usuário logado extraídos do próprio JWT — não custa requisição. */
export function getUserInfo(): UserInfo | null {
  const token = getAccessToken()
  if (!token) return null

  const payload = decodePayload(token)
  if (!payload) return null

  const name =
    payload.name ||
    [payload.given_name, payload.family_name].filter(Boolean).join(' ') ||
    payload.preferred_username ||
    ''

  const roles = (payload.realm_access?.roles ?? []).filter(
    (r) => !IGNORED_ROLES.includes(r),
  )

  return {
    name,
    email: payload.email ?? '',
    role: roles[0] ?? '',
    username: payload.preferred_username ?? '',
    userId: payload.sub ?? '',
  }
}

/** Segundos restantes até o token expirar. Null se não der para saber. */
export function getSecondsUntilExpiry(): number | null {
  const token = getAccessToken()
  if (!token) return null
  const exp = decodePayload(token)?.exp
  if (!exp) return null
  return exp - Math.floor(Date.now() / 1000)
}
