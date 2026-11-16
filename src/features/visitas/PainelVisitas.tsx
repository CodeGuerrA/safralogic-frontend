import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Eye } from 'lucide-react'
import { toast } from 'sonner'
import {
  excluirVisita,
  finalizarVisita,
  listarCiclosDoTalhao,
  listarVisitasDoTalhao,
} from '@/api/recursos'
import type { Visita } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { useCrudDialogs } from '@/hooks/useCrudDialogs'
import { formatarData } from '@/lib/formatadores'
import { TabelaDados } from '@/components/TabelaDados'
import { AcoesLinha } from '@/components/AcoesLinha'
import { Badge } from '@/components/ui/badge'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { Button } from '@/components/ui/button'
import { EstadoErro } from '@/components/EstadoErro'
import { BotaoDaSecao, Secao, type AcaoDaSecao } from '@/components/Secao'
import { VisitaFormDialog } from './VisitaFormDialog'
import { VisitaDetalheDialog } from './VisitaDetalheDialog'

interface PainelVisitasProps {
  readonly talhaoId: number
  /** Na aba própria: o título fica com a aba e a ação da seção vira a principal (verde). */
  readonly emAba?: boolean
  /** Sem safra ativa não há visita: o painel leva à aba Safras, em vez de mandar procurar. */
  readonly aoIrParaSafras?: () => void
}

export function PainelVisitas({
  talhaoId,
  emAba = false,
  aoIrParaSafras,
}: PainelVisitasProps) {
  const queryClient = useQueryClient()
  const visitas = useQuery({
    queryKey: ['visitas', talhaoId],
    queryFn: () => listarVisitasDoTalhao(talhaoId),
  })
  const ciclos = useQuery({
    queryKey: ['ciclos', talhaoId],
    queryFn: () => listarCiclosDoTalhao(talhaoId),
  })
  const cicloAtivoId = ciclos.data?.find((c) => c.status === 'ACTIVE')?.id ?? null

  const visitasDoTalhao = useMemo(
    () =>
      (visitas.data ?? [])
        .slice()
        .sort((a, b) =>
          `${b.date}${b.horaInicio}`.localeCompare(`${a.date}${a.horaInicio}`),
        ),
    [visitas.data],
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
  } = useCrudDialogs<Visita>()
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  const [detalheAlvo, setDetalheAlvo] = useState<Visita | null>(null)
  const [finalizarAlvo, setFinalizarAlvo] = useState<Visita | null>(null)
  const [finalizando, setFinalizando] = useState(false)
  const [erroFinalizar, setErroFinalizar] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!itemExclusao) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirVisita(itemExclusao.id)
      await queryClient.invalidateQueries({ queryKey: ['visitas', talhaoId] })
      aoMudarExclusaoAberta(false)
      toast.success('Visita excluída', { description: itemExclusao.title })
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError ? error.message : 'Não foi possível excluir a visita.',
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
      await finalizarVisita(finalizarAlvo.id)
      await queryClient.invalidateQueries({ queryKey: ['visitas', talhaoId] })
      setFinalizarAlvo(null)
      toast.success('Visita finalizada', { description: finalizarAlvo.title })
    } catch (error) {
      setErroFinalizar(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível finalizar a visita.',
      )
    } finally {
      setFinalizando(false)
    }
  }

  const colunas = useMemo<ColumnDef<Visita, unknown>[]>(
    () => [
      { accessorKey: 'title', header: 'Visita' },
      {
        id: 'data',
        header: 'Data',
        // A busca enxerga o que a pessoa lê (17/08/2026), não o ISO.
        accessorFn: (v) => `${formatarData(v.date)} ${v.horaInicio}`,
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatarData(row.original.date)} às {row.original.horaInicio}
          </span>
        ),
      },
      {
        id: 'situacao',
        header: 'Status',
        accessorFn: (v) => (v.status === 'FINALIZED' ? 'Finalizada' : 'Em andamento'),
        cell: ({ row }) =>
          row.original.status === 'FINALIZED' ? (
            <Badge variant="success">Finalizada</Badge>
          ) : (
            <Badge variant="warning">Em andamento</Badge>
          ),
      },
    ],
    [],
  )

  const semCiclo = !cicloAtivoId && !ciclos.isPending

  const registrar: AcaoDaSecao = {
    rotulo: 'Registrar visita',
    aoClicar: abrirCriar,
    desabilitada: !cicloAtivoId,
    principal: emAba,
  }
  const comVisitas = visitasDoTalhao.length > 0
  const nomeDaSafra = (visita: Visita | null) =>
    ciclos.data?.find((c) => c.id === visita?.cycleId)?.name

  // Na aba, o botão vai para a linha da busca: uma faixa de controles só.
  return (
    <Secao
      titulo="Visitas técnicas"
      tituloOculto={emAba}
      contagem={visitas.isPending ? undefined : visitasDoTalhao.length}
      acao={emAba ? undefined : registrar}
    >
      {semCiclo && comVisitas && (
        <div className="bg-muted rounded-controle flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <p className="text-corpo min-w-0 flex-1">
            Inicie a safra do talhão antes de registrar uma visita.
          </p>
          {aoIrParaSafras && (
            <Button
              variant="secondary"
              size="sm"
              className="max-lg:h-11"
              onClick={aoIrParaSafras}
            >
              Ir para Safras
            </Button>
          )}
        </div>
      )}

      {visitas.isError ? (
        <EstadoErro
          titulo="Não deu para carregar as visitas"
          erro={visitas.error}
          aoTentarDeNovo={() => void visitas.refetch()}
        />
      ) : (
        <TabelaDados
          dados={visitasDoTalhao}
          colunas={colunas}
          carregando={visitas.isPending}
          placeholderBusca="Buscar por título ou data"
          ferramentas={emAba && <BotaoDaSecao acao={registrar} />}
          aoClicarLinha={setDetalheAlvo}
          acoes={(v) => (
            <AcoesLinha
              descricao={`visita ${v.title}`}
              acoesExtras={[
                { rotulo: 'Abrir', icone: Eye, aoSelecionar: () => setDetalheAlvo(v) },
                ...(v.status === 'OPEN'
                  ? [{ rotulo: 'Finalizar', aoSelecionar: () => setFinalizarAlvo(v) }]
                  : []),
              ]}
              aoExcluir={v.status === 'OPEN' ? () => abrirExclusao(v) : undefined}
            />
          )}
          vazio={{
            titulo: 'Nenhuma visita registrada',
            descricao: semCiclo
              ? 'Inicie a safra do talhão antes de registrar uma visita.'
              : 'Diagnóstico, fotos e recomendações de campo entram aqui.',
            acao: semCiclo && aoIrParaSafras && (
              <Button variant="secondary" onClick={aoIrParaSafras}>
                Ir para Safras
              </Button>
            ),
          }}
        />
      )}

      <VisitaDetalheDialog
        visita={detalheAlvo}
        nomeDaSafra={nomeDaSafra(detalheAlvo)}
        aoFechar={() => setDetalheAlvo(null)}
        aoEditar={(v) => {
          setDetalheAlvo(null)
          abrirEditar(v)
        }}
        aoFinalizar={(v) => {
          setDetalheAlvo(null)
          setFinalizarAlvo(v)
        }}
      />

      <VisitaFormDialog
        aberto={formAberto}
        aoMudarAberto={aoMudarFormAberto}
        visita={itemForm}
        fieldId={talhaoId}
        aoSalvar={(visita) =>
          toast.success('Visita salva', { description: visita.title })
        }
      />

      <ConfirmacaoExclusao
        aberto={!!itemExclusao}
        aoMudarAberto={aoMudarExclusaoAberta}
        titulo="Excluir visita"
        descricao={
          <>
            Excluir <strong>{itemExclusao?.title}</strong> apaga também as fotos dela. Não
            dá para desfazer.
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />

      <ConfirmacaoExclusao
        aberto={!!finalizarAlvo}
        aoMudarAberto={(aberto) => !aberto && setFinalizarAlvo(null)}
        titulo="Finalizar visita"
        descricao={
          <>
            Encerrar <strong>{finalizarAlvo?.title}</strong>? A hora de término será
            registrada automaticamente.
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
