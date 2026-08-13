import { createContext } from 'react'
import type { UserInfo } from '@/api/tokens'

export interface AuthContextValue {
  user: UserInfo | null
  isAuthenticated: boolean
  signIn: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
