import L from 'leaflet'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'

/*
 * Corrige o ícone padrão do marcador sob bundler. Módulo de efeito colateral:
 * quem renderiza <Marker> importa './iconeLeaflet' e nada mais.
 *
 * Por que existe como módulo separado, e não dentro de um dos componentes:
 * mais de um componente desta feature desenha marcador (o picker do diálogo e
 * a prévia do card). Com o fix morando dentro de um deles, renderizar só o
 * outro traz de volta o ícone quebrado -- exatamente o bug que apareceu em
 * teste manual. Centralizado aqui, a correção vale para qualquer mapa novo.
 *
 * O problema em si: sob Vite, o Icon.Default não consegue autodetectar o
 * caminho das imagens (o CSS resolvia isso sozinho no CDN puro, mas o JS usa
 * heurística própria que o bundler quebra ao reescrever/hashear assets).
 * mergeOptions sozinho NÃO resolve: o _getIconUrl herdado continua rodando a
 * autodetecção e PREFIXA o imagePath detectado na frente do iconUrl que já é
 * absoluto, gerando URL duplicada ".../images//node_modules/.../images/
 * marker-icon-2x.png" (404 real). Apagar o método herdado força o Icon a usar
 * apenas as options passadas. Vale para leaflet 1.9.x (a API muda na 2.0,
 * ainda alpha, que não é a usada aqui); _getIconUrl é interno e não aparece
 * no .d.ts público, daí o ts-expect-error.
 */
// @ts-expect-error -- _getIconUrl é interno, sem tipo público no leaflet
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl })
