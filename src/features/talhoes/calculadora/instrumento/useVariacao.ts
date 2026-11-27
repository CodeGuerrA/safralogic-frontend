import { useEffect, useRef, useState } from 'react'
import { formatarDecimal } from '@/lib/formatadores'
import type { LeituraVisor } from './tiposDoVisor'

export interface Variacao {
  texto: string
  subiu: boolean
}

function numero(valor: LeituraVisor['valor']): number | null {
  if (valor === null || valor === undefined || valor === '') return null
  const convertido = Number(valor)
  return Number.isNaN(convertido) ? null : convertido
}

function casasDecimais(valor: LeituraVisor['valor']): number {
  return String(valor ?? '').split('.')[1]?.length ?? 0
}

/**
 * Chip de variação: quanto o número principal mudou desde o último cálculo.
 * Some sozinho depois de 1,5 s; é a resposta ao que o agrônomo acabou de mexer.
 */
export function useVariacao(valor: LeituraVisor['valor']) {
  const anterior = useRef<number | null>(null)
  const [variacao, setVariacao] = useState<Variacao | null>(null)

  useEffect(() => {
    const atual = numero(valor)
    const antes = anterior.current
    anterior.current = atual
    if (atual === null || antes === null || atual === antes) return
    const casas = casasDecimais(valor)
    const diferenca = atual - antes
    const texto = `${diferenca > 0 ? '+' : '−'}${formatarDecimal(Math.abs(diferenca).toFixed(casas))}`
    setVariacao({ texto, subiu: diferenca > 0 })
    const temporizador = setTimeout(() => setVariacao(null), 1500)
    return () => clearTimeout(temporizador)
  }, [valor])

  return variacao
}

/** Desliza 4 px na direção da mudança; sem movimento, só a opacidade troca. */
export function deslocamentoDaTroca(semMovimento: boolean | null, variacao: Variacao | null) {
  if (semMovimento) return 0
  return variacao?.subiu === false ? -4 : 4
}
