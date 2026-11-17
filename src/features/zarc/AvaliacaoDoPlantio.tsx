import { useId, type RefObject } from 'react'
import { AlertTriangle, CircleCheck, Info, Loader2 } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { AvaliacaoZarc } from '@/api/tipos'
import { cn } from '@/lib/utils'
import { consequenciaDaAvaliacao } from './consequencia'
import { ESTILO_DO_RISCO } from './estiloDoRisco'

/*
 * O tom segue a célula do risco (estiloDoRisco.ts, a fonte única): dentro da janela, 20% é verde,
 * 30% é laranja e 40% é vermelho. Fora da janela é laranja de aviso, nunca o vermelho de erro:
 * o sistema avisa a consequência, não acusa.
 */
const TOM = {
  dentro: { icone: CircleCheck },
  fora: { classe: 'bg-warning-subtle text-warning-strong', icone: AlertTriangle },
  neutro: { classe: 'bg-muted text-foreground', icone: Info },
} as const

function classeDoVeredito(
  avaliacao: AvaliacaoZarc | undefined,
  tom: keyof typeof TOM,
): string {
  if (tom === 'fora') return TOM.fora.classe
  if (tom === 'neutro') return TOM.neutro.classe
  const risco = avaliacao?.riskPercent
  return risco === 30 || risco === 40 ? ESTILO_DO_RISCO[risco] : ESTILO_DO_RISCO[20]
}

interface AvaliacaoDoPlantioProps {
  /** O veredito do servidor; ausente enquanto falta grupo ou data. */
  readonly avaliacao: AvaliacaoZarc | undefined
  /** Frase para quando ainda não há o que avaliar ("Escolha o grupo..."). */
  readonly semAvaliacao: string
  /** Há uma consulta em andamento: o veredito antigo não pode parecer o novo. */
  readonly atualizando: boolean
  /** A consulta falhou, com a mensagem pronta. */
  readonly erro: string | null
  readonly confirmouForaDaJanela: boolean
  readonly aoConfirmar: (confirmou: boolean) => void
  /** Para quem salva levar o foco à caixa quando falta marcá-la. */
  readonly caixaRef: RefObject<HTMLInputElement | null>
}

/**
 * O que o ZARC diz da data escolhida, ao vivo. Dentro da janela vai no tom da célula do risco;
 * fora, em tom de aviso com ícone e texto, com a caixa "Entendi" ao lado da consequência; sem veredito
 * (indisponível, falta o grupo), em tom neutro. O texto novo entra com um fade curto.
 */
export function AvaliacaoDoPlantio({
  avaliacao,
  semAvaliacao,
  atualizando,
  erro,
  confirmouForaDaJanela,
  aoConfirmar,
  caixaRef,
}: AvaliacaoDoPlantioProps) {
  const semMovimento = useReducedMotion()
  const caixaId = useId()

  let tom: keyof typeof TOM = 'neutro'
  let texto = semAvaliacao
  if (atualizando) {
    texto = 'Atualizando…'
  } else if (erro) {
    texto = erro
  } else if (avaliacao) {
    texto = consequenciaDaAvaliacao(avaliacao)
    tom =
      avaliacao.status === 'IN_WINDOW'
        ? 'dentro'
        : avaliacao.status === 'OUT_OF_WINDOW'
          ? 'fora'
          : 'neutro'
  }
  const classe = classeDoVeredito(avaliacao, tom)
  const Icone = TOM[tom].icone
  const pedeConfirmacao = !atualizando && !erro && avaliacao?.status === 'OUT_OF_WINDOW'

  return (
    <div className="space-y-3">
      <div
        role="status"
        aria-live="polite"
        aria-busy={atualizando}
        className={cn('rounded-controle flex items-start gap-2.5 px-4 py-3', classe)}
      >
        {atualizando ? (
          <Loader2
            className="mt-0.5 size-5 shrink-0 animate-spin motion-reduce:animate-none"
            aria-hidden
          />
        ) : (
          <Icone className="mt-0.5 size-5 shrink-0" aria-hidden />
        )}
        <motion.p
          key={texto}
          className="text-corpo font-medium"
          initial={{ opacity: semMovimento ? 1 : 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: semMovimento ? 0 : 0.15, ease: 'easeOut' }}
        >
          {texto}
        </motion.p>
      </div>
      {pedeConfirmacao && (
        <label
          htmlFor={caixaId}
          className="text-corpo flex min-h-11 items-start gap-3 py-2.5"
        >
          <input
            ref={caixaRef}
            id={caixaId}
            type="checkbox"
            className="accent-primary mt-0.5 size-5 shrink-0 cursor-pointer"
            checked={confirmouForaDaJanela}
            onChange={(e) => aoConfirmar(e.target.checked)}
          />
          Entendi: o plantio fica fora da janela do ZARC
        </label>
      )}
    </div>
  )
}
