import { situacaoDasEscolhas } from './situacaoDasEscolhas'
import { useEffect, useRef } from 'react'
import { useAssistente } from './useAssistente'
import { BalaoMensagem } from './BalaoMensagem'
import { SugestoesIniciais } from './SugestoesIniciais'

export function ListaMensagens() {
  const { mensagens, enviando } = useAssistente()
  const fimRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const grudadoRef = useRef(true)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    function aoRolar() {
      if (!container) return
      const distanciaDoFim = container.scrollHeight - container.scrollTop - container.clientHeight
      grudadoRef.current = distanciaDoFim < 48
    }
    container.addEventListener('scroll', aoRolar, { passive: true })
    return () => container.removeEventListener('scroll', aoRolar)
  }, [])

  useEffect(() => {
    if (grudadoRef.current) fimRef.current?.scrollIntoView({ block: 'end' })
  }, [mensagens])

  const ultimaMensagem = mensagens.at(-1)
  const digitando =
    enviando &&
    ultimaMensagem?.papel === 'assistente' &&
    !ultimaMensagem.texto &&
    ultimaMensagem.ferramentas.length === 0 &&
    !ultimaMensagem.acao

  return (
    <div ref={containerRef} role="log" className="relative flex-1 space-y-5 overflow-y-auto px-4 py-4">
      {mensagens.length === 0 ? (
        <div className="flex flex-col items-center gap-4 px-2 py-6 text-center">
          <h2 className="text-destaque text-foreground font-semibold text-balance">
            Como posso ajudar na sua safra?
          </h2>
          <p className="text-muted-foreground max-w-xs text-sm">
            Pergunte sobre seus produtores, fazendas, talhões ou operações.
          </p>
          <SugestoesIniciais />
        </div>
      ) : (
        mensagens.map((m, indice) => {
          const ehUltima = indice === mensagens.length - 1
          const pergunta = mensagens[indice - 1]
          return (
            <BalaoMensagem
              key={m.id}
              mensagem={m}
              ultima={ehUltima}
              situacaoEscolhas={m.escolhas?.length ? situacaoDasEscolhas(mensagens, indice, enviando) : undefined}
              escrevendo={ehUltima && enviando}
              podeGerarDeNovo={
                ehUltima &&
                !enviando &&
                !m.acao &&
                !m.tarefaEmEspera &&
                pergunta?.papel === 'usuario' &&
                !pergunta.anexo
              }
            />
          )
        })
      )}

      {digitando && (
        <div role="status" aria-live="polite" className="flex items-center px-1">
          <span className="bg-muted flex items-center gap-1 rounded-full px-3 py-2">
            <span className="bg-muted-foreground/50 size-1.5 animate-pulse rounded-full [animation-delay:-0.3s]" />
            <span className="bg-muted-foreground/50 size-1.5 animate-pulse rounded-full [animation-delay:-0.15s]" />
            <span className="bg-muted-foreground/50 size-1.5 animate-pulse rounded-full" />
          </span>
          <span className="sr-only">Pensando...</span>
        </div>
      )}

      <div ref={fimRef} />
    </div>
  )
}
