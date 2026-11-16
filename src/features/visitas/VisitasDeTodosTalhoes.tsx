import { useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
import {
  VISITAS_POR_PAGINA,
  finalizarVisita,
  listarCiclosDoTalhao,
  listarVisitas,
} from '@/api/recursos'
import { ApiError } from '@/api/client'
import type { Talhao, Visita } from '@/api/tipos'
import { hojeIso, intervaloDoMes } from '@/lib/datas'
import { formatarData } from '@/lib/formatadores'
import { Badge } from '@/components/ui/badge'
import { LINK_DO_DADO } from '@/components/ResumoDaFicha'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { EstadoErro } from '@/components/EstadoErro'
import { Paginacao } from '@/components/Paginacao'
import { TabelaDados } from '@/components/TabelaDados'
import { chaveVisitasTodas, invalidarVisitas } from './chavesDeVisitas'
import { VisitaDetalheDialog } from './VisitaDetalheDialog'
import { VisitaFormDialog } from './VisitaFormDialog'

interface VisitasDeTodosTalhoesProps {
  /** Nomes dos talhões, da lista `['talhoes']` que a tela já carregou. */
  readonly talhaoPorId: ReadonlyMap<number, Talhao>
}

/**
 * Visitas de todos os talhões num período, paginadas no servidor (20 por página, da
 * mais recente para a mais antiga). O período abre no mês corrente; "De" depois de
 * "Até" não consulta nada e avisa ao lado dos campos.
 */
export function VisitasDeTodosTalhoes({ talhaoPorId }: VisitasDeTodosTalhoesProps) {
  const queryClient = useQueryClient()
  const idDe = useId()
  const idAte = useId()
  const [{ de, ate }, setPeriodo] = useState(() => intervaloDoMes(hojeIso()))
  const [pagina, setPagina] = useState(0)
  const periodoValido = !de || !ate || de <= ate

  const visitas = useQuery({
    queryKey: chaveVisitasTodas(de, ate, pagina),
    queryFn: () => listarVisitas({ from: de || undefined, to: ate || undefined }, pagina),
    enabled: periodoValido,
    // Trocar de página mantém a lista anterior na tela até a nova chegar.
    placeholderData: keepPreviousData,
  })

  const [detalhe, setDetalhe] = useState<Visita | null>(null)
  const [emEdicao, setEmEdicao] = useState<Visita | null>(null)
  const [paraFinalizar, setParaFinalizar] = useState<Visita | null>(null)
  const [finalizando, setFinalizando] = useState(false)
  const [erroFinalizar, setErroFinalizar] = useState<string | null>(null)

  const ciclos = useQuery({
    queryKey: ['ciclos', detalhe?.fieldId],
    queryFn: () => listarCiclosDoTalhao(detalhe!.fieldId),
    enabled: detalhe !== null,
  })
  const nomeDaSafra = ciclos.data?.find((c) => c.id === detalhe?.cycleId)?.name

  const atualizarListas = () => invalidarVisitas(queryClient)

  async function confirmarFinalizar() {
    if (!paraFinalizar) return
    setFinalizando(true)
    setErroFinalizar(null)
    try {
      await finalizarVisita(paraFinalizar.id)
      await atualizarListas()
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

  function mudarPeriodo(campo: 'de' | 'ate', valor: string) {
    setPeriodo((atual) => ({ ...atual, [campo]: valor }))
    setPagina(0)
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

  const filtro = (
    <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex items-center gap-2">
        <Label htmlFor={idDe}>De</Label>
        <Input
          id={idDe}
          type="date"
          value={de}
          invalid={!periodoValido}
          onChange={(e) => mudarPeriodo('de', e.target.value)}
          className="w-44"
        />
      </div>
      <div className="flex items-center gap-2">
        <Label htmlFor={idAte}>Até</Label>
        <Input
          id={idAte}
          type="date"
          value={ate}
          invalid={!periodoValido}
          onChange={(e) => mudarPeriodo('ate', e.target.value)}
          className="w-44"
        />
      </div>
      {!periodoValido && (
        <p role="alert" className="text-meta text-destructive-strong">
          A data inicial vem depois da final. Ajuste o período para ver as visitas.
        </p>
      )}
    </div>
  )

  if (periodoValido && visitas.isError) {
    return (
      <div className="space-y-4">
        {filtro}
        <EstadoErro
          titulo="Não deu para carregar as visitas"
          erro={visitas.error}
          aoTentarDeNovo={() => void visitas.refetch()}
        />
      </div>
    )
  }

  const itens = periodoValido ? (visitas.data?.itens ?? []) : []
  const total = visitas.data?.totalItens ?? 0
  // Pela página que veio na resposta: com `keepPreviousData` a tabela ainda mostra a anterior.
  const inicio = (visitas.data?.pagina ?? pagina) * VISITAS_POR_PAGINA + 1
  const rodape =
    periodoValido && itens.length > 0 ? (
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
        carregando={periodoValido && visitas.isPending}
        porPagina={VISITAS_POR_PAGINA}
        ferramentas={filtro}
        rodape={rodape}
        aoClicarLinha={setDetalhe}
        vazio={
          periodoValido
            ? {
                titulo: 'Nenhuma visita neste período',
                descricao: 'Mude as datas para ver visitas de outros dias.',
              }
            : {
                titulo: 'Período inválido',
                descricao: 'Corrija as datas para ver as visitas.',
              }
        }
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
