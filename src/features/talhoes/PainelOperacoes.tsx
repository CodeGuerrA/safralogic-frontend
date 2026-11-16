import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
import {
  listarOperacoes,
  listarCiclosDoTalhao,
  excluirOperacao,
  restaurarOperacao,
} from '@/api/recursos'
import { avisarExclusaoComDesfazer } from '@/lib/desfazerExclusao'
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
import { estaAtrasada } from '@/features/operacoes/situacao'
import { OperacaoFormDialog } from '@/features/operacoes/OperacaoFormDialog'
import { useSituacaoOperacao } from '@/features/operacoes/useSituacaoOperacao'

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

  const situacao = useSituacaoOperacao()

  async function confirmarExclusao() {
    if (!itemExclusao) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirOperacao(itemExclusao.id)
      await queryClient.invalidateQueries({ queryKey: ['operacoes'] })
      aoMudarExclusaoAberta(false)
      const { id, type } = itemExclusao
      avisarExclusaoComDesfazer({
        titulo: 'Operação excluída',
        descricao: APARENCIA_OPERACAO[type].rotulo,
        restaurar: () => restaurarOperacao(id),
        aoRestaurar: () => queryClient.invalidateQueries({ queryKey: ['operacoes'] }),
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

  const colunas = useMemo<ColumnDef<Operacao, unknown>[]>(
    () => [
      {
        id: 'type',
        header: 'Tipo',
        // A busca enxerga o nome escrito ("Plantio"), não o código da API.
        accessorFn: (op) => APARENCIA_OPERACAO[op.type].rotulo,
        cell: ({ row }) => <SeloOperacao tipo={row.original.type} />,
      },
      {
        id: 'date',
        header: 'Data',
        accessorFn: (op) => `${formatarData(op.date)} ${op.hora}`,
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
          ) : estaAtrasada(row.original) ? (
            <Badge variant="destructive">Atrasada</Badge>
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
              // Finalizada é só leitura: para corrigir, reabre (o backend recusa editar).
              aoEditar={op.status === 'PENDING' ? () => abrirEditar(op) : undefined}
              aoExcluir={() => abrirExclusao(op)}
              acaoExtra={
                op.status === 'PENDING'
                  ? {
                      rotulo: 'Finalizar',
                      aoSelecionar: () => situacao.pedir(op, 'finalizar'),
                    }
                  : {
                      rotulo: 'Reabrir operação',
                      aoSelecionar: () => situacao.pedir(op, 'reabrir'),
                    }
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

      {situacao.dialogo}
    </Secao>
  )
}
