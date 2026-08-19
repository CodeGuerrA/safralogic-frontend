import { TriangleAlert } from 'lucide-react'
import type { Fazenda } from '@/api/tipos'
import { useLocalizacaoForm } from './useLocalizacaoForm'
import { LocalizacaoMapaPicker } from './LocalizacaoMapaPicker'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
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
  } = useLocalizacaoForm(fazenda, aberto, (resultado) => {
    aoMudarAberto(false)
    aoSalvar(resultado)
  })

  return (
    <Dialog open={aberto} onOpenChange={aoMudarAberto}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Localização da fazenda</DialogTitle>
          <DialogDescription>
            Tentamos centralizar no seu local atual automaticamente. Se não for exato,
            arraste o pino, clique no mapa, ou digite a coordenada diretamente nos campos abaixo.
          </DialogDescription>
        </DialogHeader>

        {erroApi && (
          <div
            role="alert"
            className="bg-destructive-subtle text-destructive-strong ring-destructive/20 mt-2 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{erroApi}</span>
          </div>
        )}

        <LocalizacaoMapaPicker
          latitude={latitude}
          longitude={longitude}
          estadoUf={fazenda.state}
          aoMudarCoordenada={definirCoordenada}
        />

        <div className="mt-4 grid grid-cols-2 gap-4">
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

        <DialogFooter className="mt-5">
          <Button type="button" variant="secondary" onClick={() => aoMudarAberto(false)}>
            Cancelar
          </Button>
          <Button type="button" loading={salvando} onClick={() => void salvar()}>
            Salvar localização
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
