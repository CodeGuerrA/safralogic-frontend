import { useCallback, useEffect, useRef, useState } from 'react'

/** Quanto tempo o botão mostra "Copiado" antes de voltar a "Copiar". */
export const TEMPO_DO_COPIADO_MS = 2000

export type SituacaoDaCopia = 'ocioso' | 'copiado' | 'falhou'

/**
 * Copia `texto` para a área de transferência e devolve a situação por 2 s, para o botão
 * trocar o rótulo e o leitor de tela anunciar o resultado. Sem permissão ou fora de contexto
 * seguro (`navigator.clipboard` ausente), a situação é `falhou`, nunca um erro solto.
 */
export function useCopiar(texto: string) {
  const [situacao, definirSituacao] = useState<SituacaoDaCopia>('ocioso')
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(temporizador.current), [])

  const copiar = useCallback(async () => {
    clearTimeout(temporizador.current)
    try {
      await navigator.clipboard.writeText(texto)
      definirSituacao('copiado')
    } catch {
      definirSituacao('falhou')
    }
    temporizador.current = setTimeout(() => definirSituacao('ocioso'), TEMPO_DO_COPIADO_MS)
  }, [texto])

  return { situacao, copiar }
}
