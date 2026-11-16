import { api } from './client'
import { clearTokens, getRefreshToken, setTokens } from './tokens'

interface LoginResponse {
  accessToken: string
  refreshToken?: string
}

/**
 * Limpa tokens antigos ANTES de logar: o Spring Security responde 401 se
 * receber um Bearer inválido, mesmo em endpoint público como /auth/login.
 */
export async function login(username: string, password: string) {
  clearTokens()
  const response = await api.post<LoginResponse>('/auth/login', {
    username,
    password,
  })
  if (response?.accessToken) {
    setTokens(response.accessToken, response.refreshToken)
  }
  return response
}

/** Invalida o refresh token no Keycloak. Falha aqui não impede o logout local. */
export async function logout() {
  const refreshToken = getRefreshToken()
  if (refreshToken) {
    try {
      await api.post('/auth/logout', { refreshToken })
    } catch {
      // Sessão do servidor pode já ter expirado — o logout local vale de todo jeito.
    }
  }
  clearTokens()
}

/**
 * Renova o token de acesso agora. Depois de a troca de e-mail ser confirmada o servidor encerra as
 * sessões: aí a renovação falha (devolve false) e quem chamou leva a pessoa ao login; se der certo,
 * o token novo já traz o e-mail atual.
 */
export async function renovarSessao(): Promise<boolean> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false
  try {
    const dados = await api.post<LoginResponse>('/auth/refresh-token', { refreshToken })
    if (!dados?.accessToken) return false
    setTokens(dados.accessToken, dados.refreshToken)
    return true
  } catch {
    return false
  }
}

export function forgotPassword(email: string) {
  return api.post('/auth/forgot-password', { email })
}

/** Backend gera um código de 6 dígitos por e-mail com TTL de 10 min. */
export function resetPassword(email: string, code: string, newPassword: string) {
  return api.post('/auth/reset-password', { email, code, newPassword })
}

/**
 * Troca a senha temporária pela definitiva — fluxo de primeiro acesso (login
 * responde 428). A rota é pública, então a senha temporária vai junto como
 * prova de posse da conta.
 */
export function definirSenhaPermanente(
  userId: string,
  temporaryPassword: string,
  newPassword: string,
) {
  return api.put(`/users/${userId}/set-password`, { temporaryPassword, newPassword })
}
