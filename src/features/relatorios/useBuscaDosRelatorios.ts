import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TAMANHO_MAXIMO_DA_BUSCA } from '@/features/relatorios/data/relatorios'

/** Pausa depois da última tecla antes de perguntar ao servidor: uma pergunta por texto, não por letra. */
const ESPERA_DA_BUSCA_MS = 300

/**
 * Busca do histórico de relatórios. `texto` é o que está no campo (muda a cada tecla); `q` é o texto
 * já enviado ao servidor, guardado na URL (?q=) para sobreviver a recarregar e voltar. `limpar` zera
 * os dois na hora, sem esperar a pausa. Outro `q` apaga `?pagina=` no mesmo `setParams`: busca nova
 * recomeça pela primeira página, sem passo intermediário com a página antiga.
 */
export function useBuscaDosRelatorios() {
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') ?? '').slice(0, TAMANHO_MAXIMO_DA_BUSCA)
  const [texto, setTexto] = useState(q)
  const qAtual = useRef(q)
  qAtual.current = q

  function gravar(novo: string) {
    setParams(
      (anterior) => {
        const proximo = new URLSearchParams(anterior)
        if (novo) proximo.set('q', novo)
        else proximo.delete('q')
        proximo.delete('pagina')
        return proximo
      },
      { replace: true },
    )
  }

  useEffect(() => {
    const novo = texto.trim()
    if (novo === qAtual.current) return
    const espera = setTimeout(() => gravar(novo), ESPERA_DA_BUSCA_MS)
    return () => clearTimeout(espera)
    // `gravar` só usa setParams, estável o bastante: a pausa recomeça a cada tecla, não a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto])

  function limpar() {
    setTexto('')
    gravar('')
  }

  return { texto, setTexto, q, limpar }
}
