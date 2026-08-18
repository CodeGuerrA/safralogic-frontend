import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { trocarSenha } from '@/api/users'

/** Mesma regra do backend (ChangePasswordRequest), igual à já usada em DefinirSenhaPage. */
const REGEX_SENHA_FORTE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Informe a senha atual.'),
    newPassword: z
      .string()
      .min(8, 'Mínimo de 8 caracteres.')
      .regex(
        REGEX_SENHA_FORTE,
        'Precisa de maiúscula, minúscula, número e um dos especiais @$!%*?&.',
      ),
    confirmarSenha: z.string().min(1, 'Confirme a nova senha.'),
  })
  .refine((dados) => dados.newPassword === dados.confirmarSenha, {
    message: 'As senhas não coincidem.',
    path: ['confirmarSenha'],
  })

type FormData = z.infer<typeof schema>

export function useTrocarSenhaForm(userId: string) {
  const [sucesso, setSucesso] = useState(false)
  const [erroApi, setErroApi] = useState<string | null>(null)
  const form = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = form.handleSubmit(async (valores) => {
    setSucesso(false)
    setErroApi(null)
    try {
      await trocarSenha(userId, {
        currentPassword: valores.currentPassword,
        newPassword: valores.newPassword,
        confirmationPassword: valores.confirmarSenha,
      })
      form.reset()
      setSucesso(true)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível trocar a senha.',
      )
    }
  })

  return {
    register: form.register,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    onSubmit,
    sucesso,
    erroApi,
  }
}
