import { CircleCheck, MapPin, MapPinned, Pencil } from 'lucide-react'
import type { Fazenda } from '@/api/tipos'
import { Badge } from '@/components/ui/badge'
import { Secao } from '@/components/Secao'
import { lazy, Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { useMoldura } from '@/components/ui/superficie'
import { cn } from '@/lib/utils'

/* Leaflet (~450 KB) só desce quando a fazenda tem localização para mostrar. */
const LocalizacaoPreview = lazy(() =>
  import('./LocalizacaoPreview').then((m) => ({ default: m.LocalizacaoPreview })),
)

interface LocalizacaoCardProps {
  readonly fazenda: Fazenda
  readonly aoEditar: () => void
  /** Na aba própria: o título fica com a aba e a ação vira a principal (verde). */
  readonly emAba?: boolean
}

/**
 * Card de localização da página de detalhe: mostra de relance se a fazenda já
 * foi localizada e onde ela fica. Editar é sempre pelo diálogo — aqui só se
 * consulta.
 */
export function LocalizacaoCard({ fazenda, aoEditar, emAba = false }: LocalizacaoCardProps) {
  const { latitude, longitude } = fazenda
  const temLocalizacao = latitude !== null && longitude !== null
  const moldura = useMoldura()

  return (
    // Rótulo nunca é só "Editar": "Editar fazenda" também existe, e dois controles
    // com o mesmo nome deixam o leitor de tela ambíguo.
    <Secao
      titulo="Localização"
      tituloOculto={emAba}
      acao={{
        rotulo: temLocalizacao ? 'Editar localização' : 'Marcar localização',
        icone: temLocalizacao ? Pencil : MapPin,
        aoClicar: aoEditar,
        principal: emAba,
      }}
    >
      <div className={cn(moldura, moldura && 'p-4')}>
        {temLocalizacao ? (
          <>
            {/* Ícone + texto, nunca só a cor verde (WCAG 1.4.1). */}
            <Badge variant="success">
              <CircleCheck className="size-3.5" aria-hidden />
              Localização definida
            </Badge>

            <div className="mt-3">
              <Suspense fallback={<Skeleton className="rounded-controle h-40 w-full" />}>
                <LocalizacaoPreview latitude={latitude} longitude={longitude} />
              </Suspense>
            </div>

            {/*
             * 6 casas sempre: a largura fica estável entre uma coordenada e
             * outra, então o texto não "pula" ao reeditar.
             */}
            <p className="text-meta text-muted-foreground mt-2 tabular-nums">
              {latitude.toFixed(6)}, {longitude.toFixed(6)}
            </p>
          </>
        ) : (
          <div className="text-muted-foreground flex flex-col items-center justify-center px-4 py-8 text-center">
            <MapPinned className="mb-3 size-7 opacity-60" aria-hidden />
            <span className="text-corpo">
              Esta fazenda ainda não foi localizada no mapa.
            </span>
          </div>
        )}
      </div>
    </Secao>
  )
}
