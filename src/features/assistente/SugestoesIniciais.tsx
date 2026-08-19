import { FlaskConical, Microscope, Settings, Sprout } from 'lucide-react'
import { useAcoesAssistente } from './useAcoesAssistente'

/** Portado dos 4 quick-prompts do legado (`ai-chat-widget.js:452-455`). */
const SUGESTOES = [
  {
    rotulo: 'Calagem V% Soja',
    consulta: 'Calcule a calagem pelo método V% para soja em MT',
    icone: FlaskConical,
  },
  {
    rotulo: 'Adubação NPK',
    consulta: 'Recomende adubação NPK para milho com P=8 K=60',
    icone: Sprout,
  },
  {
    rotulo: 'Interpretar Solo',
    consulta: 'Interprete esta análise: pH 5.2, Ca 2.1, Mg 0.8, K 45, Al 0.3, H+Al 4.5, P 6.5, MO 28',
    icone: Microscope,
  },
  {
    rotulo: 'Ferramentas',
    consulta: 'Quais são suas ferramentas disponíveis?',
    icone: Settings,
  },
]

export function SugestoesIniciais() {
  const { enviar } = useAcoesAssistente()

  return (
    <div className="flex flex-wrap justify-center gap-2">
      {SUGESTOES.map(({ rotulo, consulta, icone: Icone }, indice) => (
        <button
          key={rotulo}
          type="button"
          onClick={() => enviar(consulta)}
          style={{ animationDelay: `${indice * 60}ms` }}
          className="chip-entrada border-border/70 bg-background/70 hover:border-primary/40 hover:bg-primary-subtle flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-sm transition-colors"
        >
          <Icone className="text-primary size-3.5" aria-hidden />
          {rotulo}
        </button>
      ))}
    </div>
  )
}
