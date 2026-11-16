import { useEffect, useState } from 'react'

/** Largura de partida do trilho quando ninguém mediu uma antes (celular pequeno). */
const LARGURA_DE_PARTIDA = 320

/*
 * Mede o trilho quando ele aparece. Ref de callback, não useRef: enquanto carrega o
 * trilho ainda não existe, e um efeito que só roda na montagem nunca o mediria (a
 * largura ficava presa em 320 px e as marcas, espremidas à esquerda).
 *
 * O trilho tem altura própria (uma faixa de marcas a mais quando a largura aperta) e ela
 * depende da largura, que só se sabe depois de pintar. Sem palpite, o primeiro quadro
 * usava 320 px, nascia com duas faixas (120 px) e encolhia para uma (80 px) no quadro
 * seguinte, empurrando a caixa das abas 40 px para cima (CLS 0,08 a 1440 px). Por isso
 * quem monta a linha pode passar a última largura medida (`larguraInicial`) e ser avisado
 * a cada medida (`aoMedir`): o esqueleto avisa e a ficha pronta já nasce com ela. O
 * palpite é argumento, não estado global.
 */
export function useLarguraDoTrilho(
  larguraInicial: number = LARGURA_DE_PARTIDA,
  aoMedir?: (largura: number) => void,
) {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const [largura, setLargura] = useState(larguraInicial)
  useEffect(() => {
    if (!el) return
    const medir = () => {
      if (el.clientWidth <= 0) return
      setLargura(el.clientWidth)
      aoMedir?.(el.clientWidth)
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    return () => observador.disconnect()
  }, [el, aoMedir])
  return { ref: setEl, largura }
}
