import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { criarTalhao, atualizarTalhao } from '@/api/recursos'
import type { Talhao } from '@/api/tipos'
import { chavesDoVigor } from './data/vigor'

const schema = z.object({
  identification: z
    .string()
    .trim()
    .min(1, 'Dê um nome ao talhão, como "Talhão 12" ou "Pivô 1".')
    .max(100, 'Use no máximo 100 caracteres.'),
  area: z
    .number({ error: 'Digite a área do talhão em hectares.' })
    .min(0.01, 'A área precisa ser maior que zero.'),
  crop: z.string().trim(),
  soilType: z.string().trim().min(1, 'Escolha o tipo de solo.'),
  farmId: z.string().min(1, 'Escolha a fazenda do talhão.'),
})

type FormData = z.infer<typeof schema>

/**
 * Cria ou edita talhão. `fazendaFixaId` trava a fazenda quando o modal abre
 * a partir do detalhe dela — mesma regra de FazendaFormDialog: edição nunca
 * troca o dono (`UpdateFieldRequest` não tem `farmId`).
 */
export function useTalhaoForm(
  talhao: Talhao | null,
  fazendaFixaId: number | null,
  aberto: boolean,
  aoSucesso: (t: Talhao) => void,
) {
  const queryClient = useQueryClient()
  const [erroApi, setErroApi] = useState<string | null>(null)

  const valoresIniciais: FormData = {
    identification: talhao?.name ?? '',
    area: talhao?.area ?? 0,
    crop: talhao?.crop ?? '',
    soilType:
      talhao?.soilType && talhao.soilType !== 'Não informado' ? talhao.soilType : '',
    farmId: String(talhao?.farmId ?? fazendaFixaId ?? ''),
  }

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: valoresIniciais,
  })

  // Depende de `aberto` também: o diálogo nunca desmonta (só o conteúdo do
  // Radix), então reabrir em "criar" manda `talhao=null` de novo — mesma
  // referência, o efeito não dispararia — e sobraria o texto de uma tentativa
  // anterior cancelada.
  useEffect(() => {
    form.reset(valoresIniciais)
    setErroApi(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [talhao, fazendaFixaId, aberto])

  const onSubmit = form.handleSubmit(async (valores) => {
    setErroApi(null)

    try {
      const resultado = talhao
        ? await atualizarTalhao(talhao.id, {
            identification: valores.identification,
            area: valores.area,
            currentCrop: valores.crop || undefined,
            soilType: valores.soilType,
          })
        : await criarTalhao({
            farmId: Number(valores.farmId),
            identification: valores.identification,
            area: valores.area,
            currentCrop: valores.crop || undefined,
            soilType: valores.soilType,
          })
      await queryClient.invalidateQueries({ queryKey: ['talhoes'] })
      // A área do talhão dimensiona o quadrado que o satélite lê: a série de vigor muda com ela.
      await queryClient.invalidateQueries({ queryKey: chavesDoVigor.todos })
      aoSucesso(resultado)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível salvar o talhão.',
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
