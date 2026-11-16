import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { login as apiLogin, logout as apiLogout, renovarSessao } from '@/api/auth'
import { setSessionExpiredHandler } from '@/api/client'
import { clearTokens, getUserInfo, type UserInfo } from '@/api/tokens'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }: { readonly children: ReactNode }) {
  const navigate = useNavigate()
  const [user, setUser] = useState<UserInfo | null>(() => getUserInfo())

  /*
   * O sistema anterior fazia window.location.href no logout e na expiração,
   * o que recarregava a aplicação inteira. Aqui a sessão expirada só limpa o
   * estado e navega pelo router — sem reload, sem perder o que está em memória.
   */
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null)
      navigate('/login', { replace: true, state: { expirada: true } })
    })
    return () => setSessionExpiredHandler(null)
  }, [navigate])

  const signIn = useCallback(async (username: string, password: string) => {
    await apiLogin(username, password)
    setUser(getUserInfo())
  }, [])

  const signOut = useCallback(async () => {
    await apiLogout()
    setUser(null)
    navigate('/login', { replace: true })
  }, [navigate])

  const refreshUser = useCallback(async () => {
    if (await renovarSessao()) {
      setUser(getUserInfo())
      return
    }
    // Renovar falhou: o servidor encerrou a sessão (como na troca de e-mail confirmada)
    clearTokens()
    setUser(null)
    navigate('/login', { replace: true, state: { expirada: true } })
  }, [navigate])

  const value = useMemo(
    () => ({ user, isAuthenticated: user !== null, signIn, signOut, refreshUser }),
    [user, signIn, signOut, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
