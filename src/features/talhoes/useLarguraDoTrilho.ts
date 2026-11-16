import { useEffect, useState } from 'react'

/*
 * A última largura medida do trilho. O trilho tem altura própria (uma faixa de marcas a
 * mais quando a largura aperta) e ela depende da largura, que só se sabe depois de
 * pintar. Sem palpite, o primeiro quadro usava 320 px, nascia com duas faixas (120 px) e
 * encolhia para uma (80 px) no quadro seguinte, empurrando a caixa das abas 40 px para
 * cima (CLS 0,08 a 1440 px). O esqueleto da própria linha mede a largura enquanto a
 * ficha carrega; a linha pronta já nasce com ela.
 */
let larguraConhecida = 320

/*
 * Mede o trilho quando ele aparece. Ref de callback, não useRef: enquanto carrega o
 * trilho ainda não existe, e um efeito que só roda na montagem nunca o mediria (a
 * largura ficava presa em 320 px e as marcas, espremidas à esquerda).
 */
export function useLarguraDoTrilho() {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const [largura, setLargura] = useState(() => larguraConhecida)
  useEffect(() => {
    if (!el) return
    const medir = () => {
      if (el.clientWidth <= 0) return
      larguraConhecida = el.clientWidth
      setLargura(el.clientWidth)
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    return () => observador.disconnect()
  }, [el])
  return { ref: setEl, largura }
}
