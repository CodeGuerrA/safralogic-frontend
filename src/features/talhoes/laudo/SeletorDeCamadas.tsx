import { CheckCircle2, CircleDashed, TriangleAlert } from 'lucide-react'
import type { CamadaAnalise } from '@/features/talhoes/data/laudo'
import { cn } from '@/lib/utils'
import { rotuloDoSeletor, rotuloLinha } from './leituraDoLaudo'
import {
  camposDaCamada,
  mudou,
  rascunhoInicial,
  situacaoDaCamada,
  type Rascunhos,
} from './revisao'

const SITUACAO = {
  atencao: { rotulo: 'Atenção', icone: TriangleAlert, classe: 'text-warning-strong' },
  confere: { rotulo: 'Confere', icone: CheckCircle2, classe: 'text-success-strong' },
  'sem-conferencia': {
    rotulo: 'Sem conferência',
    icone: CircleDashed,
    classe: 'text-muted-foreground',
  },
} as const

function temAlteracao(camada: CamadaAnalise, rascunhos: Rascunhos | undefined): boolean {
  if (!rascunhos) return false
  return camposDaCamada(camada).some((campo) =>
    mudou(campo, rascunhos[campo.campo] ?? rascunhoInicial(campo)),
  )
}

interface SeletorDeCamadasProps {
  readonly lista: readonly CamadaAnalise[]
  readonly camada: CamadaAnalise
  readonly rascunhos: Record<number, Rascunhos>
  readonly aoEscolher: (indice: number) => void
}

/** Escolha da camada (linha) do laudo a revisar: seletor no celular, botões a partir de `sm`. */
export function SeletorDeCamadas({ lista, camada, rascunhos, aoEscolher }: SeletorDeCamadasProps) {
  if (lista.length <= 1) return null
  return (
    <>
      {/* No celular, cinco botões empilhados tomariam a tela: vira um seletor. */}
      <div className="space-y-1.5 sm:hidden">
        <label htmlFor="linha-do-laudo" className="text-sm font-medium">
          {rotuloDoSeletor(lista)}
        </label>
        <select
          id="linha-do-laudo"
          value={String(lista.indexOf(camada))}
          onChange={(e) => aoEscolher(Number(e.target.value))}
          className="border-input bg-card focus-visible:border-primary h-11 w-full rounded-controle border px-3 text-sm transition-colors"
        >
          {lista.map((c, indice) => (
            <option key={c.id} value={String(indice)}>
              {rotuloLinha(c)}: {SITUACAO[situacaoDaCamada(c)].rotulo.toLowerCase()}
              {temAlteracao(c, rascunhos[c.id]) ? ' (não salva)' : ''}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="m-0 hidden min-w-0 flex-wrap gap-2 border-0 p-0 sm:flex">
        <legend className="sr-only">Camadas do laudo</legend>
        {lista.map((c, indice) => {
          const situacao = SITUACAO[situacaoDaCamada(c)]
          const Icone = situacao.icone
          const ativa = c.id === camada.id
          const pendente = temAlteracao(c, rascunhos[c.id])
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={ativa}
              onClick={() => aoEscolher(indice)}
              className={cn(
                ' inline-flex h-10 items-center gap-2 rounded-botao max-lg:h-11 border px-4 text-sm font-medium transition-colors',
                ativa
                  ? 'border-primary bg-primary-subtle text-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              <span className="tabular-nums">{rotuloLinha(c)}</span>
              <span
                className={cn('inline-flex items-center gap-1 text-xs', situacao.classe)}
              >
                <Icone className="size-3.5" aria-hidden />
                {situacao.rotulo}
              </span>
              {pendente && <span className="text-primary text-xs">(não salva)</span>}
            </button>
          )
        })}
      </fieldset>
    </>
  )
}
