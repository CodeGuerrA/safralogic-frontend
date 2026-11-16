import { useState } from 'react'
import { ApiError } from '@/data/erro-da-api'
import type { Operacao } from '@/features/operacoes/data/consultas'
import {
  useAtualizarOperacoes,
  useReagendarOperacao,
} from '@/features/operacoes/data/gravacoes'
import { remarcarComAviso } from '@/features/operacoes/avisoRemarcacao'
import { paraPayloadReagendamento } from '@/features/operacoes/reagendamento'
import type { Talhao } from '@/features/talhoes/data/lista'

/**
 * Remarcar uma operação arrastada no calendário, com o erro que a tela mostra.
 *
 * Propaga o erro de propósito: é isso que faz o calendário devolver a pílula ao dia de
 * origem. Engolir aqui deixaria a operação parecendo remarcada numa data que o servidor recusou.
 */
export function useRemarcacaoDeOperacao(
  operacoes: Operacao[] | undefined,
  talhaoPorId: ReadonlyMap<number, Talhao>,
) {
  const reagendar = useReagendarOperacao()
  const atualizarOperacoes = useAtualizarOperacoes()
  const [erroRemarcacao, setErroRemarcacao] = useState<string | null>(null)

  async function remarcarOperacao(operacaoId: number, quando: Date) {
    setErroRemarcacao(null)
    try {
      const operacao = operacoes?.find((o) => o.id === operacaoId)
      const novo = paraPayloadReagendamento(quando)
      if (operacao) {
        await remarcarComAviso({
          operacao,
          talhao: talhaoPorId.get(operacao.fieldId),
          novo,
          reagendar: (id, dados) => reagendar.mutateAsync({ id, dados }),
          atualizar: atualizarOperacoes,
        })
      } else {
        await reagendar.mutateAsync({ id: operacaoId, dados: novo })
        await atualizarOperacoes()
      }
    } catch (error) {
      setErroRemarcacao(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível remarcar a operação.',
      )
      throw error
    }
  }

  return { erroRemarcacao, remarcarOperacao }
}
