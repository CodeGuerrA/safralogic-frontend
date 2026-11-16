import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  campoConfirmacaoSenha,
  campoSenhaForte,
  SENHAS_DIFERENTES,
  senhasConferem,
} from '@/schemas/validacoes'
import { ApiError } from '@/api/client'
import { trocarSenha } from '@/api/users'

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Digite a senha que você usa hoje.'),
    newPassword: campoSenhaForte(),
    confirmarSenha: campoConfirmacaoSenha(),
  })
  .refine(senhasConferem, SENHAS_DIFERENTES)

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

  const [atual, nova, confirmar] = useWatch({
    control: form.control,
    name: ['currentPassword', 'newPassword', 'confirmarSenha'],
  })
  const novaForte = schema.shape.newPassword.safeParse(nova).success
  const confere = confirmar !== '' && confirmar === nova
  /** O que o resumo e o rodapé contam; os valores das senhas nunca saem do formulário. */
  const situacao = {
    atualPreenchida: atual !== '',
    novaForte,
    confere,
    faltam: (atual === '' ? 1 : 0) + (novaForte ? 0 : 1) + (confere ? 0 : 1),
  }

  return {
    situacao,
    register: form.register,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    alterado: form.formState.isDirty,
    onSubmit,
    erroApi,
  }
}
