import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { gerarRelatorio, listarCiclosDoTalhao, listarFazendas, listarTalhoes } from '@/api/recursos'
import type { Relatorio } from '@/api/tipos'
import { mensagemDeErroDoPedido, novoPedidoId } from './pedidoDeRelatorio'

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
  // Uma chave por pedido: tentar de novo depois de um erro de rede não cria um segundo relatório.
  const [pedidoId, setPedidoId] = useState(novoPedidoId)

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
    // Outro talhão é outro pedido: a chave antiga, reenviada para ele, o backend recusa com 409.
    setPedidoId(novoPedidoId())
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
        clientRequestId: pedidoId,
      })
      await queryClient.invalidateQueries({ queryKey: ['relatorios'] })
      form.reset(VAZIO)
      setPedidoId(novoPedidoId())
      aoSucesso(relatorio)
    } catch (error) {
      setErroApi(mensagemDeErroDoPedido(error))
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
      setPedidoId(novoPedidoId())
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
