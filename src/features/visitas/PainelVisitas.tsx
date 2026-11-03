import { useMemo, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ClipboardList, Search, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import {
  excluirVisita,
  finalizarVisita,
  listarCiclosDoTalhao,
  listarVisitasDoTalhao,
} from '@/api/recursos'
import type { Visita } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { useCrudDialogs } from '@/lib/useCrudDialogs'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { Button } from '@/components/ui/button'
import { Aviso } from '@/components/Aviso'
import { EstadoErro } from '@/components/EstadoErro'
import { BotaoDaSecao, Secao, type AcaoDaSecao } from '@/components/Secao'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Timeline } from '@/components/ui/timeline'
import { useMoldura } from '@/components/ui/superficie'
import { cn } from '@/lib/utils'
import { VisitaFormDialog } from './VisitaFormDialog'
import { VisitaTimelineItem } from './VisitaTimelineItem'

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
  const moldura = useMoldura()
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
        .sort((a, b) =>
          `${b.date}${b.horaInicio}`.localeCompare(`${a.date}${a.horaInicio}`),
        ),
    [visitas.data],
  )

  const visitasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return visitasDoTalhao
    return visitasDoTalhao.filter((v) =>
      `${v.title} ${v.atividades} ${v.proximasEtapas} ${v.date}`
        .toLowerCase()
        .includes(termo),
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

  let listaOuEstado: ReactNode
  if (visitas.isError) {
    listaOuEstado = (
      <EstadoErro
        titulo="Não deu para carregar as visitas"
        erro={visitas.error}
        aoTentarDeNovo={() => void visitas.refetch()}
      />
    )
  } else if (visitas.isPending) {
    listaOuEstado = (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    )
  } else if (busca && visitasFiltradas.length === 0) {
    listaOuEstado = (
      <Aviso
        icone={SearchX}
        titulo={`Nada encontrado para “${busca}”`}
        texto="Busque pelo título, por uma atividade ou pela data."
        acao={
          <Button variant="secondary" onClick={() => setBusca('')}>
            Limpar busca
          </Button>
        }
      />
    )
  } else if (visitasFiltradas.length === 0) {
    listaOuEstado = (
      <Aviso
        icone={ClipboardList}
        titulo="Nenhuma visita registrada"
        texto="Diagnóstico, fotos e recomendações de campo entram aqui."
      />
    )
  } else {
    listaOuEstado = (
      <div className={cn(moldura, moldura && 'p-5')}>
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
      </div>
    )
  }

  const semCiclo = !cicloAtivoId && !ciclos.isPending

  const registrar: AcaoDaSecao = {
    rotulo: 'Registrar visita',
    aoClicar: abrirCriar,
    desabilitada: !cicloAtivoId,
    principal: emAba,
  }
  const comBusca = visitasDoTalhao.length > 0

  // Na aba, o botão vai para a linha da busca: uma faixa de controles só.
  return (
    <Secao
      titulo="Visitas técnicas"
      tituloOculto={emAba}
      contagem={visitas.isPending ? undefined : visitasDoTalhao.length}
      acao={emAba && comBusca ? undefined : registrar}
    >
      {semCiclo && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-corpo text-muted-foreground">
            Inicie a safra do talhão antes de registrar uma visita.
          </p>
          {aoIrParaSafras && (
            <Button variant="secondary" size="sm" onClick={aoIrParaSafras}>
              Ir para Safras
            </Button>
          )}
        </div>
      )}

      {comBusca && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:max-w-sm">
            <Search
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden
            />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              type="search"
              placeholder="Buscar por título, atividade ou data"
              className="text-corpo rounded-controle pl-10"
              aria-label="Buscar visitas"
            />
          </div>
          {emAba && (
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <BotaoDaSecao acao={registrar} />
            </div>
          )}
        </div>
      )}

      {listaOuEstado}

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
