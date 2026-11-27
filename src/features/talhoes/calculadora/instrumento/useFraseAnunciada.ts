import { useState } from 'react'
import { formatarDecimal } from '@/lib/formatadores'
import type { LeituraVisor } from './tiposDoVisor'

/** O que o leitor de tela ouve: rótulo, valor, unidade e a nota, numa frase só. */
export function fraseParaLeitor(leitura: LeituraVisor) {
  const unidade = leitura.unidade ? ` ${leitura.unidade}` : ''
  const nota = leitura.nota ? `. ${leitura.nota}` : ''
  return `${leitura.rotulo}: ${formatarDecimal(leitura.valor)}${unidade}${nota}`
}

/**
 * A frase só muda quando o número muda de verdade: durante o recálculo ela fica
 * como estava, para o leitor de tela não repetir o mesmo valor a cada 300 ms (M5).
 * O estado se acerta na própria renderização (sem efeito), no padrão "derivar o
 * estado da prop" da documentação do React.
 */
export function useFraseAnunciada(frase: string, desatualizado: boolean) {
  const [anunciada, setAnunciada] = useState(frase)
  if (!desatualizado && anunciada !== frase) setAnunciada(frase)
  return anunciada
}
