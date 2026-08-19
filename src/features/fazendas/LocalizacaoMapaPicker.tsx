import { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'
import { resolverCentroInicial } from './centroideUf'

/*
 * Sob bundler (Vite), o Icon.Default do Leaflet não consegue mais
 * autodetectar o caminho das imagens do marcador — o CSS delas resolvia
 * certo no CDN puro (mesma pasta do leaflet.css), mas o JS calcula esse
 * caminho por heurística própria que o bundler quebra ao reescrever/hashear
 * os assets. Import estático + mergeOptions é o fix documentado para
 * leaflet 1.9.x (a API muda na 2.0, ainda alpha, que não é o que este
 * projeto usa) — roda uma vez, no carregamento do módulo.
 */
L.Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl })

interface LocalizacaoMapaPickerProps {
  readonly latitude: number | null
  readonly longitude: number | null
  readonly estadoUf: string | null
  readonly aoMudarCoordenada: (lat: number, lon: number) => void
}

/*
 * Sempre montado dentro do MapContainer, mesmo sem coordenada nenhuma ainda
 * -- MarcadorArrastavel só existe depois que já há uma posição, então o
 * listener de clique não pode morar nela: sem este componente à parte, o
 * primeiro clique (o que cria o pino) nunca dispararia. Padrão do próprio
 * exemplo oficial do react-leaflet (LocationMarker em api-map).
 */
function CliqueParaPosicionar({
  aoMudarCoordenada,
}: {
  readonly aoMudarCoordenada: (lat: number, lon: number) => void
}) {
  useMapEvents({
    click(e) {
      aoMudarCoordenada(e.latlng.lat, e.latlng.lng)
    },
  })

  return null
}

function MarcadorArrastavel({
  posicao,
  aoMudarCoordenada,
}: {
  readonly posicao: [number, number]
  readonly aoMudarCoordenada: (lat: number, lon: number) => void
}) {
  const map = useMap()
  const marcadorRef = useRef<L.Marker>(null)

  return (
    <Marker
      position={posicao}
      draggable
      ref={marcadorRef}
      eventHandlers={{
        dragend: () => {
          const marcador = marcadorRef.current
          if (!marcador) return
          const { lat, lng } = marcador.getLatLng()
          aoMudarCoordenada(lat, lng)
          map.panTo([lat, lng])
        },
      }}
    />
  )
}

/**
 * Mapa interativo para marcar a localização da fazenda. Sem coordenada
 * salva, tenta a posição atual do dispositivo antes do centróide da UF — só
 * posiciona o pino, nunca salva sozinho (salvar exige clique explícito no
 * diálogo pai). Mesmas decisões da versão vanilla (property-detail-location.js),
 * portadas para react-leaflet.
 */
export function LocalizacaoMapaPicker({
  latitude,
  longitude,
  estadoUf,
  aoMudarCoordenada,
}: LocalizacaoMapaPickerProps) {
  const { centro, zoom, temLocalizacao } = resolverCentroInicial(latitude, longitude, estadoUf)
  const tentouGeolocalizacao = useRef(false)

  useEffect(() => {
    if (temLocalizacao || tentouGeolocalizacao.current || !navigator.geolocation) return
    tentouGeolocalizacao.current = true

    navigator.geolocation.getCurrentPosition(
      (posicao) => {
        aoMudarCoordenada(posicao.coords.latitude, posicao.coords.longitude)
      },
      () => {
        // Permissão negada, indisponível ou timeout: mantém o fallback de
        // UF/Brasil já usado no centro inicial. Negar geolocalização é
        // escolha normal do usuário — sem alarmar.
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [temLocalizacao])

  const posicaoMarcador: [number, number] | null =
    latitude !== null && longitude !== null ? [latitude, longitude] : null

  return (
    <div
      className="h-80 w-full overflow-hidden rounded-lg border"
      role="application"
      aria-label="Mapa para marcar a localização da fazenda. Arraste o pino ou clique no mapa para posicioná-lo."
    >
      <MapContainer center={centro} zoom={zoom} className="h-full w-full">
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          maxZoom={19}
        />
        <CliqueParaPosicionar aoMudarCoordenada={aoMudarCoordenada} />
        {posicaoMarcador && (
          <MarcadorArrastavel posicao={posicaoMarcador} aoMudarCoordenada={aoMudarCoordenada} />
        )}
      </MapContainer>
    </div>
  )
}
