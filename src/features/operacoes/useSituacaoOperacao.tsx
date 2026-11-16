import { useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  atualizarOperacao,
  finalizarOperacao,
  listarInsumosDaOperacao,
  reabrirOperacao,
  type OperacaoPayload,
} from '@/api/recursos'
import type { Operacao } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { FinalizarOperacaoDialog } from './FinalizarOperacaoDialog'
import { APARENCIA_OPERACAO } from './aparencia'
import { payloadDaOperacao } from './custo'
import { invalidarOperacoes } from './invalidarOperacoes'

export type MudancaDeSituacao = 'finalizar' | 'reabrir'

const TEXTOS: Record<
  MudancaDeSituacao,
  {
    titulo: string
    confirmar: string
    feito: string
    falha: string
    pergunta: (rotulo: string) => ReactNode
    executar: (id: number, completionNotes: string) => Promise<Operacao>
  }
> = {
  finalizar: {
    titulo: 'Finalizar operação',
    confirmar: 'Finalizar',
    feito: 'Operação finalizada',
    falha: 'Não foi possível finalizar a operação.',
    // Finalizar não usa a confirmação simples: o passo pede o relato do que foi feito.
    pergunta: () => null,
    executar: finalizarOperacao,
  },
  reabrir: {
    titulo: 'Reabrir operação',
    confirmar: 'Reabrir',
    feito: 'Operação reaberta',
    falha: 'Não foi possível reabrir a operação.',
    pergunta: (rotulo) => (
      <>
        Reabrir <strong>{rotulo}</strong>? Ela volta para Pendente, para você corrigir e
        finalizar de novo.
      </>
    ),
    executar: (id) => reabrirOperacao(id),
  },
}

/**
 * Finalizar e reabrir uma operação, com a confirmação e o aviso de cada um.
 * Finalizada é só leitura (o backend recusa editar); para corrigir, reabre.
 * Fica num lugar só porque a lista do talhão e a agenda oferecem as duas ações.
 */
export function useSituacaoOperacao() {
  const queryClient = useQueryClient()
  const [alvo, setAlvo] = useState<{
    operacao: Operacao
    acao: MudancaDeSituacao
  } | null>(null)
  const [processando, setProcessando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  function pedir(operacao: Operacao, acao: MudancaDeSituacao) {
    setErro(null)
    setAlvo({ operacao, acao })
  }

  async function confirmar(
    completionNotes = '',
    custo: Pick<OperacaoPayload, 'cost'> = {},
  ) {
    if (!alvo) return
    const textos = TEXTOS[alvo.acao]
    setProcessando(true)
    setErro(null)
    try {
      // O servidor não edita operação finalizada: o custo vai antes, no mesmo passo da finalização.
      if (alvo.acao === 'finalizar' && 'cost' in custo)
        await atualizarOperacao(alvo.operacao.id, payloadDaOperacao(alvo.operacao, custo))
      await textos.executar(alvo.operacao.id, completionNotes)
      await invalidarOperacoes(queryClient)
      // Finalizar baixa o estoque e reabrir devolve: saldo, extrato e lista mudam juntos.
      await queryClient.invalidateQueries({ queryKey: ['insumos'] })
      await queryClient.invalidateQueries({ queryKey: ['insumo'] })
      await queryClient.invalidateQueries({ queryKey: ['lancamentos'] })
      await queryClient.invalidateQueries({ queryKey: ['insumos-da-operacao'] })
      toast.success(textos.feito, {
        description: APARENCIA_OPERACAO[alvo.operacao.type].rotulo,
      })
      setAlvo(null)
    } catch (error) {
      setErro(
        error instanceof ApiError && error.status === 422
          ? 'O estoque não cobre os insumos desta operação. Nada foi alterado: dê entrada no estoque e tente de novo.'
          : error instanceof ApiError
            ? error.message
            : textos.falha,
      )
    } finally {
      setProcessando(false)
    }
  }

  // Ao finalizar, a pessoa vê o que vai sair do estoque antes de confirmar.
  const finalizando = alvo?.acao === 'finalizar'
  const insumos = useQuery({
    queryKey: ['insumos-da-operacao', alvo?.operacao.id],
    queryFn: () => listarInsumosDaOperacao(alvo!.operacao.id),
    enabled: finalizando,
  })

  const textos = alvo && TEXTOS[alvo.acao]
  const dialogo = finalizando ? (
    <FinalizarOperacaoDialog
      key={alvo.operacao.id}
      rotuloOperacao={APARENCIA_OPERACAO[alvo.operacao.type].rotulo}
      relatoInicial={alvo.operacao.completionNotes}
      custoInicial={alvo.operacao.custo}
      insumos={insumos.data}
      enviando={processando}
      erro={erro}
      aoConfirmar={confirmar}
      aoFechar={() => setAlvo(null)}
    />
  ) : (
    <ConfirmacaoExclusao
      aberto={!!alvo}
      aoMudarAberto={(aberto) => !aberto && setAlvo(null)}
      titulo={textos?.titulo ?? ''}
      descricao={alvo && textos?.pergunta(APARENCIA_OPERACAO[alvo.operacao.type].rotulo)}
      aoConfirmar={() => confirmar()}
      excluindo={processando}
      erro={erro}
      rotuloConfirmar={textos?.confirmar}
      varianteConfirmar="primary"
    />
  )

  return { pedir, dialogo }
}
