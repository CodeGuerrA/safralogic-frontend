import { useState, type ReactNode } from 'react'
import { Check, Loader2 } from 'lucide-react'
import type { Escolha } from '@/api/assistente'
import type { SituacaoEscolhas } from './situacaoDasEscolhas'
import { useAcoesAssistente } from './useAcoesAssistente'

interface EscolhasMensagemProps {
  readonly itens: Escolha[]
  readonly situacao: SituacaoEscolhas
  /** Id do texto da pergunta, que rotula o grupo para o leitor de tela. */
  readonly idPergunta: string
  /** A pergunta, que vira o cabeçalho da caixa. */
  readonly pergunta?: ReactNode
}

const LINHA =
  'group text-foreground bg-card flex w-full items-start gap-3 px-3 py-2.5 text-left select-none touch-manipulation ' +
  '[-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] ' +
  'transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ' +
  'hover:bg-muted active:bg-muted active:scale-[0.995] active:duration-0 motion-reduce:active:scale-100 ' +
  // Anel por dentro: a caixa corta o que passa da borda (overflow-hidden).
  'focus-visible:outline-offset-[var(--ring-inset)] ' +
  'aria-[current=true]:bg-primary-subtle disabled:cursor-default'

/*
 * Lista de largura total numa caixa só, uma opção por linha: o número (o mesmo que a pessoa pode digitar),
 * o título e o detalhe que diferencia opções de mesmo nome. O toque envia o pedido inteiro (`valor`).
 */
export function EscolhasMensagem({ itens, situacao, idPergunta, pergunta }: EscolhasMensagemProps) {
  const { enviar } = useAcoesAssistente()
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const aceitaToque = situacao === 'aberta' || situacao === 'falhou'
  // Se o envio falhou, a marca sai e a pessoa escolhe de novo.
  const marcada = situacao === 'falhou' ? null : escolhida
  const travada = !aceitaToque || marcada !== null

  return (
    <div
      role="group"
      aria-labelledby={pergunta ? idPergunta : undefined}
      aria-label={pergunta ? undefined : 'Opções de resposta'}
      aria-busy={situacao === 'enviando' && marcada !== null ? true : undefined}
      className="border-border bg-card rounded-controle contrast-more:border-input overflow-hidden border"
    >
      {pergunta && (
        <div
          id={idPergunta}
          className="border-border contrast-more:border-input text-foreground border-b px-3 py-2.5 text-[15px] leading-[1.4] font-semibold [&_p]:m-0 [&>div]:text-[15px] [&>div]:leading-[1.4]"
        >
          {pergunta}
        </div>
      )}
      <ul className="divide-border contrast-more:divide-input divide-y">
        {itens.map((item, indice) => {
          const ehEscolhida = marcada === item.valor
          return (
            <li key={item.valor}>
              <button
                type="button"
                disabled={travada}
                aria-current={ehEscolhida ? 'true' : undefined}
                onClick={() => {
                  setEscolhida(item.valor)
                  enviar(item.valor)
                }}
                className={LINHA + (item.detalhe ? ' min-h-13' : ' min-h-11')}
              >
                <span
                  aria-hidden
                  className="text-muted-foreground w-[2ch] shrink-0 text-right text-[15px] leading-[1.35] tabular-nums"
                >
                  {indice + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={
                      'block text-[15px] leading-[1.35] font-semibold [overflow-wrap:anywhere] [text-wrap:pretty]' +
                      (travada && !ehEscolhida ? ' text-muted-foreground' : '')
                    }
                  >
                    {item.rotulo}
                  </span>
                  {item.detalhe && (
                    <span className="text-muted-foreground mt-0.5 block text-[13px] leading-[1.4] tracking-[0.005em] [overflow-wrap:anywhere]">
                      {item.detalhe}
                    </span>
                  )}
                  {ehEscolhida && (
                    <span className="sr-only">{situacao === 'enviando' ? 'Enviando' : 'Escolhido'}</span>
                  )}
                </span>
                <span aria-hidden className="text-primary mt-0.5 size-4 shrink-0">
                  {ehEscolhida && situacao === 'enviando' ? (
                    <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
                  ) : (
                    <Check
                      strokeWidth={2.25}
                      className="size-4 scale-90 opacity-0 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-aria-[current=true]:scale-100 group-aria-[current=true]:opacity-100 motion-reduce:scale-100"
                    />
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {aceitaToque && marcada === null && (
        <p className="border-border bg-muted text-muted-foreground contrast-more:border-input border-t px-3 py-2 text-[13px] leading-[1.4]">
          Ou responda com o número.
        </p>
      )}
    </div>
  )
}
