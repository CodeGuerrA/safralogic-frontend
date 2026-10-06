import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import {
  atualizarItemBiblioteca,
  criarItemBiblioteca,
  type ItemBibliotecaPayload,
} from '@/api/recursos'
import type { ItemBiblioteca } from '@/api/tipos'

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Digite o nome da praga, doença ou deficiência.')
    .max(255, 'Use no máximo 255 caracteres.'),
  type: z.enum(['PEST', 'DISEASE', 'DEFICIENCY'], { message: 'Escolha se é praga, doença ou deficiência.' }),
})

type FormData = z.infer<typeof schema>

/** Cria ou edita item do catálogo — mesmo hook para os dois modos (`item` presente = edição). */
export function useItemBibliotecaForm(
  item: ItemBiblioteca | null,
  aberto: boolean,
  aoSucesso: (item: ItemBiblioteca) => void,
) {
  const queryClient = useQueryClient()
  const [erroApi, setErroApi] = useState<string | null>(null)

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: item?.name ?? '',
      type: item?.type ?? 'PEST',
    },
  })

  // Mesmo motivo do reset em useProdutorForm: o diálogo nunca desmonta, só o
  // conteúdo do Radix — reabrir em "criar" manda `item=null` de novo (mesma
  // referência), então `aberto` precisa entrar na dependência.
  useEffect(() => {
    form.reset({
      name: item?.name ?? '',
      type: item?.type ?? 'PEST',
    })
    setErroApi(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, aberto])

  const onSubmit = form.handleSubmit(async (valores) => {
    setErroApi(null)
    const payload: ItemBibliotecaPayload = { name: valores.name, type: valores.type }

    try {
      const resultado = item
        ? await atualizarItemBiblioteca(item.id, payload)
        : await criarItemBiblioteca(payload)
      await queryClient.invalidateQueries({ queryKey: ['biblioteca-agricola'] })
      aoSucesso(resultado)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível salvar o item.',
      )
    }
  })

  return {
    register: form.register,
    control: form.control,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    alterado: form.formState.isDirty,
    onSubmit,
    erroApi,
  }
}
