import { createContext } from 'react'
import type { UserInfo } from '@/api/tokens'

export interface AuthContextValue {
  user: UserInfo | null
  isAuthenticated: boolean
  signIn: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  /** Renova o token agora, para o e-mail e o nome refletirem o servidor; sem sessão, vai ao login. */
  refreshUser: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
