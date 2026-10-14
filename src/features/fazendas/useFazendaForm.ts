import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { criarFazenda, atualizarFazenda } from '@/api/recursos'
import type { Fazenda } from '@/api/tipos'

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Digite o nome da fazenda (pelo menos 2 letras).')
    .max(100, 'Use no máximo 100 caracteres.'),
  city: z
    .string()
    .trim()
    .min(2, 'Digite a cidade onde fica a fazenda.')
    .max(100, 'Use no máximo 100 caracteres.'),
  state: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}$/, 'Digite a sigla do estado com 2 letras, como GO.'),
  producerId: z.string().min(1, 'Escolha o produtor dono da fazenda.'),
})

type FormData = z.infer<typeof schema>

/**
 * Cria ou edita fazenda. `produtorFixo` trava o produtor quando o modal abre
 * a partir do detalhe dele (o legado também não deixava trocar o dono da
 * fazenda na edição — `UpdateFarmRequest` nem tem `producerId`).
 */
export function useFazendaForm(
  fazenda: Fazenda | null,
  produtorFixoId: number | null,
  aberto: boolean,
  aoSucesso: (f: Fazenda) => void,
) {
  const queryClient = useQueryClient()
  const [erroApi, setErroApi] = useState<string | null>(null)

  const valoresIniciais: FormData = {
    name: fazenda?.name ?? '',
    city: fazenda?.city ?? '',
    state: fazenda?.state ?? '',
    producerId: String(fazenda?.producerId ?? produtorFixoId ?? ''),
  }

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: valoresIniciais,
  })

  // Depende de `aberto` também: o diálogo nunca desmonta (só o conteúdo do
  // Radix), então reabrir em "criar" manda `fazenda=null` de novo — mesma
  // referência, o efeito não dispararia — e sobraria o texto de uma tentativa
  // anterior cancelada.
  useEffect(() => {
    form.reset(valoresIniciais)
    setErroApi(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fazenda, produtorFixoId, aberto])

  const onSubmit = form.handleSubmit(async (valores) => {
    setErroApi(null)
    const state = valores.state.toUpperCase()

    try {
      const resultado = fazenda
        ? await atualizarFazenda(fazenda.id, {
            name: valores.name,
            city: valores.city,
            state,
          })
        : await criarFazenda({
            name: valores.name,
            city: valores.city,
            state,
            producerId: Number(valores.producerId),
          })
      await queryClient.invalidateQueries({ queryKey: ['fazendas'] })
      aoSucesso(resultado)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível salvar a fazenda.',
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
