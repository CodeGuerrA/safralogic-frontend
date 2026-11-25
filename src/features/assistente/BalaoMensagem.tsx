import { memo, useMemo } from 'react'
import { Paperclip } from 'lucide-react'
import type { TarefaEmEspera } from '@/api/assistente'
import { cn } from '@/lib/utils'
import { agruparFerramentas } from './agruparFerramentas'
import { CartaoAcao } from './CartaoAcao'
import { CartaoFerramenta } from './CartaoFerramenta'
import { CartaoTarefaEmEspera } from './CartaoTarefaEmEspera'
import { EscolhasMensagem } from './EscolhasMensagem'
import { MarkdownMensagem } from './MarkdownMensagem'
import type { MensagemChat } from './tipos'
import { useAcoesAssistente } from './useAcoesAssistente'
import { useAssistente } from './useAssistente'

/**
 * Ligação do cartão ao chat, à parte do balão: só ela assina o estado que muda a cada token
 * (`enviando`), então o balão memoizado continua sem re-renderizar por causa dela.
 */
function TarefaEmEsperaDaMensagem({ tarefa }: { readonly tarefa: TarefaEmEspera }) {
  const { enviando } = useAssistente()
  const { retomarTarefa, descartarTarefa } = useAcoesAssistente()
  return (
    <CartaoTarefaEmEspera
      tarefa={tarefa}
      desabilitado={enviando}
      aoRetomar={retomarTarefa}
      aoDescartar={descartarTarefa}
    />
  )
}

interface BalaoMensagemProps {
  mensagem: MensagemChat
  /** Última mensagem da conversa: só nela as escolhas ainda respondem. */
  ultima?: boolean
}

/**
 * Memoizado: o reducer só cria um objeto `MensagemChat` novo pra mensagem
 * que está mudando (ver `atualizarMensagem` em conversaReducer.ts) — as
 * demais mantêm a mesma referência entre renders, então o memo pula o
 * re-render (e o re-parse de markdown) de toda mensagem que não é a atual.
 */
export const BalaoMensagem = memo(function BalaoMensagem({ mensagem, ultima = false }: BalaoMensagemProps) {
  const ehUsuario = mensagem.papel === 'usuario'
  // O estado guarda o log fiel de cada chamada; a exibição resume por
  // ferramenta. Recalcular a cada token do streaming seria desperdício.
  const ferramentas = useMemo(
    () => agruparFerramentas(mensagem.ferramentas),
    [mensagem.ferramentas],
  )

  return (
    <div className={cn('flex', ehUsuario ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[85%] rounded-2xl px-3.5 py-2.5',
          (mensagem.acao || mensagem.tarefaEmEspera) && 'w-full max-w-[92%]',
          ehUsuario ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground',
        )}
      >
        {mensagem.anexo && (
          <p className="mb-1.5 flex items-center gap-1.5 text-xs opacity-80">
            <Paperclip className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{mensagem.anexo.nome}</span>
          </p>
        )}

        {ehUsuario ? (
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
            {mensagem.texto}
          </p>
        ) : (
          <>
            {ferramentas.length > 0 && (
              <div className="mb-2 space-y-1.5">
                {ferramentas.map((ferramenta) => (
                  <CartaoFerramenta key={ferramenta.nome} ferramenta={ferramenta} />
                ))}
              </div>
            )}
            {mensagem.texto && <MarkdownMensagem texto={mensagem.texto} />}
            {mensagem.acao && <CartaoAcao acao={mensagem.acao} />}
            {mensagem.escolhas && mensagem.escolhas.length > 0 && (
              <EscolhasMensagem itens={mensagem.escolhas} ativa={ultima} />
            )}
            {mensagem.tarefaEmEspera && <TarefaEmEsperaDaMensagem tarefa={mensagem.tarefaEmEspera} />}
          </>
        )}

        {mensagem.interrompida && (
          <p className="text-muted-foreground mt-1.5 text-xs italic">Resposta interrompida.</p>
        )}
        {mensagem.erro && <p className="text-destructive mt-1.5 text-xs">{mensagem.erro}</p>}
      </div>
    </div>
  )
})
