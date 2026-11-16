import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { criarOperacao, atualizarOperacao } from '@/api/recursos'
import type { Operacao, TipoOperacao } from '@/api/tipos'
import { TIPOS_OPERACAO } from './aparencia'
import { custoParaEnviar, lerCusto, textoDoCusto } from './custo'
import { invalidarOperacoes } from './invalidarOperacoes'

const schema = z.object({
  type: z.enum(TIPOS_OPERACAO as [TipoOperacao, ...TipoOperacao[]]),
  date: z.string().min(1, 'Escolha a data da operação.'),
  time: z.string().min(1, 'Escolha o horário da operação.'),
  area: z
    .number({ error: 'Digite a área da operação em hectares.' })
    .positive('A área precisa ser maior que zero.'),
  equipment: z.string().trim(),
  operator: z.string().trim(),
  productDescription: z.string().trim(),
  dosage: z.string().trim(),
  cropVariety: z.string().trim(),
  estimatedYield: z.string().trim(),
  grainMoisture: z.string().trim(),
  destination: z.string().trim(),
  cost: z
    .string()
    .trim()
    .superRefine((texto, ctx) => {
      const leitura = lerCusto(texto)
      if (leitura.tipo === 'erro')
        ctx.addIssue({ code: 'custom', message: leitura.mensagem })
    }),
})

type FormData = z.infer<typeof schema>

function numeroOuIndefinido(valor: string) {
  const limpo = valor.trim()
  return limpo ? Number(limpo) : undefined
}

/**
 * Cria ou edita operação, sempre presa a um talhão (`fieldId`). Sem editor
 * de status — completar é a ação separada de `finalizarOperacao`, mesma
 * lógica do ciclo.
 */
export function useOperacaoForm(
  operacao: Operacao | null,
  fieldId: number,
  cicloAtivoId: number | null,
  aberto: boolean,
  aoSucesso: (o: Operacao) => void,
  /**
   * Data já preenchida ao abrir em modo criação — é o dia que o usuário clicou
   * no calendário. Na edição não vale: ali a data vem da própria operação.
   */
  dataInicial?: string,
  /**
   * Roda depois da operação gravada (os insumos do estoque). Se falhar, a operação já
   * existe: avisa e segue, em vez de deixar o formulário aberto para criar outra igual.
   */
  depoisDeSalvar?: (o: Operacao) => Promise<void>,
) {
  const queryClient = useQueryClient()
  const [erroApi, setErroApi] = useState<string | null>(null)

  const valoresIniciais: FormData = {
    type: operacao?.type ?? 'PLANTING',
    date: operacao?.date ?? dataInicial ?? '',
    time: operacao?.hora ?? '',
    area: operacao?.area ?? 0,
    equipment: operacao?.equipamento ?? '',
    operator: operacao?.operador ?? '',
    productDescription: operacao?.produto ?? '',
    dosage: operacao?.dosagem ?? '',
    cropVariety: operacao?.variedadeCultura ?? '',
    estimatedYield: operacao?.estimativaProdutividade?.toString() ?? '',
    grainMoisture: operacao?.umidadeGraos?.toString() ?? '',
    destination: operacao?.destino ?? '',
    cost: textoDoCusto(operacao?.custo),
  }

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: valoresIniciais,
  })

  // Depende de `aberto` também: o diálogo nunca desmonta (só o conteúdo do
  // Radix), então reabrir em "criar" manda `operacao=null` de novo — mesma
  // referência, o efeito não dispararia — e sobraria o texto de uma tentativa
  // anterior cancelada.
  useEffect(() => {
    form.reset(valoresIniciais)
    setErroApi(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [operacao, aberto, dataInicial])

  const onSubmit = form.handleSubmit(async (valores) => {
    setErroApi(null)

    const payload = {
      fieldId,
      cycleId: cicloAtivoId,
      type: valores.type,
      date: valores.date,
      time: valores.time.length === 5 ? `${valores.time}:00` : valores.time,
      area: valores.area,
      equipment: valores.equipment || undefined,
      operator: valores.operator || undefined,
      productDescription: valores.productDescription || undefined,
      dosage: valores.dosage || undefined,
      cropVariety: valores.cropVariety || undefined,
      estimatedYield: numeroOuIndefinido(valores.estimatedYield),
      grainMoisture: numeroOuIndefinido(valores.grainMoisture),
      destination: valores.destination || undefined,
      ...custoParaEnviar(lerCusto(valores.cost), operacao?.custo),
    }

    try {
      const resultado = operacao
        ? await atualizarOperacao(operacao.id, payload)
        : await criarOperacao(payload)
      try {
        await depoisDeSalvar?.(resultado)
      } catch (error) {
        toast.error('A operação foi salva, mas os insumos não', {
          description:
            (error instanceof ApiError
              ? error.message
              : 'Não foi possível salvar os insumos.') +
            ' Abra a operação para tentar de novo.',
        })
      }
      await invalidarOperacoes(queryClient)
      await queryClient.invalidateQueries({ queryKey: ['insumos-da-operacao'] })
      await queryClient.invalidateQueries({ queryKey: ['insumos'] })
      aoSucesso(resultado)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível salvar a operação.',
      )
    }
  })

  return {
    register: form.register,
    control: form.control,
    watch: form.watch,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    alterado: form.formState.isDirty,
    onSubmit,
    erroApi,
  }
}
