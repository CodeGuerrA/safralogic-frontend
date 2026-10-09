import type { Fazenda } from '@/api/tipos'
import { useLocalizacaoForm } from './useLocalizacaoForm'
import { lazy, Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'

/* Leaflet só desce quando o diálogo abre. */
const LocalizacaoMapaPicker = lazy(() =>
  import('./LocalizacaoMapaPicker').then((m) => ({ default: m.LocalizacaoMapaPicker })),
)
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface LocalizacaoDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly fazenda: Fazenda
  readonly aoSalvar: (fazenda: Fazenda) => void
}

export function LocalizacaoDialog({
  aberto,
  aoMudarAberto,
  fazenda,
  aoSalvar,
}: LocalizacaoDialogProps) {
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
  } = useLocalizacaoForm(fazenda, aberto, (resultado) => {
    aoMudarAberto(false)
    aoSalvar(resultado)
  })

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo="Marcar a localização da fazenda"
      descricao="Tentamos centralizar no seu local atual. Se não for exato, arraste o pino, toque no mapa ou digite a coordenada nos campos abaixo."
      rotuloPrincipal="Salvar localização"
      aoEnviar={() => void salvar()}
      enviando={salvando}
      erro={erroApi}
      alterado={alterado}
      oQueSePerde="a localização"
    >
      <Suspense fallback={<Skeleton className="rounded-controle h-72 w-full" />}>
        <LocalizacaoMapaPicker
          latitude={latitude}
          longitude={longitude}
          estadoUf={fazenda.state}
          aoMudarCoordenada={definirCoordenada}
        />
      </Suspense>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="localizacao-latitude">Latitude</Label>
          <Input
            id="localizacao-latitude"
            type="number"
            step="any"
            min={-90}
            max={90}
            value={latitude ?? ''}
            onChange={(e) => {
              const lat = e.target.valueAsNumber
              definirLatitude(Number.isNaN(lat) ? null : lat)
            }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="localizacao-longitude">Longitude</Label>
          <Input
            id="localizacao-longitude"
            type="number"
            step="any"
            min={-180}
            max={180}
            value={longitude ?? ''}
            onChange={(e) => {
              const lon = e.target.valueAsNumber
              definirLongitude(Number.isNaN(lon) ? null : lon)
            }}
          />
        </div>
      </div>
    </ModalPadrao>
  )
}
