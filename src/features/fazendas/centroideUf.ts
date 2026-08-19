// Centroides aproximados por UF — usados SOMENTE como câmera inicial do mapa
// quando a fazenda ainda não tem coordenada própria. Nunca são salvos como
// localização: só o pino movido pelo usuário é persistido. Portado de
// property-detail-location.js (versão vanilla), mesmos valores.
const UF_CENTROIDS: Record<string, [number, number]> = {
  AC: [-9.0238, -70.812], AL: [-9.5713, -36.782], AP: [1.4148, -51.7754],
  AM: [-3.4168, -65.8561], BA: [-12.5797, -41.7007], CE: [-5.4984, -39.3206],
  DF: [-15.7998, -47.8645], ES: [-19.1834, -40.3089], GO: [-15.827, -49.8362],
  MA: [-4.9609, -45.2744], MT: [-12.6819, -56.9211], MS: [-20.7722, -54.7852],
  MG: [-18.5122, -44.555], PA: [-3.9014, -52.4788], PB: [-7.24, -36.782],
  PR: [-24.8932, -51.4386], PE: [-8.8137, -36.9541], PI: [-7.7183, -42.7289],
  RJ: [-22.2469, -42.5165], RN: [-5.4026, -36.9541], RS: [-30.0346, -51.2177],
  RO: [-10.9472, -62.8182], RR: [1.9981, -61.33], SC: [-27.2423, -50.2189],
  SP: [-22.19, -48.79], SE: [-10.5741, -37.3857], TO: [-10.1753, -48.2982],
}
const CENTRO_BRASIL: [number, number] = [-14.235, -51.9253]

export const ZOOM_POI = 18

/*
 * Zoom da prévia no card, deliberadamente mais afastado que o ZOOM_POI usado
 * no picker: lá o usuário posiciona o pino e precisa de precisão, aqui ele só
 * confere ONDE a fazenda está.
 *
 * O valor vem de medição, não de gosto. Baixando tiles do OSM em zooms
 * diferentes sobre coordenada rural (que numa fazenda é a regra, não a
 * exceção): z18 devolve de 103 bytes a 4 KB -- 103 bytes é PNG vazio, sem uma
 * linha sequer, que foi exatamente como a prévia apareceu em teste real. z14
 * devolve de 6,5 KB a 29 KB nas mesmas coordenadas: estradas, rios e contexto
 * da região. z13 traz ainda mais conteúdo mas afasta a ponto de parecer "a
 * região" e não "a fazenda"; z15 cai para 3,3 KB no pior caso, perto demais do
 * vazio. 14 é onde a prévia ainda tem o que mostrar em área rural sem perder
 * a noção de lugar.
 */
export const ZOOM_PREVIEW = 14

const ZOOM_ESTADO = 6
const ZOOM_PAIS = 4

export interface CentroInicial {
  centro: [number, number]
  zoom: number
  temLocalizacao: boolean
}

export function resolverCentroInicial(
  latitude: number | null,
  longitude: number | null,
  estadoUf: string | null,
): CentroInicial {
  if (latitude !== null && longitude !== null) {
    return { centro: [latitude, longitude], zoom: ZOOM_POI, temLocalizacao: true }
  }
  const centroide = estadoUf ? UF_CENTROIDS[estadoUf.toUpperCase()] : undefined
  if (centroide) {
    return { centro: centroide, zoom: ZOOM_ESTADO, temLocalizacao: false }
  }
  return { centro: CENTRO_BRASIL, zoom: ZOOM_PAIS, temLocalizacao: false }
}
