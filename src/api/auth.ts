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

export function forgotPassword(email: string) {
  return api.post('/auth/forgot-password', { email })
}

export function setPassword(userId: string, password: string) {
  return api.put(`/users/${userId}/set-password`, { password })
}
