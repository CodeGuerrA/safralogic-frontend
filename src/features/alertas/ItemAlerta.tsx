import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import type { Alerta } from '@/api/tipos'
import { Dado } from '@/components/ResumoDaFicha'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { formatarData, formatarDataHora } from '@/lib/formatadores'
import { cn } from '@/lib/utils'
import {
  CONFIG_DO_TIPO,
  destinoDoAlerta,
  ondeDoAlerta,
  ROTULO_GRAVIDADE,
} from './tipoDeAlerta'

interface ItemAlertaProps {
  readonly alerta: Alerta
  /** Chamado quando a pessoa pede para abrir o lugar do alerta (marca como lido e fecha o painel). */
  readonly aoAbrir: (alerta: Alerta) => void
  readonly aoMarcarLido: (alerta: Alerta) => void
}

/** Um alerta: o que é, onde, quando e a ação que leva ao lugar. Serve ao painel do sino e à página. */
export function ItemAlerta({ alerta, aoAbrir, aoMarcarLido }: ItemAlertaProps) {
  const { icone: Icone, rotulo, rotuloAcao } = CONFIG_DO_TIPO[alerta.type]
  const destino = destinoDoAlerta(alerta)
  const urgente = alerta.severity === 'HIGH'

  return (
    <li className={cn('px-4 py-4 sm:px-6', alerta.resolved && 'bg-muted/40')}>
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={cn(
            'rounded-controle grid size-9 shrink-0 place-items-center',
            urgente
              ? 'bg-destructive-subtle text-destructive-strong'
              : 'bg-warning-subtle text-warning-strong',
          )}
        >
          <Icone className="size-5" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-corpo font-semibold">{rotulo}</h3>
            <Badge variant={urgente ? 'destructive' : 'warning'}>
              {ROTULO_GRAVIDADE[alerta.severity]}
            </Badge>
            {!alerta.read && <Badge variant="neutro">Novo</Badge>}
            {alerta.resolved && <Badge variant="success">Resolvido</Badge>}
          </div>

          <p className="text-corpo mt-1 break-words">{alerta.message}</p>

          <dl className="mt-3">
            <Dado rotulo="Onde">{ondeDoAlerta(alerta) || 'Talhão excluído'}</Dado>
            <Dado rotulo="Gerado em">{formatarDataHora(alerta.createdAt)}</Dado>
            {alerta.daysLate !== null && (
              <Dado rotulo="Atraso">
                {alerta.daysLate} {alerta.daysLate === 1 ? 'dia' : 'dias'}
              </Dado>
            )}
            {alerta.referenceDate && (
              <Dado rotulo={alerta.type === 'SOIL_REPORT_EXPIRED' ? 'Data do laudo' : 'Data da operação'}>
                {formatarData(alerta.referenceDate)}
              </Dado>
            )}
          </dl>

          <div className="mt-3 flex flex-wrap gap-2">
            {destino && !alerta.resolved && (
              <Link
                to={destino}
                onClick={() => aoAbrir(alerta)}
                className={buttonVariants({ variant: 'secondary' })}
              >
                {rotuloAcao}
              </Link>
            )}
            {!alerta.read && (
              <Button variant="ghost" onClick={() => aoMarcarLido(alerta)}>
                <Check aria-hidden />
                Marcar como lido
              </Button>
            )}
          </div>
        </div>
      </div>
    </li>
  )
}
