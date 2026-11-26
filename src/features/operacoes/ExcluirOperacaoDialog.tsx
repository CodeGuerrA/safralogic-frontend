import { useState } from 'react'
import { ApiError } from '@/data/erro-da-api'
import type { Operacao } from '@/features/operacoes/data/consultas'
import {
  useAtualizarListaDeOperacoes,
  useExcluirOperacao,
  useRestaurarOperacao,
} from '@/features/operacoes/data/gravacoes'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { avisarExclusaoComDesfazer } from '@/lib/desfazerExclusao'
import { APARENCIA_OPERACAO } from './aparencia'

interface ExcluirOperacaoDialogProps {
  /** A operação a excluir; `null` fecha o diálogo. */
  readonly operacao: Operacao | null
  readonly aoFechar: () => void
}

/**
 * Excluir uma operação: confirma, avisa com "Desfazer" (que restaura e atualiza a lista) e
 * mostra o erro do servidor na própria confirmação. É o mesmo diálogo da agenda e da aba
 * Operações do talhão, que antes repetiam as mesmas palavras e o mesmo fluxo em duas cópias.
 */
export function ExcluirOperacaoDialog({ operacao, aoFechar }: ExcluirOperacaoDialogProps) {
  const excluir = useExcluirOperacao()
  const restaurar = useRestaurarOperacao()
  const atualizarListaDeOperacoes = useAtualizarListaDeOperacoes()
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function confirmar() {
    if (!operacao) return
    setExcluindo(true)
    setErro(null)
    try {
      await excluir.mutateAsync(operacao.id)
      aoFechar()
      const { id, type } = operacao
      avisarExclusaoComDesfazer({
        titulo: 'Operação excluída',
        descricao: APARENCIA_OPERACAO[type].rotulo,
        restaurar: () => restaurar.mutateAsync(id),
        aoRestaurar: atualizarListaDeOperacoes,
        tituloRestaurado: 'Operação restaurada',
      })
    } catch (error) {
      setErro(
        error instanceof ApiError ? error.message : 'Não foi possível excluir a operação.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <ConfirmacaoExclusao
      aberto={operacao !== null}
      aoMudarAberto={(aberto) => {
        if (!aberto) aoFechar()
      }}
      titulo="Excluir operação"
      descricao={
        <>
          Excluir a operação de{' '}
          <strong>{operacao ? APARENCIA_OPERACAO[operacao.type].rotulo : ''}</strong>
          {'? Não dá para desfazer.'}
        </>
      }
      aoConfirmar={confirmar}
      excluindo={excluindo}
      erro={erro}
    />
  )
}
