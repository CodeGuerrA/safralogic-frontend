import 'leaflet/dist/leaflet.css'
import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet'
import './iconeLeaflet'
import { ZOOM_PREVIEW } from './centroideUf'

interface LocalizacaoPreviewProps {
  readonly latitude: number
  readonly longitude: number
}

/*
 * Fora children, as props do MapContainer são imutáveis: mudar center/zoom
 * depois da montagem não faz nada (doc oficial, api-map). Como o diálogo não
 * desmonta o card ao salvar, sem isto a prévia congelaria na primeira
 * coordenada e mostraria o pino no lugar errado depois de editar. setView via
 * useMap recentraliza sem remontar o mapa (key= remontaria e recarregaria os
 * tiles, piscando à toa).
 */
function CentralizaEm({ latitude, longitude }: LocalizacaoPreviewProps) {
  const map = useMap()

  useEffect(() => {
    map.setView([latitude, longitude], ZOOM_PREVIEW)
  }, [map, latitude, longitude])

  return null
}

/**
 * Prévia só-leitura da coordenada salva, para o card da página. Toda interação
 * do Leaflet fica desligada — quem quer mexer no pino usa o diálogo de edição,
 * então arrastar/dar zoom aqui só roubaria o scroll da página sem levar a
 * lugar nenhum. Por isso também `role="img"`: para leitor de tela isto é uma
 * figura, não um controle.
 */
export function LocalizacaoPreview({ latitude, longitude }: LocalizacaoPreviewProps) {
  return (
    <div
      className="border-border rounded-controle h-44 w-full overflow-hidden border sm:h-80"
      role="img"
      aria-label={`Prévia da localização da fazenda no mapa: latitude ${latitude.toFixed(6)}, longitude ${longitude.toFixed(6)}.`}
    >
      <MapContainer
        center={[latitude, longitude]}
        zoom={ZOOM_PREVIEW}
        className="h-full w-full"
        dragging={false}
        zoomControl={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        touchZoom={false}
        boxZoom={false}
        keyboard={false}
      >
        {/*
         * Atribuição mantida de propósito, ao contrário da versão vanilla: a
         * licença ODbL do OpenStreetMap exige o crédito visível em quem exibe
         * os tiles, e a prévia exibe.
         */}
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          maxZoom={19}
        />
        <Marker position={[latitude, longitude]} />
        <CentralizaEm latitude={latitude} longitude={longitude} />
      </MapContainer>
    </div>
  )
}
