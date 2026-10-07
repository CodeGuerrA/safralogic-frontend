import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { gerarRelatorio, listarCiclosDoTalhao, listarFazendas, listarTalhoes } from '@/api/recursos'
import type { Relatorio } from '@/api/tipos'

const schema = z.object({
  farmId: z.string().min(1, 'Escolha a fazenda.'),
  fieldId: z.string().min(1, 'Escolha o talhão do relatório.'),
  cycleId: z.string(),
  type: z.enum(['visit', 'management', 'full-season'], { message: 'Selecione o tipo' }),
  useAi: z.boolean(),
})

type FormData = z.infer<typeof schema>

const VAZIO: FormData = { farmId: '', fieldId: '', cycleId: '', type: 'visit', useAi: false }

export function useGerarRelatorioForm(aoSucesso: (relatorio: Relatorio) => void) {
  const queryClient = useQueryClient()
  const [erroApi, setErroApi] = useState<string | null>(null)

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: VAZIO,
  })

  const farmId = form.watch('farmId')
  const fieldId = form.watch('fieldId')

  // Talhão trava até escolher a fazenda; safra trava até escolher o talhão — mesma cascata do legado.
  useEffect(() => {
    form.setValue('fieldId', '')
    form.setValue('cycleId', '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [farmId])

  useEffect(() => {
    form.setValue('cycleId', '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldId])

  // Sem endpoint de listagem geral de ciclos — busca por talhão, sob demanda, igual ao legado.
  const ciclos = useQuery({
    queryKey: ['ciclos', fieldId],
    queryFn: () => listarCiclosDoTalhao(Number(fieldId)),
    enabled: !!fieldId,
  })

  const fazendas = useQuery({ queryKey: ['fazendas'], queryFn: listarFazendas })
  const talhoes = useQuery({ queryKey: ['talhoes'], queryFn: listarTalhoes })
  const talhoesDaFazenda = (talhoes.data ?? []).filter((t) => String(t.farmId) === farmId)

  const onSubmit = form.handleSubmit(async (valores) => {
    setErroApi(null)
    try {
      const relatorio = await gerarRelatorio({
        farmId: Number(valores.farmId),
        fieldIds: [Number(valores.fieldId)],
        cycleId: valores.cycleId ? Number(valores.cycleId) : null,
        type: valores.type,
        useAi: valores.useAi,
      })
      await queryClient.invalidateQueries({ queryKey: ['relatorios'] })
      form.reset(VAZIO)
      aoSucesso(relatorio)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível gerar o relatório.',
      )
    }
  })

  return {
    control: form.control,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    alterado: form.formState.isDirty,
    /** Volta ao começo ao fechar o modal: reabrir não herda a escolha anterior. */
    limpar: () => {
      form.reset(VAZIO)
      setErroApi(null)
    },
    onSubmit,
    erroApi,
    fazendas: fazendas.data ?? [],
    talhoesDaFazenda,
    ciclos: ciclos.data ?? [],
    carregandoCiclos: ciclos.isFetching,
    farmId,
    fieldId,
  }
}
