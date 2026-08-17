import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import {
  listarOperacoes,
  listarCiclosDoTalhao,
  excluirOperacao,
  finalizarOperacao,
} from '@/api/recursos'
import type { Operacao } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { formatarArea, formatarData } from '@/lib/formatadores'
import { useCrudDialogs } from '@/lib/useCrudDialogs'
import { TabelaDados } from '@/components/TabelaDados'
import { AcoesLinha } from '@/components/AcoesLinha'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { Button } from '@/components/ui/button'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import { OperacaoFormDialog } from '@/features/operacoes/OperacaoFormDialog'

interface PainelOperacoesProps {
  talhaoId: number
}

export function PainelOperacoes({ talhaoId }: PainelOperacoesProps) {
  const queryClient = useQueryClient()
  const operacoes = useQuery({ queryKey: ['operacoes'], queryFn: listarOperacoes })
  const ciclos = useQuery({
    queryKey: ['ciclos', talhaoId],
    queryFn: () => listarCiclosDoTalhao(talhaoId),
  })
  const cicloAtivoId = ciclos.data?.find((c) => c.status === 'ACTIVE')?.id ?? null

  const operacoesDoTalhao = useMemo(
    () =>
      (operacoes.data ?? [])
        .filter((o) => o.fieldId === talhaoId)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [operacoes.data, talhaoId],
  )

  const {
    formAberto,
    itemForm,
    aoMudarFormAberto,
    abrirCriar,
    abrirEditar,
    itemExclusao,
    abrirExclusao,
    aoMudarExclusaoAberta,
  } = useCrudDialogs<Operacao>()
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  const [finalizarAlvo, setFinalizarAlvo] = useState<Operacao | null>(null)
  const [finalizando, setFinalizando] = useState(false)
  const [erroFinalizar, setErroFinalizar] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!itemExclusao) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirOperacao(itemExclusao.id)
      await queryClient.invalidateQueries({ queryKey: ['operacoes'] })
      aoMudarExclusaoAberta(false)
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

  async function confirmarFinalizar() {
    if (!finalizarAlvo) return
    setFinalizando(true)
    setErroFinalizar(null)
    try {
      await finalizarOperacao(finalizarAlvo.id)
      await queryClient.invalidateQueries({ queryKey: ['operacoes'] })
      setFinalizarAlvo(null)
    } catch (error) {
      setErroFinalizar(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível finalizar a operação.',
      )
    } finally {
      setFinalizando(false)
    }
  }

  const colunas = useMemo<ColumnDef<Operacao, unknown>[]>(
    () => [
      {
        accessorKey: 'type',
        header: 'Tipo',
        cell: ({ row }) => {
          const aparencia = APARENCIA_OPERACAO[row.original.type]
          const Icone = aparencia.icone
          return (
            <span
              className={`${aparencia.classeFundo} inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-white`}
            >
              <Icone className="size-3.5" aria-hidden />
              {aparencia.rotulo}
            </span>
          )
        },
      },
      {
        accessorKey: 'date',
        header: 'Data',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatarData(row.original.date)} · {row.original.hora}
          </span>
        ),
      },
      {
        accessorKey: 'area',
        header: 'Área',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatarArea(row.original.area)}</span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) =>
          row.original.status === 'COMPLETED' ? (
            <span className="bg-success-subtle text-success-strong rounded-full px-2.5 py-1 text-xs font-semibold">
              Finalizada
            </span>
          ) : (
            <span className="bg-warning-subtle text-warning-strong rounded-full px-2.5 py-1 text-xs font-semibold">
              Pendente
            </span>
          ),
      },
    ],
    [],
  )

  return (
    <div className="border-border bg-card rounded-xl border p-5 shadow-sm sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">
          Operações
          {!operacoes.isPending && (
            <span className="text-muted-foreground ml-1.5 font-normal">
              ({operacoesDoTalhao.length})
            </span>
          )}
        </h3>
        <Button size="sm" onClick={abrirCriar}>
          <Plus aria-hidden />
          Nova operação
        </Button>
      </div>

      <TabelaDados
        dados={operacoesDoTalhao}
        colunas={colunas}
        carregando={operacoes.isPending}
        placeholderBusca="Buscar por tipo, produto ou equipamento..."
        acoes={(op) => (
          <AcoesLinha
            descricao={`${APARENCIA_OPERACAO[op.type].rotulo} de ${formatarData(op.date)}`}
            aoEditar={() => abrirEditar(op)}
            aoExcluir={() => abrirExclusao(op)}
            acaoExtra={
              op.status === 'PENDING'
                ? { rotulo: 'Finalizar', aoSelecionar: () => setFinalizarAlvo(op) }
                : undefined
            }
          />
        )}
        vazio={{
          titulo: 'Nenhuma operação registrada',
          descricao: 'Plantio, pulverização, adubação, colheita e calagem entram aqui.',
          acao: (
            <Button onClick={abrirCriar}>
              <Plus aria-hidden />
              Registrar a primeira
            </Button>
          ),
        }}
      />

      <OperacaoFormDialog
        aberto={formAberto}
        aoMudarAberto={aoMudarFormAberto}
        operacao={itemForm}
        fieldId={talhaoId}
        cicloAtivoId={cicloAtivoId}
        aoSalvar={() => {}}
      />

      <ConfirmacaoExclusao
        aberto={!!itemExclusao}
        aoMudarAberto={aoMudarExclusaoAberta}
        titulo="Excluir operação"
        descricao={
          <>
            Deseja realmente excluir esta operação de{' '}
            <strong>
              {itemExclusao && APARENCIA_OPERACAO[itemExclusao.type].rotulo}
            </strong>
            ? Esta ação não pode ser desfeita.
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />

      <ConfirmacaoExclusao
        aberto={!!finalizarAlvo}
        aoMudarAberto={(aberto) => !aberto && setFinalizarAlvo(null)}
        titulo="Finalizar operação"
        descricao={
          <>
            Marcar{' '}
            <strong>
              {finalizarAlvo && APARENCIA_OPERACAO[finalizarAlvo.type].rotulo}
            </strong>{' '}
            como realizada?
          </>
        }
        aoConfirmar={confirmarFinalizar}
        excluindo={finalizando}
        erro={erroFinalizar}
        rotuloConfirmar="Finalizar"
        varianteConfirmar="primary"
      />
    </div>
  )
}
