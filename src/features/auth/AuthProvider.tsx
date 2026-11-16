import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { login as apiLogin, logout as apiLogout, renovarSessao } from '@/api/auth'
import { setSessionExpiredHandler } from '@/api/client'
import { clearTokens, getUserInfo, type UserInfo } from '@/api/tokens'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }: { readonly children: ReactNode }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [user, setUser] = useState<UserInfo | null>(() => getUserInfo())
  /** De quem são os dados guardados no cache agora; `null` depois de apagar. */
  const donoDoCacheRef = useRef<string | null>(user?.userId ?? null)

  /*
   * Fonte única do "esquecer a sessão". Sair só navega pelo router, sem
   * recarregar a página, então o cache do TanStack Query sobrevive à troca de
   * conta: quem entrava depois via alertas, fazendas e produtores de quem saiu
   * até a tela buscar de novo. Cancela antes de apagar para uma resposta
   * atrasada da conta anterior não voltar ao cache (padrão da documentação:
   * cancelQueries + clear no logout).
   */
  const esquecerDadosDaSessao = useCallback(() => {
    void queryClient.cancelQueries()
    queryClient.clear()
    donoDoCacheRef.current = null
  }, [queryClient])

  /*
   * O sistema anterior fazia window.location.href no logout e na expiração,
   * o que recarregava a aplicação inteira. Aqui a sessão expirada limpa o
   * estado e o cache e navega pelo router, sem reload.
   */
  useEffect(() => {
    setSessionExpiredHandler(() => {
      esquecerDadosDaSessao()
      setUser(null)
      navigate('/login', { replace: true, state: { expirada: true } })
    })
    return () => setSessionExpiredHandler(null)
  }, [navigate, esquecerDadosDaSessao])

  const signIn = useCallback(
    async (username: string, password: string) => {
      await apiLogin(username, password)
      const novo = getUserInfo()
      // Segunda trava: se o cache ainda é de outra pessoa, apaga antes de qualquer tela montar com ele.
      if (donoDoCacheRef.current !== null && donoDoCacheRef.current !== novo?.userId) {
        esquecerDadosDaSessao()
      }
      donoDoCacheRef.current = novo?.userId ?? null
      setUser(novo)
    },
    [esquecerDadosDaSessao],
  )

  const signOut = useCallback(async () => {
    await apiLogout()
    esquecerDadosDaSessao()
    setUser(null)
    navigate('/login', { replace: true })
  }, [navigate, esquecerDadosDaSessao])

  const refreshUser = useCallback(async () => {
    if (await renovarSessao()) {
      setUser(getUserInfo())
      return
    }
    // Renovar falhou: o servidor encerrou a sessão (como na troca de e-mail confirmada)
    clearTokens()
    esquecerDadosDaSessao()
    setUser(null)
    navigate('/login', { replace: true, state: { expirada: true } })
  }, [navigate, esquecerDadosDaSessao])

  const value = useMemo(
    () => ({ user, isAuthenticated: user !== null, signIn, signOut, refreshUser }),
    [user, signIn, signOut, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
