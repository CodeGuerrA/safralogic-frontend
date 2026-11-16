import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { Alerta, TipoAlerta } from '@/api/tipos'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { ItemAlerta } from './ItemAlerta'
import {
  CONFIG_DO_TIPO,
  PLURAL_DO_TIPO,
  resumoDoGrupo,
  ROTULO_GRAVIDADE,
} from './tipoDeAlerta'

/** Nome de talhão até este tamanho ('Talhão 01') não se parte no meio da linha; os compridos quebram. */
const NOME_CURTO = 14

interface GrupoDeAlertasProps {
  readonly tipo: TipoAlerta
  readonly alertas: readonly Alerta[]
  readonly aoAbrir: (alerta: Alerta) => void
  readonly aoMarcarLido: (alerta: Alerta) => void
}

/**
 * Muitos alertas do mesmo tipo viram uma linha só ("3 operações atrasadas"), que abre para mostrar
 * cada um. O resumo diz onde (os talhões), quantos faltam ler e a pior gravidade, sempre em texto.
 */
export function GrupoDeAlertas({
  tipo,
  alertas,
  aoAbrir,
  aoMarcarLido,
}: GrupoDeAlertasProps) {
  const [aberto, setAberto] = useState(false)
  const idDaLista = useId()
  const { icone: Icone } = CONFIG_DO_TIPO[tipo]
  const { nomes, restantes, naoLidos, urgente } = resumoDoGrupo(alertas)

  return (
    <li>
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={aberto ? idDaLista : undefined}
        onClick={() => setAberto((valor) => !valor)}
        className={cn(
          'flex min-h-11 w-full items-start gap-3 py-3 pr-4 pl-4 text-left sm:pl-6',
          'hover:bg-muted/60 active:bg-muted transition-colors duration-150 motion-reduce:transition-none',
          'focus-visible:[outline-offset:var(--ring-inset)]',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'rounded-controle mt-0.5 grid size-8 shrink-0 place-items-center',
            urgente
              ? 'bg-destructive-subtle text-destructive-strong'
              : 'bg-warning-subtle text-warning-strong',
          )}
        >
          <Icone className="size-4" />
        </span>

        <span className="min-w-0 flex-1">
          <span
            className={cn(
              'text-corpo block break-words',
              naoLidos > 0 ? 'font-semibold' : 'font-normal',
            )}
          >
            {alertas.length} {PLURAL_DO_TIPO[tipo]}
          </span>
          <span className="text-meta text-muted-foreground block break-words">
            {nomes.map((nome, indice) => (
              <span key={nome}>
                {indice > 0 && ', '}
                <span
                  className={nome.length <= NOME_CURTO ? 'whitespace-nowrap' : undefined}
                >
                  {nome}
                </span>
              </span>
            ))}
            {restantes > 0 && (
              <span className="whitespace-nowrap"> e mais {restantes}</span>
            )}
          </span>
        </span>

        {/* à direita fica o estado, como nas linhas soltas: a gravidade e, embaixo, quantos faltam ler */}
        <span className="flex shrink-0 flex-col items-end gap-0.5">
          <span className="flex items-center gap-2">
            <Badge variant={urgente ? 'destructive' : 'warning'}>
              {ROTULO_GRAVIDADE[urgente ? 'HIGH' : 'MEDIUM']}
            </Badge>
            <ChevronDown
              aria-hidden
              className={cn(
                'text-muted-foreground size-4 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
                aberto && 'rotate-180',
              )}
            />
          </span>
          {naoLidos > 0 && (
            <span className="text-meta text-muted-foreground whitespace-nowrap">
              {naoLidos} {naoLidos === 1 ? 'não lido' : 'não lidos'}
            </span>
          )}
        </span>
      </button>

      {aberto && (
        <ul id={idDaLista} className="divide-border border-border divide-y border-t">
          {alertas.map((alerta) => (
            <ItemAlerta
              key={alerta.id}
              alerta={alerta}
              aoAbrir={aoAbrir}
              aoMarcarLido={aoMarcarLido}
              recuado
            />
          ))}
        </ul>
      )}
    </li>
  )
}
