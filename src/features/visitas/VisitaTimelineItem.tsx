import { useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import { Camera } from 'lucide-react'
import { buscarFotoVisita } from '@/api/recursos'
import type { Visita } from '@/api/tipos'
import { formatarData } from '@/lib/formatadores'
import { AcoesLinha } from '@/components/AcoesLinha'
import { Badge } from '@/components/ui/badge'
import { TimelineItem, TimelineDot, TimelineTitle, TimelineMeta } from '@/components/ui/timeline'
import { LightboxFotoDialog } from './LightboxFotoDialog'
import { ROTULO_SEVERIDADE, VARIANTE_SEVERIDADE } from './aparencia'

interface VisitaTimelineItemProps {
  readonly visita: Visita
  readonly aoAbrir: () => void
  readonly aoFinalizar: () => void
  readonly aoExcluir: () => void
}

const PREVIEW_MAXIMO = 3

export function VisitaTimelineItem({
  visita,
  aoAbrir,
  aoFinalizar,
  aoExcluir,
}: VisitaTimelineItemProps) {
  const [lightboxAberto, setLightboxAberto] = useState(false)
  const [indiceLightbox, setIndiceLightbox] = useState(0)

  const fotosResolvidas = useQueries({
    queries: visita.fotos.map((chave) => ({
      queryKey: ['foto-visita', chave],
      queryFn: () => buscarFotoVisita(chave),
      staleTime: Infinity,
    })),
  })

  const intervalo =
    visita.status === 'FINALIZED' && visita.horaFim
      ? `das ${visita.horaInicio} às ${visita.horaFim}`
      : `desde as ${visita.horaInicio}, em andamento`

  return (
    <TimelineItem>
      <TimelineDot />
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          {/* Botão, e não clique no item inteiro: assim a visita abre também pelo teclado. */}
          <TimelineTitle>
            <button
              type="button"
              onClick={aoAbrir}
              className="focus-visible:ring-ring rounded-controle text-left hover:underline focus-visible:ring-2 focus-visible:outline-none max-lg:min-h-11"
            >
              {visita.title}
            </button>
          </TimelineTitle>
          <TimelineMeta className="mt-0.5 block">
            {formatarData(visita.date)}, {intervalo}
          </TimelineMeta>
        </div>
        {visita.status === 'FINALIZED' ? (
          <Badge variant="success">Finalizada</Badge>
        ) : (
          <AcoesLinha
            descricao={`visita ${visita.title}`}
            acaoExtra={{ rotulo: 'Finalizar', aoSelecionar: aoFinalizar }}
            aoExcluir={aoExcluir}
          />
        )}
      </div>

      {visita.atividades && <p className="mt-2 text-sm">{visita.atividades}</p>}
      {visita.proximasEtapas && (
        <p className="text-muted-foreground mt-1 text-sm">
          <strong className="text-foreground font-medium">Próximas etapas:</strong>{' '}
          {visita.proximasEtapas}
        </p>
      )}

      {visita.diagnosticItems.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {visita.diagnosticItems.map((item) => (
            <Badge key={item.id} variant={VARIANTE_SEVERIDADE[item.nivel]}>
              {item.name} — {ROTULO_SEVERIDADE[item.nivel]}
            </Badge>
          ))}
        </div>
      )}

      {visita.fotos.length > 0 && (
        <div className="mt-2 flex items-center gap-1.5">
          {fotosResolvidas.slice(0, PREVIEW_MAXIMO).map((resultado, idx) =>
            resultado.data ? (
              <button
                key={visita.fotos[idx]}
                type="button"
                aria-label={`Ver foto ${idx + 1} de ${visita.fotos.length}`}
                onClick={() => {
                  setIndiceLightbox(idx)
                  setLightboxAberto(true)
                }}
                className="shrink-0"
              >
                <img
                  src={resultado.data}
                  alt=""
                  className="border-border size-10 cursor-pointer rounded-md border object-cover"
                />
              </button>
            ) : (
              <div
                key={visita.fotos[idx]}
                className="bg-muted size-10 shrink-0 animate-pulse rounded-md"
              />
            ),
          )}
          <span className="text-muted-foreground flex items-center gap-1 text-xs">
            <Camera className="size-3.5" aria-hidden />
            {visita.fotos.length} foto{visita.fotos.length > 1 ? 's' : ''}
          </span>
        </div>
      )}

      <LightboxFotoDialog
        aberto={lightboxAberto}
        aoMudarAberto={setLightboxAberto}
        fotos={visita.fotos.map((chave, idx) => ({
          url: fotosResolvidas[idx]?.data ?? '',
          nome: chave.replace(/^[0-9a-f-]+-/, '') || 'foto.jpg',
        }))}
        indiceInicial={indiceLightbox}
        titulo={visita.title}
      />
    </TimelineItem>
  )
}
