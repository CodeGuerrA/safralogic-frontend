import { Leaf } from 'lucide-react'
import { useAssistente } from './useAssistente'
import { useAcoesAssistente } from './useAcoesAssistente'

export function BotaoAssistente() {
  const { aberto, naoLidas } = useAssistente()
  const { abrir } = useAcoesAssistente()

  if (aberto) return null

  return (
    <button
      type="button"
      onClick={abrir}
      aria-label="Abrir assistente agronômico"
      className="bg-primary text-primary-foreground hover:bg-primary-hover fixed right-4 bottom-4 z-50 grid size-14 place-items-center rounded-full shadow-lg transition-colors sm:right-7 sm:bottom-7"
    >
      <Leaf className="size-6" aria-hidden />
      {naoLidas > 0 && (
        <span
          aria-hidden
          className="bg-destructive text-destructive-foreground absolute -top-1 -right-1 grid size-5 place-items-center rounded-full text-[11px] font-semibold"
        >
          {naoLidas > 9 ? '9+' : naoLidas}
        </span>
      )}
    </button>
  )
}
