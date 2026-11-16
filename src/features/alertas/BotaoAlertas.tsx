import { useState } from 'react'
import { Bell } from 'lucide-react'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { PainelAlertas } from './PainelAlertas'
import { textoNaoLidos } from './tipoDeAlerta'
import { useContagemDeAlertas } from './useAlertas'

const APERTO =
  'transition-transform duration-[120ms] ease-[cubic-bezier(0.23,1,0.32,1)] select-none active:scale-[0.97]'

interface BotaoAlertasProps {
  /** lateral: item do menu verde, com o nome; topo: só o ícone, no cabeçalho do celular. */
  readonly onde: 'lateral' | 'topo'
}

/**
 * O sino. A contagem de não lidos aparece como número e é lida como "3 alertas não lidos";
 * a bolinha nunca vai sozinha (antipadrão 12). O painel é a gaveta pela direita, o mesmo
 * Sheet do menu: no celular ocupa a tela toda, no computador uma coluna. Fica só no menu do
 * computador e no cabeçalho do celular, nunca dentro da gaveta: fechar a gaveta o desmontaria.
 */
export function BotaoAlertas({ onde }: BotaoAlertasProps) {
  const [aberto, setAberto] = useState(false)
  const contagem = useContagemDeAlertas()
  const naoLidos = contagem.data ?? 0
  const lateral = onde === 'lateral'

  return (
    <Sheet open={aberto} onOpenChange={setAberto}>
      <SheetTrigger
        className={cn(
          'text-corpo relative flex h-11 items-center font-medium',
          lateral
            ? 'rounded-controle text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground w-full gap-3 px-3'
            : 'hover:bg-muted rounded-botao size-11 justify-center',
          APERTO,
        )}
      >
        <Bell
          className={cn('size-5 shrink-0', lateral ? 'text-current' : 'text-primary')}
          aria-hidden
        />
        <span className={cn(!lateral && 'sr-only')}>Alertas</span>
        {naoLidos > 0 ? (
          // Redondo inteiro só aqui: é contagem, não botão (antipadrão 23).
          <span
            className={cn(
              'bg-destructive text-destructive-foreground text-legenda grid min-w-5 place-items-center rounded-full px-1 font-semibold tabular-nums',
              lateral ? 'ml-auto' : 'absolute top-0.5 right-0.5',
            )}
          >
            <span aria-hidden>{naoLidos > 9 ? '9+' : naoLidos}</span>
            <span className="sr-only">{textoNaoLidos(naoLidos)}</span>
          </span>
        ) : (
          <span className="sr-only">, {textoNaoLidos(0)}</span>
        )}
      </SheetTrigger>

      <SheetContent
        lado="direita"
        className="bg-background w-[min(28rem,100vw)] max-w-full"
      >
        <PainelAlertas aoFechar={() => setAberto(false)} />
      </SheetContent>
    </Sheet>
  )
}
