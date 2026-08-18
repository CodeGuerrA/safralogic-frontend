import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { criarProdutor, atualizarProdutor, type ProdutorPayload } from '@/api/recursos'
import type { Produtor } from '@/api/tipos'
import { formatarDocumento } from '@/lib/formatadores'

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Mínimo de 2 caracteres')
    .max(100, 'Máximo de 100 caracteres'),
  email: z.string().trim().min(1, 'O e-mail é obrigatório').email('E-mail inválido'),
  whatsapp: z.string().trim(),
  documento: z
    .string()
    .trim()
    .refine((v) => {
      const digitos = v.replaceAll(/\D/g, '')
      return digitos.length === 11 || digitos.length === 14
    }, 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos)'),
})

type FormData = z.infer<typeof schema>

/**
 * Cria ou edita produtor — mesmo hook para os dois modos (`produtor` presente
 * = edição), igual à decisão do modal único do legado.
 *
 * Documento é um campo só na tela (como no legado): a separação em CPF XOR
 * CNPJ que o backend exige (ver DocumentUtils) acontece no submit, pela
 * contagem de dígitos.
 */
export function useProdutorForm(
  produtor: Produtor | null,
  aberto: boolean,
  aoSucesso: (p: Produtor) => void,
) {
  const queryClient = useQueryClient()
  const [erroApi, setErroApi] = useState<string | null>(null)

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: produtor?.name ?? '',
      email: produtor?.email ?? '',
      whatsapp: produtor?.whatsapp ?? '',
      documento: produtor?.document ?? '',
    },
  })

  // Reabrir o modal para outro produtor (ou para "novo") precisa repovoar o
  // form. Depende de `aberto` também: o diálogo nunca desmonta (só o conteúdo
  // do Radix), então reabrir em "criar" manda `produtor=null` de novo — mesma
  // referência, o efeito não dispararia — e sobraria o texto de uma tentativa
  // anterior cancelada.
  useEffect(() => {
    form.reset({
      name: produtor?.name ?? '',
      email: produtor?.email ?? '',
      whatsapp: produtor?.whatsapp ?? '',
      documento: produtor?.document ?? '',
    })
    setErroApi(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [produtor, aberto])

  const onSubmit = form.handleSubmit(async (valores) => {
    setErroApi(null)
    const digitos = valores.documento.replaceAll(/\D/g, '')
    const documento = formatarDocumento(valores.documento)

    const payload: ProdutorPayload = {
      name: valores.name,
      email: valores.email,
      whatsapp: valores.whatsapp || undefined,
      ...(digitos.length === 11 ? { cpf: documento } : { cnpj: documento }),
    }

    try {
      const resultado = produtor
        ? await atualizarProdutor(produtor.id, payload)
        : await criarProdutor(payload)
      await queryClient.invalidateQueries({ queryKey: ['produtores'] })
      aoSucesso(resultado)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível salvar o produtor.',
      )
    }
  })

  return {
    register: form.register,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    onSubmit,
    erroApi,
  }
}
