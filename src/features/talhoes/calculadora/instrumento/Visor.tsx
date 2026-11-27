import { useReducedMotion } from 'motion/react'
import { TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatarDecimal } from '@/lib/formatadores'
import { LeituraPrincipal } from './LeituraPrincipal'
import { ListaDeCampos } from './ListaDeCampos'
import { ROTULO_TOTAL_NA_AREA } from './rotulosDoResultado'
import { SemLeitura } from './SemLeitura'
import type { ItemDoResultado, LeituraVisor } from './tiposDoVisor'
import { deslocamentoDaTroca, useVariacao } from './useVariacao'

interface VisorProps {
  readonly metodo: string
  readonly principal: LeituraVisor | null
  readonly secundarias: readonly LeituraVisor[]
  /** Campos que faltam para calcular, em linguagem do laudo. */
  readonly pendencias: readonly ItemDoResultado[]
  /** Quantos dados o método exige no total ("Faltam 3 de 7 teores"). */
  readonly totalExigidos: number
  /** Como chamar o que falta: "teores" nos métodos da amostra, "dados" nos que pedem mais. */
  readonly substantivo: 'teores' | 'dados'
  /** Campos preenchidos com valor que não serve (fora do limite, mal digitado). */
  readonly corrigir: readonly ItemDoResultado[]
  /** Avisos do backend que mudam a leitura da recomendação. */
  readonly avisos: readonly string[]
  /** Há um cálculo novo a caminho: o número atual está velho. */
  readonly desatualizado: boolean
  readonly erro: string | null
  /** Chama o cálculo de novo; só existe quando o erro é de rede ou do servidor. */
  readonly aoTentarDeNovo?: () => void
}

/**
 * O resultado do cálculo: o número que o agrônomo leva para a recomendação,
 * grande e ao vivo. É o único bloco escuro da tela, de propósito.
 *
 * O número nunca "conta" até o valor novo (odômetro atrapalha a leitura exata):
 * troca de uma vez, deslizando 4 px na direção da mudança. Enquanto o backend
 * recalcula, o texto "Recalculando" aparece e uma linha fina corre no topo; o
 * número continua legível, sem opacidade.
 */
export function Visor({
  metodo,
  principal,
  secundarias,
  pendencias,
  totalExigidos,
  substantivo,
  corrigir,
  avisos,
  desatualizado,
  erro,
  aoTentarDeNovo,
}: VisorProps) {
  const semMovimento = useReducedMotion()
  const variacao = useVariacao(principal?.valor)
  const deslocamento = deslocamentoDaTroca(semMovimento, variacao)
  const totalNaArea = secundarias.find((leitura) => leitura.rotulo === ROTULO_TOTAL_NA_AREA) ?? null
  const demais = secundarias.filter((leitura) => leitura !== totalNaArea)

  return (
    <section
      aria-label={metodo}
      aria-busy={desatualizado}
      className="bg-visor text-visor-foreground rounded-cartao relative overflow-hidden px-5 pt-5 pb-5 sm:px-7 sm:pt-6"
    >
      {desatualizado && (
        <span
          aria-hidden
          className={`bg-visor-accent absolute inset-x-0 top-0 h-0.5 ${semMovimento ? '' : 'origin-left animate-[visor-recalculo_1.1s_cubic-bezier(0.2,0,0,1)_infinite]'}`}
        />
      )}

      <div className="flex items-start justify-between gap-3">
        <p className="text-visor-muted text-sm font-medium">{metodo}</p>
        {desatualizado && principal && !erro && (
          <p className="text-visor-muted shrink-0 text-xs">Recalculando</p>
        )}
      </div>

      {erro && (
        <div role="alert" className="mt-4">
          <p className="text-visor-warning text-base leading-relaxed">{erro}</p>
          {aoTentarDeNovo && (
            <Button variant="secondary" className="mt-3" onClick={aoTentarDeNovo}>
              Tentar de novo
            </Button>
          )}
          {corrigir.length > 0 && (
            <ListaDeCampos itens={corrigir} rotuloDaLista="O que corrigir" />
          )}
        </div>
      )}
      {!erro && principal && (
        <LeituraPrincipal
          principal={principal}
          totalNaArea={totalNaArea}
          desatualizado={desatualizado}
          deslocamento={deslocamento}
          variacao={variacao}
        />
      )}
      {!erro && !principal && (
        <SemLeitura
          pendencias={pendencias}
          totalExigidos={totalExigidos}
          substantivo={substantivo}
          corrigir={corrigir}
        />
      )}

      {!erro && avisos.length > 0 && (
        <div aria-live="polite">
          <ul
            aria-label="Avisos do cálculo"
            className="border-visor-line mt-4 space-y-2 border-t pt-3"
          >
            {avisos.map((aviso) => (
              <li
                key={aviso}
                className="text-visor-warning flex items-start gap-2 text-sm leading-relaxed"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{aviso}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {principal && !erro && demais.length > 0 && (
        <dl className="border-visor-line mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t pt-4 sm:grid-cols-3 xl:grid-cols-2">
          {demais.map((leitura) => (
            <div key={leitura.rotulo} className="min-w-0">
              <dt className="text-visor-muted text-xs">{leitura.rotulo}</dt>
              <dd className="mt-0.5 text-lg font-medium tabular-nums">
                {leitura.valor === null || leitura.valor === undefined ? (
                  <span className="text-visor-muted text-sm font-normal">
                    não calculado
                  </span>
                ) : (
                  <>
                    {formatarDecimal(leitura.valor)}
                    {leitura.unidade && (
                      <span className="text-visor-muted ml-1 text-xs font-normal">
                        {leitura.unidade}
                      </span>
                    )}
                  </>
                )}
              </dd>
              {leitura.nota && (
                <dd className="text-visor-muted mt-0.5 text-xs leading-snug">
                  {leitura.nota}
                </dd>
              )}
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
