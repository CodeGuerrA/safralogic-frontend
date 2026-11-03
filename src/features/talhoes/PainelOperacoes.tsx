import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BotaoDaSecao, Secao, type AcaoDaSecao } from '@/components/Secao'
import { EstadoErro } from '@/components/EstadoErro'
import { SeloOperacao } from '@/features/operacoes/SeloOperacao'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import { OperacaoFormDialog } from '@/features/operacoes/OperacaoFormDialog'

interface PainelOperacoesProps {
  readonly talhaoId: number
  /** Na aba própria: o título fica com a aba e a ação da seção vira a principal (verde). */
  readonly emAba?: boolean
}

export function PainelOperacoes({ talhaoId, emAba = false }: PainelOperacoesProps) {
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
      toast.success('Operação excluída', {
        description: APARENCIA_OPERACAO[itemExclusao.type].rotulo,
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

  async function confirmarFinalizar() {
    if (!finalizarAlvo) return
    setFinalizando(true)
    setErroFinalizar(null)
    try {
      await finalizarOperacao(finalizarAlvo.id)
      await queryClient.invalidateQueries({ queryKey: ['operacoes'] })
      setFinalizarAlvo(null)
      toast.success('Operação finalizada', {
        description: APARENCIA_OPERACAO[finalizarAlvo.type].rotulo,
      })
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
        cell: ({ row }) => <SeloOperacao tipo={row.original.type} />,
      },
      {
        accessorKey: 'date',
        header: 'Data',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatarData(row.original.date)} às {row.original.hora}
          </span>
        ),
      },
      {
        accessorKey: 'area',
        header: 'Área',
        meta: { celular: 'oculta' },
        cell: ({ row }) => (
          <span className="tabular-nums">{formatarArea(row.original.area)}</span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) =>
          row.original.status === 'COMPLETED' ? (
            <Badge variant="success">Finalizada</Badge>
          ) : (
            <Badge variant="warning">Pendente</Badge>
          ),
      },
    ],
    [],
  )

  const agendar: AcaoDaSecao = {
    rotulo: 'Agendar operação',
    aoClicar: abrirCriar,
    principal: emAba,
  }

  // Na aba, o botão vai para a linha da busca: uma faixa de controles só.
  return (
    <Secao
      titulo="Operações"
      tituloOculto={emAba}
      contagem={operacoes.isPending ? undefined : operacoesDoTalhao.length}
      acao={emAba ? undefined : agendar}
    >
      {operacoes.isError ? (
        <EstadoErro
          titulo="Não deu para carregar as operações"
          erro={operacoes.error}
          aoTentarDeNovo={() => void operacoes.refetch()}
        />
      ) : (
        <TabelaDados
          dados={operacoesDoTalhao}
          colunas={colunas}
          carregando={operacoes.isPending}
          placeholderBusca="Buscar por tipo ou data"
          ferramentas={emAba && <BotaoDaSecao acao={agendar} />}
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
            // Na aba, o botão verde do topo já agenda: o vazio não repete a ação.
            acao: emAba ? undefined : (
              <Button variant="secondary" onClick={abrirCriar}>
                Agendar a primeira operação
              </Button>
            ),
          }}
        />
      )}

      <OperacaoFormDialog
        aberto={formAberto}
        aoMudarAberto={aoMudarFormAberto}
        operacao={itemForm}
        fieldId={talhaoId}
        cicloAtivoId={cicloAtivoId}
        aoSalvar={(op) =>
          toast.success('Operação salva', {
            description: APARENCIA_OPERACAO[op.type].rotulo,
          })
        }
      />

      <ConfirmacaoExclusao
        aberto={!!itemExclusao}
        aoMudarAberto={aoMudarExclusaoAberta}
        titulo="Excluir operação"
        descricao={
          <>
            Excluir a operação de{' '}
            <strong>
              {itemExclusao && APARENCIA_OPERACAO[itemExclusao.type].rotulo}
            </strong>
            {'? Não dá para desfazer.'}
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
    </Secao>
  )
}
