import { lazy, Suspense } from 'react'
import type { Fazenda, Talhao } from '@/api/tipos'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Skeleton } from '@/components/ui/skeleton'
import { usePontoDoTalhaoForm } from './usePontoDoTalhaoForm'

/* Leaflet só desce quando o diálogo abre. */
const LocalizacaoMapaPicker = lazy(() =>
  import('@/features/fazendas/LocalizacaoMapaPicker').then((m) => ({
    default: m.LocalizacaoMapaPicker,
  })),
)

interface PontoDoTalhaoDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly talhao: Talhao
  /** Centra o mapa na fazenda quando o talhão ainda não tem ponto. */
  readonly fazenda?: Fazenda
  readonly aoSalvar: (talhao: Talhao) => void
}

/** Marca o ponto do talhão no mapa: dele o satélite lê o vigor da lavoura. */
export function PontoDoTalhaoDialog({
  aberto,
  aoMudarAberto,
  talhao,
  fazenda,
  aoSalvar,
}: PontoDoTalhaoDialogProps) {
  const {
    latitude,
    longitude,
    definirCoordenada,
    definirLatitude,
    definirLongitude,
    salvar,
    salvando,
    erroApi,
    alterado,
  } = usePontoDoTalhaoForm(talhao, aberto, (resultado) => {
    aoMudarAberto(false)
    aoSalvar(resultado)
  })

  const centro: [number, number] | undefined =
    fazenda?.latitude != null && fazenda.longitude != null
      ? [fazenda.latitude, fazenda.longitude]
      : undefined

  const fazendaSemLocalizacao = centro === undefined && talhao.latitude == null

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo="Marcar o ponto do talhão"
      descricao="Toque no mapa dentro do talhão, de preferência no meio dele, longe de estrada e de mata. O satélite lê o vigor da lavoura nesse ponto."
      rotuloPrincipal="Salvar ponto"
      aoEnviar={() => void salvar()}
      enviando={salvando}
      erro={erroApi}
      alterado={alterado}
      oQueSePerde="o ponto"
    >
      {fazendaSemLocalizacao && (
        <p className="text-sm text-muted-foreground">
          Fazenda sem localização: procure o talhão no mapa.
        </p>
      )}
      <Suspense fallback={<Skeleton className="rounded-controle h-72 w-full" />}>
        <LocalizacaoMapaPicker
          latitude={latitude}
          longitude={longitude}
          estadoUf={fazenda?.state ?? null}
          centroInicial={centro}
          usarPosicaoDoAparelho={false}
          rotuloAcessivel="Mapa para marcar o ponto do talhão. Arraste o pino ou clique no mapa para posicioná-lo."
          aoMudarCoordenada={definirCoordenada}
        />
      </Suspense>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="ponto-latitude">Latitude</Label>
          <Input
            id="ponto-latitude"
            type="number"
            step="any"
            min={-90}
            max={90}
            value={latitude ?? ''}
            onChange={(e) => {
              const valor = e.target.valueAsNumber
              definirLatitude(Number.isNaN(valor) ? null : valor)
            }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ponto-longitude">Longitude</Label>
          <Input
            id="ponto-longitude"
            type="number"
            step="any"
            min={-180}
            max={180}
            value={longitude ?? ''}
            onChange={(e) => {
              const valor = e.target.valueAsNumber
              definirLongitude(Number.isNaN(valor) ? null : valor)
            }}
          />
        </div>
      </div>
    </ModalPadrao>
  )
}
