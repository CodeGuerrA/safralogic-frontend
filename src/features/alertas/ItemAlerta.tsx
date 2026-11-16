import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Alerta } from '@/api/tipos'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  CONFIG_DO_TIPO,
  destinoDoAlerta,
  detalheDoAlerta,
  ROTULO_GRAVIDADE,
  talhaoDoAlerta,
} from './tipoDeAlerta'

interface ItemAlertaProps {
  readonly alerta: Alerta
  /** Chamado quando a pessoa abre o lugar do alerta (o painel marca como lido e fecha). */
  readonly aoAbrir: (alerta: Alerta) => void
  /** Chamado ao tocar num alerta sem destino (talhão excluído): só marca como lido. */
  readonly aoMarcarLido: (alerta: Alerta) => void
  /** Dentro de um grupo, a linha vai um degrau para dentro. */
  readonly recuado?: boolean
}

/** A linha inteira é a única ação do alerta. O anel de foco fica por dentro: a caixa corta o que passa da borda. */
const LINHA =
  'flex min-h-11 w-full items-start gap-3 py-3 pr-4 text-left transition-colors duration-150 ' +
  'focus-visible:[outline-offset:var(--ring-inset)] motion-reduce:transition-none'

const LINHA_TOCAVEL = 'hover:bg-muted/60 active:bg-muted'

/** "16/11": o dia em que o alerta nasceu, curto para caber ao lado do selo. */
function diaEMes(criadoEm: string): string {
  const partes = /^\d{4}-(\d{2})-(\d{2})/.exec(criadoEm)
  return partes ? `${partes[2]}/${partes[1]}` : ''
}

/**
 * Um alerta em duas linhas: o que e onde ("Operação atrasada, Talhão 01"), depois o dado que
 * decide ("3 dias de atraso"). A linha toda é o botão: abre o destino e marca como lido, sem
 * parágrafo repetido nem botão por alerta. Serve ao painel do sino e à página de alertas.
 */
export function ItemAlerta({
  alerta,
  aoAbrir,
  aoMarcarLido,
  recuado = false,
}: ItemAlertaProps) {
  const { icone: Icone, rotulo } = CONFIG_DO_TIPO[alerta.type]
  const destino = destinoDoAlerta(alerta)
  const urgente = alerta.severity === 'HIGH'
  const detalhe = detalheDoAlerta(alerta)
  const recuo = recuado ? 'pl-10 sm:pl-12' : 'pl-4 sm:pl-6'

  const conteudo = (
    <>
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
            'text-corpo line-clamp-2 break-words',
            alerta.read ? 'font-normal' : 'font-semibold',
          )}
        >
          {!alerta.read && <span className="sr-only">Não lido, </span>}
          {rotulo}, {talhaoDoAlerta(alerta)}
        </span>
        {detalhe && (
          <span className="text-meta text-muted-foreground line-clamp-2 break-words">
            {detalhe}
          </span>
        )}
      </span>

      <span className="flex shrink-0 flex-col items-end gap-1">
        {alerta.resolved ? (
          <Badge variant="success">Resolvido</Badge>
        ) : (
          <Badge variant={urgente ? 'destructive' : 'warning'}>
            {ROTULO_GRAVIDADE[alerta.severity]}
          </Badge>
        )}
        {diaEMes(alerta.createdAt) && (
          <time
            dateTime={alerta.createdAt}
            className="text-legenda text-muted-foreground"
          >
            {diaEMes(alerta.createdAt)}
          </time>
        )}
      </span>
    </>
  )

  return (
    <li className={cn(alerta.resolved && 'bg-muted/40')}>
      {destino && !alerta.resolved ? (
        <Link
          to={destino}
          onClick={() => aoAbrir(alerta)}
          className={cn(LINHA, LINHA_TOCAVEL, recuo)}
        >
          {conteudo}
        </Link>
      ) : (
        <LinhaSemDestino
          className={cn(LINHA, recuo)}
          aoMarcarLido={alerta.read ? undefined : () => aoMarcarLido(alerta)}
        >
          {conteudo}
        </LinhaSemDestino>
      )}
    </li>
  )
}

/** Sem destino: se ainda não foi lido, a linha é um botão que marca como lido; senão é só leitura. */
function LinhaSemDestino({
  className,
  aoMarcarLido,
  children,
}: Readonly<{ className: string; aoMarcarLido?: () => void; children: ReactNode }>) {
  if (!aoMarcarLido) return <div className={className}>{children}</div>
  return (
    <button type="button" onClick={aoMarcarLido} className={cn(className, LINHA_TOCAVEL)}>
      {children}
    </button>
  )
}
