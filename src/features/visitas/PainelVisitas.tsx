import { useMemo, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Search } from 'lucide-react'
import { excluirVisita, finalizarVisita, listarCiclosDoTalhao, listarVisitasDoTalhao } from '@/api/recursos'
import type { Visita } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { useCrudDialogs } from '@/lib/useCrudDialogs'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyMedia, EmptyTitle, EmptyDescription } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Timeline } from '@/components/ui/timeline'
import { VisitaFormDialog } from './VisitaFormDialog'
import { VisitaTimelineItem } from './VisitaTimelineItem'

interface PainelVisitasProps {
  readonly talhaoId: number
}

export function PainelVisitas({ talhaoId }: PainelVisitasProps) {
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

  const [busca, setBusca] = useState('')

  const visitasDoTalhao = useMemo(
    () =>
      (visitas.data ?? [])
        .slice()
        .sort((a, b) => `${b.date}${b.horaInicio}`.localeCompare(`${a.date}${a.horaInicio}`)),
    [visitas.data],
  )

  const visitasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return visitasDoTalhao
    return visitasDoTalhao.filter((v) =>
      `${v.title} ${v.atividades} ${v.proximasEtapas} ${v.date}`.toLowerCase().includes(termo),
    )
  }, [visitasDoTalhao, busca])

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
    } catch (error) {
      setErroFinalizar(
        error instanceof ApiError ? error.message : 'Não foi possível finalizar a visita.',
      )
    } finally {
      setFinalizando(false)
    }
  }

  let listaOuEstado: ReactNode
  if (visitas.isPending) {
    listaOuEstado = (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    )
  } else if (visitasFiltradas.length === 0) {
    listaOuEstado = (
      <Empty>
        <EmptyContent>
          <EmptyMedia>
            <Search className="size-6" aria-hidden />
          </EmptyMedia>
          <EmptyTitle className="text-sm">
            {busca ? 'Nenhuma visita encontrada' : 'Nenhuma visita registrada'}
          </EmptyTitle>
          <EmptyDescription>
            {busca
              ? 'Ajuste a busca ou limpe o filtro.'
              : 'Diagnóstico, fotos e recomendações de campo entram aqui.'}
          </EmptyDescription>
        </EmptyContent>
      </Empty>
    )
  } else {
    listaOuEstado = (
      <Timeline>
        {visitasFiltradas.map((v) => (
          <VisitaTimelineItem
            key={v.id}
            visita={v}
            aoAbrir={() => abrirEditar(v)}
            aoFinalizar={() => setFinalizarAlvo(v)}
            aoExcluir={() => abrirExclusao(v)}
          />
        ))}
      </Timeline>
    )
  }

  return (
    <Card>
      <CardHeader className="mb-3 flex-wrap items-start">
        <CardTitle>
          Visitas técnicas
          {!visitas.isPending && (
            <span className="text-muted-foreground ml-1.5 font-normal">
              ({visitasDoTalhao.length})
            </span>
          )}
        </CardTitle>
        <div className="text-right">
          <Button size="sm" disabled={!cicloAtivoId} onClick={abrirCriar}>
            <Plus aria-hidden />
            Registrar visita
          </Button>
          {!cicloAtivoId && !ciclos.isPending && (
            <p className="text-muted-foreground mt-1.5 text-xs">
              Inicie um ciclo de safra antes de registrar uma visita.
            </p>
          )}
        </div>
      </CardHeader>

      {visitasDoTalhao.length > 0 && (
        <div className="relative mb-4 max-w-sm">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden
          />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por título, atividade ou data..."
            className="pl-9"
            aria-label="Buscar visitas"
          />
        </div>
      )}

      {listaOuEstado}

      <VisitaFormDialog
        aberto={formAberto}
        aoMudarAberto={aoMudarFormAberto}
        visita={itemForm}
        fieldId={talhaoId}
        aoSalvar={() => {}}
      />

      <ConfirmacaoExclusao
        aberto={!!itemExclusao}
        aoMudarAberto={aoMudarExclusaoAberta}
        titulo="Excluir visita"
        descricao={
          <>
            Deseja realmente excluir <strong>{itemExclusao?.title}</strong>? Esta ação não pode
            ser desfeita.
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
            Encerrar <strong>{finalizarAlvo?.title}</strong>? A hora de término será registrada
            automaticamente.
          </>
        }
        aoConfirmar={confirmarFinalizar}
        excluindo={finalizando}
        erro={erroFinalizar}
        rotuloConfirmar="Finalizar"
        varianteConfirmar="primary"
      />
    </Card>
  )
}
