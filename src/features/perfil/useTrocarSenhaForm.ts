import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { trocarSenha } from '@/api/users'

/** Mesma regra do backend (ChangePasswordRequest), igual à já usada em DefinirSenhaPage. */
const REGEX_SENHA_FORTE =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Digite a senha que você usa hoje.'),
    newPassword: z
      .string()
      .min(8, 'Use pelo menos 8 caracteres.')
      .regex(
        REGEX_SENHA_FORTE,
        'Precisa de maiúscula, minúscula, número e um dos especiais @$!%*?&.',
      ),
    confirmarSenha: z.string().min(1, 'Digite a nova senha de novo, para conferir.'),
  })
  .refine((dados) => dados.newPassword === dados.confirmarSenha, {
    message: 'As duas senhas novas estão diferentes. Digite igual nos dois campos.',
    path: ['confirmarSenha'],
  })

type FormData = z.infer<typeof schema>

const VAZIO: FormData = { currentPassword: '', newPassword: '', confirmarSenha: '' }

export function useTrocarSenhaForm(userId: string, aoSucesso: () => void) {
  const [erroApi, setErroApi] = useState<string | null>(null)
  const form = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: VAZIO })

  const onSubmit = form.handleSubmit(async (valores) => {
    setErroApi(null)
    try {
      await trocarSenha(userId, {
        currentPassword: valores.currentPassword,
        newPassword: valores.newPassword,
        confirmationPassword: valores.confirmarSenha,
      })
      form.reset(VAZIO)
      aoSucesso()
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
    alterado: form.formState.isDirty,
    onSubmit,
    erroApi,
  }
}
