import type { RiscoZarc } from '@/api/tipos'
import { cn } from '@/lib/utils'
import { MESES, descricaoDoDecendio } from './decendios'
import { ESTILO_DO_RISCO } from './estiloDoRisco'
import { rotuloDoRisco } from './janela'

/*
 * A régua dos 36 decêndios do ZARC: um quadrado por decêndio, agrupados por mês, com o risco
 * escrito dentro (20, 30 ou 40) e a cor só como reforço. Mês sem número é mês sem indicação de
 * plantio. A grade quebra em linhas conforme a largura (2 meses por linha no celular, 12 num
 * monitor largo), então nunca rola a página para o lado. Mês sem indicação de plantio traz um
 * traço, igual à grade de grupos.
 */

interface ReguaDeDecendiosProps {
  /** 36 riscos, dec1 primeiro. */
  readonly riscos: readonly RiscoZarc[]
  /** Decêndio de hoje (1 a 36). */
  readonly hoje: number
  /** Decêndio do plantio (agendado ou previsto), se houver. */
  readonly plantio?: number | null
  /** Como o plantio se chama para quem lê: "plantio agendado" (padrão) ou "plantio previsto". */
  readonly rotuloDoPlantio?: string
  /** Legenda em texto dos marcadores desta régua ("Hoje" e o plantio), junto dela. */
  readonly comLegenda?: boolean
}

export function ReguaDeDecendios({
  riscos,
  hoje,
  plantio,
  rotuloDoPlantio = 'plantio agendado',
  comLegenda = false,
}: ReguaDeDecendiosProps) {
  return (
    <div className="space-y-3">
      <ol
        aria-label="Risco de perda do plantio em cada decêndio do ano"
        className="grid grid-cols-2 gap-x-4 gap-y-4 min-[480px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 2xl:grid-cols-12"
      >
        {MESES.map((mes, indiceDoMes) => (
          <li key={mes}>
            <p className="text-meta text-muted-foreground mb-1.5">{mes.slice(0, 3)}</p>
            <ul className="grid grid-cols-3 gap-1">
              {[0, 1, 2].map((parte) => {
                const decendio = indiceDoMes * 3 + parte + 1
                const risco = riscos[decendio - 1] ?? 0
                const ehHoje = decendio === hoje
                const ehPlantio = decendio === plantio
                const rotulo = [
                  `${descricaoDoDecendio(decendio)}: ${rotuloDoRisco(risco)}`,
                  ehHoje ? 'hoje' : null,
                  ehPlantio ? rotuloDoPlantio : null,
                ]
                  .filter(Boolean)
                  .join(', ')
                return (
                  <li key={decendio} className="flex flex-col items-center gap-1">
                    <span
                      role="img"
                      aria-label={rotulo}
                      className={cn(
                        'rounded-controle text-meta grid h-10 w-full place-items-center font-medium tabular-nums',
                        ESTILO_DO_RISCO[risco],
                      )}
                    >
                      {risco === 0 ? '–' : risco}
                    </span>
                    <span aria-hidden className="flex h-2 items-center gap-1">
                      {ehHoje && <span className="bg-foreground size-2 rounded-full" />}
                      {ehPlantio && <span className="bg-primary size-2 rotate-45" />}
                    </span>
                  </li>
                )
              })}
            </ul>
          </li>
        ))}
      </ol>
      {comLegenda && (
        <ul
          className="text-meta text-muted-foreground flex flex-wrap gap-x-5 gap-y-2"
          aria-label="Marcadores da régua"
        >
          <li className="flex items-center gap-2">
            <span aria-hidden className="bg-foreground size-2 rounded-full" />
            Hoje
          </li>
          {plantio != null && (
            <li className="flex items-center gap-2">
              <span aria-hidden className="bg-primary size-2 rotate-45" />
              {rotuloDoPlantio.charAt(0).toUpperCase() + rotuloDoPlantio.slice(1)}
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
