import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { atualizarEmail } from '@/api/users'

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Digite o seu e-mail.')
    .pipe(
      z.email('Confira o e-mail: precisa ter @ e o domínio, como nome@fazenda.com.br.'),
    ),
})

type FormData = z.infer<typeof schema>

export function useEditarEmailForm(
  userId: string,
  emailAtual: string,
  aoSucesso: () => void,
) {
  const [erroApi, setErroApi] = useState<string | null>(null)
  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: emailAtual },
  })

  const onSubmit = form.handleSubmit(async (valores) => {
    setErroApi(null)
    try {
      await atualizarEmail(userId, valores.email)
      // O salvo vira o novo ponto de partida: o botão volta a ser neutro.
      form.reset(valores)
      aoSucesso()
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível salvar o e-mail.',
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
