import { CircleCheck, MapPin, MapPinned, Pencil } from 'lucide-react'
import type { Fazenda } from '@/api/tipos'
import { Badge } from '@/components/ui/badge'
import { BotaoDaSecao, Secao } from '@/components/Secao'
import { lazy, Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { useMoldura } from '@/components/ui/moldura'
import { cn } from '@/lib/utils'

/* Leaflet (~450 KB) só desce quando a fazenda tem localização para mostrar. */
const LocalizacaoPreview = lazy(() =>
  import('./LocalizacaoPreview').then((m) => ({ default: m.LocalizacaoPreview })),
)

/** Um dado por linha, como nas fichas: rótulo à esquerda e o número com vírgula decimal. */
function Coordenada({
  rotulo,
  valor,
}: {
  readonly rotulo: string
  readonly valor: number
}) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3 py-1.5 first:pt-0 last:pb-0">
      <dt className="text-meta text-muted-foreground leading-6">{rotulo}</dt>
      <dd className="text-corpo font-medium tabular-nums">
        {valor.toLocaleString('pt-BR', {
          minimumFractionDigits: 6,
          maximumFractionDigits: 6,
        })}
      </dd>
    </div>
  )
}

interface LocalizacaoCardProps {
  readonly fazenda: Fazenda
  readonly aoEditar: () => void
  /** Na aba própria: o título fica com a aba e a ação vira a principal (verde). */
  readonly emAba?: boolean
  /**
   * A caixa que contém o card já tem o título (a faixa "Localização"): fica só a ação,
   * à direita, e o conteúdo.
   */
  readonly semTitulo?: boolean
}

/**
 * Card de localização da página de detalhe: mostra de relance se a fazenda já
 * foi localizada e onde ela fica. Editar é sempre pelo diálogo — aqui só se
 * consulta.
 */
export function LocalizacaoCard({
  fazenda,
  aoEditar,
  emAba = false,
  semTitulo = false,
}: LocalizacaoCardProps) {
  const { latitude, longitude } = fazenda
  const temLocalizacao = latitude !== null && longitude !== null
  const moldura = useMoldura()

  // Rótulo nunca é só "Editar": "Editar fazenda" também existe, e dois controles
  // com o mesmo nome deixam o leitor de tela ambíguo.
  const acao = {
    rotulo: temLocalizacao ? 'Editar localização' : 'Marcar localização',
    icone: temLocalizacao ? Pencil : MapPin,
    aoClicar: aoEditar,
    principal: emAba,
  }

  const corpo = (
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

          {/* 6 casas sempre: a largura fica estável entre uma coordenada e outra. */}
          <dl className="divide-border mt-3 divide-y">
            <Coordenada rotulo="Latitude" valor={latitude} />
            <Coordenada rotulo="Longitude" valor={longitude} />
          </dl>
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
  )

  if (semTitulo) {
    return (
      <div className="space-y-3">
        <div className="flex justify-end">
          <BotaoDaSecao acao={acao} />
        </div>
        {corpo}
      </div>
    )
  }

  return (
    <Secao titulo="Localização" tituloOculto={emAba} acao={acao}>
      {corpo}
    </Secao>
  )
}
