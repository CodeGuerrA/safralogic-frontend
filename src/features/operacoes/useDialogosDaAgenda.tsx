import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { ApiError } from '@/data/erro-da-api'
import type { Fazenda } from '@/features/fazendas/data/consultas'
import type { Produtor } from '@/features/produtores/data/consultas'
import type { Talhao } from '@/features/talhoes/data/lista'
import type { Operacao } from '@/features/operacoes/data/consultas'
import {
  useAtualizarListaDeOperacoes,
  useExcluirOperacao,
  useRestaurarOperacao,
} from '@/features/operacoes/data/gravacoes'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import { DetalheOperacaoDialog } from '@/features/operacoes/DetalheOperacaoDialog'
import { OperacaoFormDialog } from '@/features/operacoes/OperacaoFormDialog'
import { useSituacaoOperacao } from '@/features/operacoes/useSituacaoOperacao'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { avisarExclusaoComDesfazer } from '@/lib/desfazerExclusao'

interface DadosDaAgenda {
  readonly talhoes: Talhao[] | undefined
  readonly fazendas: Fazenda[] | undefined
  readonly produtores: Produtor[] | undefined
  readonly talhaoPorId: ReadonlyMap<number, Talhao>
}

/**
 * Os diálogos da agenda e o caminho entre eles: detalhe, edição, finalizar ou reabrir,
 * exclusão com desfazer e agendar. A página só abre o detalhe de uma operação ou o
 * agendamento de um dia, e põe `dialogos` na árvore.
 *
 * Um modal por vez: acionar "Editar" fecha o detalhe e só então abre o formulário.
 * Empilhar dois diálogos do Radix embaralha foco e trava de rolagem.
 */
export function useDialogosDaAgenda({
  talhoes,
  fazendas,
  produtores,
  talhaoPorId,
}: DadosDaAgenda): {
  abrirDetalhe: (operacao: Operacao | null) => void
  agendarEm: (data: string) => void
  dialogos: ReactNode
} {
  const excluir = useExcluirOperacao()
  const restaurar = useRestaurarOperacao()
  const atualizarListaDeOperacoes = useAtualizarListaDeOperacoes()
  const situacao = useSituacaoOperacao()
  const [dataNovaOperacao, setDataNovaOperacao] = useState<string | null>(null)
  const [operacaoDetalhada, setOperacaoDetalhada] = useState<Operacao | null>(null)
  const [operacaoEmEdicao, setOperacaoEmEdicao] = useState<Operacao | null>(null)
  const [operacaoParaExcluir, setOperacaoParaExcluir] = useState<Operacao | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!operacaoParaExcluir) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluir.mutateAsync(operacaoParaExcluir.id)
      setOperacaoParaExcluir(null)
      const { id, type } = operacaoParaExcluir
      avisarExclusaoComDesfazer({
        titulo: 'Operação excluída',
        descricao: APARENCIA_OPERACAO[type].rotulo,
        restaurar: () => restaurar.mutateAsync(id),
        aoRestaurar: atualizarListaDeOperacoes,
        tituloRestaurado: 'Operação restaurada',
      })
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível excluir a operação.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  /*
   * Cadeia do detalhe: a operação só guarda fieldId, então fazenda e produtor saem de dois
   * saltos. Tudo já está em memória (as quatro listas alimentam os indicadores e o
   * calendário), então é lookup, não requisição nova.
   */
  const talhaoDaOperacao = operacaoDetalhada
    ? talhaoPorId.get(operacaoDetalhada.fieldId)
    : undefined
  const fazendaDaOperacao = talhaoDaOperacao
    ? (fazendas ?? []).find((f) => f.id === talhaoDaOperacao.farmId)
    : undefined
  const produtorDaOperacao = fazendaDaOperacao
    ? (produtores ?? []).find((p) => p.id === fazendaDaOperacao.producerId)
    : undefined

  const dialogos = (
    <>
      <DetalheOperacaoDialog
        operacao={operacaoDetalhada}
        talhao={talhaoDaOperacao}
        fazenda={fazendaDaOperacao}
        produtor={produtorDaOperacao}
        aoFechar={() => setOperacaoDetalhada(null)}
        aoEditar={() => {
          setOperacaoEmEdicao(operacaoDetalhada)
          setOperacaoDetalhada(null)
        }}
        aoReabrir={() => {
          if (operacaoDetalhada) situacao.pedir(operacaoDetalhada, 'reabrir')
          setOperacaoDetalhada(null)
        }}
        aoFinalizar={() => {
          if (operacaoDetalhada) situacao.pedir(operacaoDetalhada, 'finalizar')
          setOperacaoDetalhada(null)
        }}
        aoExcluir={() => {
          setOperacaoParaExcluir(operacaoDetalhada)
          setOperacaoDetalhada(null)
        }}
      />
      {situacao.dialogo}

      {/* Em edição o talhão já é conhecido, então o diálogo não pergunta. */}
      {operacaoEmEdicao && (
        <OperacaoFormDialog
          aberto
          aoMudarAberto={(aberto) => {
            if (!aberto) setOperacaoEmEdicao(null)
          }}
          operacao={operacaoEmEdicao}
          fieldId={operacaoEmEdicao.fieldId}
          cicloAtivoId={
            operacaoEmEdicao.cycleId ? Number(operacaoEmEdicao.cycleId) : null
          }
          aoSalvar={(op) => {
            setOperacaoEmEdicao(null)
            toast.success('Operação salva', {
              description: APARENCIA_OPERACAO[op.type].rotulo,
            })
          }}
        />
      )}

      <ConfirmacaoExclusao
        aberto={operacaoParaExcluir !== null}
        aoMudarAberto={(aberto) => {
          if (!aberto) setOperacaoParaExcluir(null)
        }}
        titulo="Excluir operação"
        descricao={
          <>
            Excluir a operação de{' '}
            <strong>
              {operacaoParaExcluir
                ? APARENCIA_OPERACAO[operacaoParaExcluir.type].rotulo
                : ''}
            </strong>
            {'? Não dá para desfazer.'}
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />

      {/* Sem fieldId: aqui o calendário é de todos os talhões, então quem escolhe é o usuário. */}
      <OperacaoFormDialog
        aberto={dataNovaOperacao !== null}
        aoMudarAberto={(aberto) => {
          if (!aberto) setDataNovaOperacao(null)
        }}
        talhoes={talhoes ?? []}
        fazendas={fazendas ?? []}
        dataInicial={dataNovaOperacao ?? undefined}
        aoSalvar={(op) => {
          setDataNovaOperacao(null)
          toast.success('Operação agendada', {
            description: APARENCIA_OPERACAO[op.type].rotulo,
          })
        }}
      />
    </>
  )

  return {
    abrirDetalhe: setOperacaoDetalhada,
    agendarEm: setDataNovaOperacao,
    dialogos,
  }
}
