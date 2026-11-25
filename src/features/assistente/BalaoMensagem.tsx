import { memo, useId, useMemo } from 'react'
import { Paperclip } from 'lucide-react'
import type { TarefaEmEspera } from '@/api/assistente'
import { agruparFerramentas } from './agruparFerramentas'
import { BarraAcoesResposta } from './BarraAcoesResposta'
import { CartaoAcao } from './CartaoAcao'
import { CartaoFerramenta } from './CartaoFerramenta'
import { CartaoTarefaEmEspera } from './CartaoTarefaEmEspera'
import { EscolhasMensagem } from './EscolhasMensagem'
import { MarkdownMensagem } from './MarkdownMensagem'
import type { SituacaoEscolhas } from './situacaoDasEscolhas'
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
  /** Última mensagem da conversa (a barra de ações e "Gerar de novo" dependem disso). */
  ultima?: boolean
  /** Em que pé está a pergunta de escolha; sem ela, vale a regra simples: aberta só na última. */
  situacaoEscolhas?: SituacaoEscolhas
  /** Esta resposta está chegando agora: o Markdown é fechado a cada token e a barra de ações espera. */
  escrevendo?: boolean
  /** Só na última resposta pronta, e só se a pergunta dela pode ser reenviada (sem anexo). */
  podeGerarDeNovo?: boolean
}

/**
 * Memoizado: o reducer só cria um objeto `MensagemChat` novo pra mensagem
 * que está mudando (ver `atualizarMensagem` em conversaReducer.ts) — as
 * demais mantêm a mesma referência entre renders, então o memo pula o
 * re-render (e o re-parse de markdown) de toda mensagem que não é a atual.
 */
export const BalaoMensagem = memo(function BalaoMensagem({
  mensagem,
  ultima = false,
  situacaoEscolhas,
  escrevendo = false,
  podeGerarDeNovo = false,
}: BalaoMensagemProps) {
  const { gerarDeNovo } = useAcoesAssistente()
  const idPergunta = useId()
  const ehUsuario = mensagem.papel === 'usuario'
  // O estado guarda o log fiel de cada chamada; a exibição resume por
  // ferramenta. Recalcular a cada token do streaming seria desperdício.
  const ferramentas = useMemo(
    () => agruparFerramentas(mensagem.ferramentas),
    [mensagem.ferramentas],
  )

  if (ehUsuario) {
    return (
      <div className="flex justify-end">
        <div className="bg-primary text-primary-foreground max-w-[85%] rounded-2xl px-3.5 py-2.5">
          {mensagem.anexo && (
            <p className="mb-1.5 flex items-center gap-1.5 text-xs opacity-80">
              <Paperclip className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{mensagem.anexo.nome}</span>
            </p>
          )}
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{mensagem.texto}</p>
        </div>
      </div>
    )
  }

  // A resposta do assistente ocupa a coluna inteira, sem balão (como ChatGPT e Claude).
  const temEscolhas = (mensagem.escolhas?.length ?? 0) > 0
  return (
    <div className="text-foreground w-full min-w-0">
      {ferramentas.length > 0 && (
        <div className="mb-2 space-y-1.5">
          {ferramentas.map((ferramenta) => (
            <CartaoFerramenta key={ferramenta.nome} ferramenta={ferramenta} />
          ))}
        </div>
      )}
      {mensagem.texto && !temEscolhas && <MarkdownMensagem texto={mensagem.texto} emEscrita={escrevendo} />}
      {mensagem.acao && <CartaoAcao acao={mensagem.acao} />}
      {temEscolhas && (
        <EscolhasMensagem
          itens={mensagem.escolhas!}
          situacao={situacaoEscolhas ?? (ultima ? 'aberta' : 'encerrada')}
          idPergunta={idPergunta}
          pergunta={mensagem.texto ? <MarkdownMensagem texto={mensagem.texto} emEscrita={escrevendo} /> : null}
        />
      )}
      {mensagem.tarefaEmEspera && <TarefaEmEsperaDaMensagem tarefa={mensagem.tarefaEmEspera} />}

      {mensagem.interrompida && (
        <p className="text-muted-foreground text-meta mt-1.5">Resposta interrompida.</p>
      )}
      {mensagem.erro && <p className="text-destructive text-meta mt-1.5">{mensagem.erro}</p>}

      {/* Uma pergunta de escolha não se copia nem se gera de novo: a resposta é o toque. */}
      {mensagem.texto && !escrevendo && !temEscolhas && (
        <BarraAcoesResposta
          texto={mensagem.texto}
          aoGerarDeNovo={podeGerarDeNovo ? gerarDeNovo : undefined}
        />
      )}
    </div>
  )
})
