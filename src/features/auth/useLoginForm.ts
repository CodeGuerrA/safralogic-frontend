import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { useAuth } from './useAuth'
import { guardarTrocaSenha } from './trocaSenha'

const schema = z.object({
  username: z.string().min(1, 'Digite o seu usuário.'),
  password: z.string().min(1, 'Digite a sua senha.'),
})

export type LoginFormData = z.infer<typeof schema>

interface LocationState {
  from?: string
  expirada?: boolean
}

function mensagemErroLogin(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Não foi possível conectar ao servidor. Verifique se o backend está no ar.'
  }
  if (error.status === 401) return 'Usuário ou senha incorretos.'
  return error.message
}

/**
 * Comportamento do login, separado da aparência: as variações visuais em
 * avaliação (atual, Campo, Cockpit) compartilham exatamente esta lógica,
 * então a comparação é só de design — nada de uma versão validar diferente.
 */
export function useLoginForm() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as LocationState | null

  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erroApi, setErroApi] = useState<string | null>(
    state?.expirada ? 'Sua sessão expirou. Entre novamente.' : null,
  )

  const form = useForm<LoginFormData>({ resolver: zodResolver(schema) })

  const onSubmit = form.handleSubmit(async (data) => {
    setErroApi(null)
    try {
      await signIn(data.username, data.password)
      navigate(state?.from ?? '/dashboard', { replace: true })
    } catch (error) {
      // 428: senha temporária — não é erro de credencial, é redirecionamento para trocar a senha.
      if (error instanceof ApiError && error.status === 428) {
        const corpo = error.details as { userId?: string } | undefined
        if (corpo?.userId) {
          guardarTrocaSenha(corpo.userId, data.password)
          navigate('/definir-senha', { replace: true })
          return
        }
      }
      setErroApi(mensagemErroLogin(error))
    }
  })

  return {
    register: form.register,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    onSubmit,
    mostrarSenha,
    alternarSenha: () => setMostrarSenha((v) => !v),
    erroApi,
  }
}
