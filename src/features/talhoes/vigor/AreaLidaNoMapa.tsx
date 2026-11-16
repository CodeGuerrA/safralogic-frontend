import 'leaflet/dist/leaflet.css'
import { MapContainer, Marker, Rectangle, TileLayer } from 'react-leaflet'
import type { LatLngBoundsLiteral } from 'leaflet'
import '@/features/fazendas/iconeLeaflet'
import type { AreaLidaVigor } from '@/api/tipos'

interface AreaLidaNoMapaProps {
  readonly area: AreaLidaVigor
  readonly latitude: number
  readonly longitude: number
}

/**
 * Mostra o quadrado que o satélite leu em volta do ponto do talhão. Só desenha: os limites vêm do servidor
 * (a conta do quadrado é uma só, no backend). Mapa sem interação, como a prévia da fazenda: arrastar ou
 * dar zoom aqui só roubaria a rolagem da página. As props do MapContainer são imutáveis depois de montar
 * (doc do react-leaflet), por isso a `key` pelos limites: ponto ou tamanho novo remonta o mapa já enquadrado.
 * A atribuição do OpenStreetMap (licença ODbL) vem numa linha própria do painel, logo abaixo do mapa: o
 * controle do Leaflet tem links de 14 px, abaixo do alvo de toque de 44 px.
 */
export default function AreaLidaNoMapa({ area, latitude, longitude }: AreaLidaNoMapaProps) {
  const limites: LatLngBoundsLiteral = [
    [area.south, area.west],
    [area.north, area.east],
  ]
  return (
    <MapContainer
      key={`${area.south},${area.west},${area.north},${area.east}`}
      bounds={limites}
      boundsOptions={{ padding: [48, 48] }}
      className="h-full w-full"
      dragging={false}
      zoomControl={false}
      attributionControl={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      touchZoom={false}
      boxZoom={false}
      keyboard={false}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        maxZoom={19}
        // O app manda no-referrer (index.html) e o OpenStreetMap bloqueia (403) tile sem Referer. Só a origem,
        // nunca o caminho: a URL da ficha leva o id do talhão.
        referrerPolicy="origin"
      />
      <Rectangle
        bounds={limites}
        pathOptions={{ className: 'vigor-quadrado', weight: 2, fillOpacity: 0.12 }}
      />
      <Marker position={[latitude, longitude]} keyboard={false} interactive={false} />
    </MapContainer>
  )
}
