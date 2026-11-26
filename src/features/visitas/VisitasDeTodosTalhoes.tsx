import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
import { ApiError } from '@/data/erro-da-api'
import type { Talhao, Visita } from '@/api/tipos'
import { formatarData } from '@/lib/formatadores'
import { Badge } from '@/components/ui/badge'
import { LINK_DO_DADO } from '@/components/ResumoDaFicha'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { EstadoErro } from '@/components/EstadoErro'
import { Paginacao } from '@/components/Paginacao'
import { TabelaDados } from '@/components/TabelaDados'
import { VisitaDetalheDialog } from './VisitaDetalheDialog'
import { VisitaFormDialog } from './VisitaFormDialog'
import { useFiltrosDeTodasAsVisitas } from './useFiltrosDeTodasAsVisitas'
import {
  VISITAS_POR_PAGINA,
  useAtualizarVisitas,
  useFinalizarVisita,
  useSafrasDoTalhaoDaVisita,
  useVisitasDeTodosOsTalhoes,
} from './data/todasAsVisitas'

interface VisitasDeTodosTalhoesProps {
  /** Nomes dos talhões, da lista `['talhoes']` que a tela já carregou. */
  readonly talhaoPorId: ReadonlyMap<number, Talhao>
}

/**
 * Visitas de todos os talhões, paginadas no servidor (20 por página, da mais recente
 * para a mais antiga). Talhão e período são os da barra de filtros das outras listas,
 * mas valem na consulta ao servidor: a tabela só mostra a barra, o endereço guarda a
 * escolha (?vis-talhao=&vis-periodo=) e mudar um filtro volta à primeira página.
 */
export function VisitasDeTodosTalhoes({ talhaoPorId }: VisitasDeTodosTalhoesProps) {
  const [pagina, setPagina] = useState(0)

  const { filtros, valores, mudar, limpar, consulta } =
    useFiltrosDeTodasAsVisitas(talhaoPorId)
  const visitas = useVisitasDeTodosOsTalhoes(consulta, pagina)

  const [detalhe, setDetalhe] = useState<Visita | null>(null)
  const [emEdicao, setEmEdicao] = useState<Visita | null>(null)
  const [paraFinalizar, setParaFinalizar] = useState<Visita | null>(null)
  const [finalizando, setFinalizando] = useState(false)
  const [erroFinalizar, setErroFinalizar] = useState<string | null>(null)

  const ciclos = useSafrasDoTalhaoDaVisita(detalhe?.fieldId)
  const nomeDaSafra = ciclos.data?.find((c) => c.id === detalhe?.cycleId)?.name

  const atualizarListas = useAtualizarVisitas()
  const finalizar = useFinalizarVisita()

  async function confirmarFinalizar() {
    if (!paraFinalizar) return
    setFinalizando(true)
    setErroFinalizar(null)
    try {
      await finalizar.mutateAsync(paraFinalizar.id)
      setParaFinalizar(null)
      toast.success('Visita finalizada', { description: paraFinalizar.title })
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
        id: 'talhao',
        header: 'Talhão',
        cell: ({ row }) => (
          <Link to={`/talhoes/${row.original.fieldId}`} className={LINK_DO_DADO}>
            {talhaoPorId.get(row.original.fieldId)?.name ??
              `Talhão ${row.original.fieldId}`}
          </Link>
        ),
      },
      {
        id: 'data',
        header: 'Data',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {row.original.horaInicio
              ? `${formatarData(row.original.date)} às ${row.original.horaInicio}`
              : formatarData(row.original.date)}
          </span>
        ),
      },
      {
        id: 'situacao',
        header: 'Situação',
        cell: ({ row }) =>
          row.original.status === 'FINALIZED' ? (
            <Badge variant="success">Finalizada</Badge>
          ) : (
            <Badge variant="warning">Em andamento</Badge>
          ),
      },
    ],
    [talhaoPorId],
  )

  if (visitas.isError) {
    return (
      <EstadoErro
        titulo="Não deu para carregar as visitas"
        erro={visitas.error}
        aoTentarDeNovo={() => void visitas.refetch()}
      />
    )
  }

  const itens = visitas.data?.itens ?? []
  const total = visitas.data?.totalItens ?? 0
  // Pela página que veio na resposta: com `keepPreviousData` a tabela ainda mostra a anterior.
  const inicio = (visitas.data?.pagina ?? pagina) * VISITAS_POR_PAGINA + 1
  const rodape =
    itens.length > 0 ? (
      <div className="space-y-3">
        <p className="text-meta text-muted-foreground tabular-nums">
          Mostrando {inicio}–{inicio + itens.length - 1} de {total}
        </p>
        <Paginacao
          pagina={pagina}
          totalPaginas={visitas.data?.totalPaginas ?? 0}
          aoAnterior={() => setPagina((atual) => Math.max(atual - 1, 0))}
          aoProxima={() => setPagina((atual) => atual + 1)}
        />
      </div>
    ) : null

  return (
    <>
      <TabelaDados
        dados={itens}
        colunas={colunas}
        carregando={visitas.isPending}
        porPagina={VISITAS_POR_PAGINA}
        chaveUrl="vis"
        filtros={filtros}
        controle={{
          valores,
          total: visitas.data?.totalItens,
          aoMudar: (id, valor) => {
            setPagina(0)
            mudar(id, valor)
          },
          aoLimpar: () => {
            setPagina(0)
            limpar()
          },
        }}
        rodape={rodape}
        aoClicarLinha={setDetalhe}
        vazio={{
          titulo: 'Nenhuma visita registrada',
          descricao: 'As visitas dos talhões entram aqui, da mais recente para a mais antiga.',
        }}
      />

      <VisitaDetalheDialog
        visita={detalhe}
        nomeDaSafra={nomeDaSafra}
        aoFechar={() => setDetalhe(null)}
        aoEditar={(v) => {
          setDetalhe(null)
          setEmEdicao(v)
        }}
        aoFinalizar={(v) => {
          setDetalhe(null)
          setParaFinalizar(v)
        }}
      />

      {emEdicao && (
        <VisitaFormDialog
          aberto
          aoMudarAberto={(aberto) => {
            if (!aberto) setEmEdicao(null)
          }}
          visita={emEdicao}
          fieldId={emEdicao.fieldId}
          aoSalvar={(visita) => {
            void atualizarListas()
            toast.success('Visita salva', { description: visita.title })
          }}
        />
      )}

      <ConfirmacaoExclusao
        aberto={paraFinalizar !== null}
        aoMudarAberto={(aberto) => !aberto && setParaFinalizar(null)}
        titulo="Finalizar visita"
        descricao={
          <>
            Encerrar <strong>{paraFinalizar?.title}</strong>? A hora de término será
            registrada automaticamente.
          </>
        }
        aoConfirmar={confirmarFinalizar}
        excluindo={finalizando}
        erro={erroFinalizar}
        rotuloConfirmar="Finalizar"
        varianteConfirmar="primary"
      />
    </>
  )
}
