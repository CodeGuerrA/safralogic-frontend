import { useRef, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AbaIndices } from './AbaIndices'
import { AbaBalancoCations } from './AbaBalancoCations'
import { AbaCalagem } from './AbaCalagem'
import { AbaCalagemSmp } from './AbaCalagemSmp'
import { AbaGessagem } from './AbaGessagem'
import { AbaHistorico } from './AbaHistorico'
import { AMOSTRA_PADRAO, type AmostraFormData } from './schemas'

const ABAS = [
  { id: 'indices', rotulo: 'Índices' },
  { id: 'balanco', rotulo: 'Balanço de cátions' },
  { id: 'calagem', rotulo: 'Calagem' },
  { id: 'calagem-smp', rotulo: 'Calagem SMP' },
  { id: 'gessagem', rotulo: 'Gessagem' },
  { id: 'historico', rotulo: 'Histórico' },
] as const

type AbaId = (typeof ABAS)[number]['id']

interface CalculadoraAgronomicaDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly talhaoId: number
  readonly ufFazenda?: string | null
}

/**
 * Calculadora do talhão. As abas são botões com semântica de tab em vez de um
 * componente novo do Radix: são quatro painéis simples, e trazer mais uma
 * dependência para isso não se paga.
 *
 * Índices, balanço de cátions e calagem partilham a amostra digitada — quem já
 * lançou o laudo em uma aba não relança na outra.
 */
export function CalculadoraAgronomicaDialog({
  aberto,
  aoMudarAberto,
  talhaoId,
  ufFazenda,
}: CalculadoraAgronomicaDialogProps) {
  const [abaAtiva, setAbaAtiva] = useState<AbaId>('indices')
  const [amostra, setAmostra] = useState<AmostraFormData>(AMOSTRA_PADRAO)
  const referenciasAbas = useRef<(HTMLButtonElement | null)[]>([])

  function aoTeclar(evento: React.KeyboardEvent, indice: number) {
    const ultimo = ABAS.length - 1
    const destino =
      evento.key === 'ArrowRight'
        ? (indice + 1) % ABAS.length
        : evento.key === 'ArrowLeft'
          ? (indice - 1 + ABAS.length) % ABAS.length
          : evento.key === 'Home'
            ? 0
            : evento.key === 'End'
              ? ultimo
              : null

    if (destino === null) return
    evento.preventDefault()
    setAbaAtiva(ABAS[destino]!.id)
    referenciasAbas.current[destino]?.focus()
  }

  return (
    <Dialog open={aberto} onOpenChange={aoMudarAberto}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Calculadora agronômica</DialogTitle>
          <DialogDescription>
            Lance os teores do laudo. Todo resultado vem com a fórmula e o manual que o
            sustentam, e pode ser salvo no histórico do talhão.
          </DialogDescription>
        </DialogHeader>

        <div
          role="tablist"
          aria-label="Cálculos disponíveis"
          className="border-border mt-5 flex gap-1 overflow-x-auto border-b"
        >
          {ABAS.map((aba, indice) => {
            const ativa = aba.id === abaAtiva
            return (
              <button
                key={aba.id}
                ref={(elemento) => {
                  referenciasAbas.current[indice] = elemento
                }}
                type="button"
                role="tab"
                id={`aba-${aba.id}`}
                aria-selected={ativa}
                aria-controls={`painel-${aba.id}`}
                tabIndex={ativa ? 0 : -1}
                onClick={() => setAbaAtiva(aba.id)}
                onKeyDown={(evento) => aoTeclar(evento, indice)}
                className={`focus-visible:ring-primary/20 -mb-px h-11 shrink-0 rounded-t-lg border-b-2 px-4 text-sm font-medium transition-colors focus-visible:ring-4 focus-visible:outline-none ${
                  ativa
                    ? 'border-primary text-primary'
                    : 'text-muted-foreground hover:text-foreground border-transparent'
                }`}
              >
                {aba.rotulo}
              </button>
            )
          })}
        </div>

        <div
          role="tabpanel"
          id={`painel-${abaAtiva}`}
          aria-labelledby={`aba-${abaAtiva}`}
          tabIndex={0}
          className="mt-5 focus-visible:outline-none"
        >
          {abaAtiva === 'indices' && (
            <AbaIndices
              talhaoId={talhaoId}
              amostraInicial={amostra}
              aoMudarAmostra={setAmostra}
            />
          )}
          {abaAtiva === 'balanco' && (
            <AbaBalancoCations
              talhaoId={talhaoId}
              amostraInicial={amostra}
              aoMudarAmostra={setAmostra}
            />
          )}
          {abaAtiva === 'calagem' && (
            <AbaCalagem
              talhaoId={talhaoId}
              amostraInicial={amostra}
              aoMudarAmostra={setAmostra}
            />
          )}
          {abaAtiva === 'calagem-smp' && (
            <AbaCalagemSmp ufFazenda={ufFazenda} />
          )}
          {abaAtiva === 'gessagem' && <AbaGessagem talhaoId={talhaoId} />}
          {abaAtiva === 'historico' && <AbaHistorico talhaoId={talhaoId} />}
        </div>
      </DialogContent>
    </Dialog>
  )
}
