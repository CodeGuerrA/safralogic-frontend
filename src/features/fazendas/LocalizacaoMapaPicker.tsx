import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet'
import type L from 'leaflet'
import './iconeLeaflet'
import { resolverCentroInicial } from './centroideUf'

/** Zoom que enxerga um talhão e as estradas ao redor. */
const ZOOM_TALHAO = 15

interface LocalizacaoMapaPickerProps {
  readonly latitude: number | null
  readonly longitude: number | null
  readonly estadoUf: string | null
  readonly aoMudarCoordenada: (lat: number, lon: number) => void
  /**
   * Onde centrar o mapa enquanto não há coordenada (a fazenda, ao marcar o talhão). Com ele o
   * mapa não pede a posição do aparelho: quem marca o talhão do escritório não está nele.
   */
  readonly centroInicial?: readonly [number, number]
  /**
   * Se, sem coordenada, o mapa pode pedir a posição do aparelho. Padrão: sim (cadastro da fazenda).
   * Ao marcar o talhão é falso: quem marca do escritório não está nele, e o pino viria no lugar errado.
   */
  readonly usarPosicaoDoAparelho?: boolean
  /** Texto para o leitor de tela; o padrão fala da fazenda. */
  readonly rotuloAcessivel?: string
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
  centroInicial,
  usarPosicaoDoAparelho = true,
  rotuloAcessivel = 'Mapa para marcar a localização da fazenda. Arraste o pino ou clique no mapa para posicioná-lo.',
}: LocalizacaoMapaPickerProps) {
  const resolvido = resolverCentroInicial(latitude, longitude, estadoUf)
  const temReferencia = !resolvido.temLocalizacao && centroInicial !== undefined
  const centro: [number, number] = temReferencia ? [centroInicial[0], centroInicial[1]] : resolvido.centro
  const zoom = temReferencia ? ZOOM_TALHAO : resolvido.zoom
  // Com referência (a fazenda), não adivinha pela posição do aparelho.
  const temLocalizacao = resolvido.temLocalizacao || temReferencia
  const tentouGeolocalizacao = useRef(false)

  useEffect(() => {
    if (!usarPosicaoDoAparelho || temLocalizacao || tentouGeolocalizacao.current || !navigator.geolocation)
      return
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
      aria-label={rotuloAcessivel}
    >
      <MapContainer center={centro} zoom={zoom} className="h-full w-full">
        {/*
          Camada: OpenStreetMap (decisão de 16/11/2026). O satélite do Esri World Imagery não entra:
          não achei texto da Esri que permita o uso anônimo (sem chave) por app de terceiros; as
          fontes (community.esri.com, leaflet-providers issue 204) dizem que exige conta ArcGIS ou
          chave, e conta/chave só o Carlos cria. Se criar, a troca é só a URL e a atribuição.
        */}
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
