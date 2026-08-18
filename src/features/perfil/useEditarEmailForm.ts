import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { atualizarEmail } from '@/api/users'

const schema = z.object({
  email: z.string().trim().min(1, 'O e-mail é obrigatório').email('E-mail inválido'),
})

type FormData = z.infer<typeof schema>

export function useEditarEmailForm(userId: string, emailAtual: string, aoSucesso: () => void) {
  const [sucesso, setSucesso] = useState(false)
  const [erroApi, setErroApi] = useState<string | null>(null)
  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: emailAtual },
  })

  const onSubmit = form.handleSubmit(async (valores) => {
    setSucesso(false)
    setErroApi(null)
    try {
      await atualizarEmail(userId, valores.email)
      setSucesso(true)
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
    onSubmit,
    sucesso,
    erroApi,
  }
}
