import { useId, type ReactNode } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  CircleCheck,
  Clock,
  type LucideIcon,
} from 'lucide-react'
import { MOLDURA } from '@/components/ui/moldura'
import { cn } from '@/lib/utils'

/*
 * Topo das fichas de produtor, fazenda e talhão: uma caixa só, em duas zonas.
 * À esquerda, o que pede ação agora (atrasada, hoje), cada linha com a sua ação no
 * lugar onde se decide; sem nada urgente, a próxima operação. À direita, os dados da
 * ficha em rótulo e valor, um por linha. Substitui a faixa de três números iguais
 * (antipadrão 15): o que domina é o que precisa ser feito, não o tamanho da área.
 */

/** Atrasada pede ação; hoje pede atenção; próxima só informa. O tom vai em texto e ícone, não só na cor. */
export type TomDaLinha = 'atrasada' | 'hoje' | 'proxima'

const TOM: Record<TomDaLinha, { icone: LucideIcon; classe: string }> = {
  atrasada: { icone: AlertTriangle, classe: 'text-destructive-strong font-medium' },
  hoje: { icone: Clock, classe: 'text-warning-strong font-medium' },
  proxima: { icone: CalendarClock, classe: 'text-muted-foreground' },
}

interface LinhaDeAcaoProps {
  /** Ícone do tipo (o mesmo da legenda das operações) e a cor dele. */
  readonly icone: LucideIcon
  readonly cor: string
  /** O que é: "Plantio". */
  readonly titulo: ReactNode
  /** Quando e o atraso, escrito: "Atrasada há 89 dias, era 19/08/2026". */
  readonly quando: ReactNode
  readonly tom: TomDaLinha
  /** Onde, quando a ficha cobre mais de um talhão: "Talhão 01". */
  readonly onde?: ReactNode
  /** A ação da linha (Remarcar, Abrir). */
  readonly acao?: ReactNode
}

export function LinhaDeAcao({
  icone: Icone,
  cor,
  titulo,
  quando,
  tom,
  onde,
  acao,
}: LinhaDeAcaoProps) {
  const { icone: IconeTom, classe } = TOM[tom]
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
      {/* Ladrilho do tipo: o ícone na cor da operação sobre o neutro, como na legenda. */}
      <span
        aria-hidden
        className="bg-muted rounded-controle grid size-10 shrink-0 place-items-center"
        style={{ color: cor }}
      >
        <Icone className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-corpo truncate font-medium">
          {titulo}
          {onde && <span className="text-muted-foreground font-normal">, {onde}</span>}
        </p>
        <p className={cn('text-meta mt-0.5 flex items-center gap-1.5', classe)}>
          <IconeTom className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0">{quando}</span>
        </p>
      </div>
      {acao && <div className="col-span-2 sm:col-span-1 sm:justify-self-end">{acao}</div>}
    </li>
  )
}

interface ZonaDeAcaoProps {
  /** Quantas linhas pedem ação (atrasadas e de hoje); 0 mostra "Em dia". */
  readonly pendentes: number
  /** As linhas (LinhaDeAcao), já na ordem: a mais atrasada primeiro. */
  readonly children?: ReactNode
  /** Sem nada urgente: o que mostrar no lugar (a próxima operação, ou o vazio com a ação). */
  readonly semPendencias?: ReactNode
  /** Link para o resto, quando há mais do que cabe: "Ver as 5 operações atrasadas". */
  readonly mais?: ReactNode
  readonly carregando?: boolean
}

function ZonaDeAcao({
  pendentes,
  children,
  semPendencias,
  mais,
  carregando,
}: ZonaDeAcaoProps) {
  const tituloId = useId()
  const emDia = !carregando && pendentes === 0
  return (
    <div aria-labelledby={tituloId} role="group" className="min-w-0 p-4 sm:p-6">
      <h2 id={tituloId} className="text-destaque flex items-center gap-2 font-semibold">
        {emDia ? (
          <>
            <CircleCheck className="text-success size-5 shrink-0" aria-hidden />
            Em dia
          </>
        ) : (
          <>
            Precisa de atenção
            {!carregando && (
              <span className="text-muted-foreground font-normal tabular-nums">
                {pendentes}
              </span>
            )}
          </>
        )}
      </h2>
      <div className="mt-4">
        {carregando ? (
          <div aria-hidden className="flex items-center gap-3">
            <span className="bg-muted rounded-controle size-10 animate-pulse" />
            <span className="flex-1 space-y-2">
              <span className="bg-muted block h-4 w-32 animate-pulse rounded" />
              <span className="bg-muted block h-3 w-48 animate-pulse rounded" />
            </span>
          </div>
        ) : emDia ? (
          semPendencias
        ) : (
          <>
            <ul className="divide-border divide-y">{children}</ul>
            {mais && <div className="mt-3">{mais}</div>}
          </>
        )}
      </div>
    </div>
  )
}

/**
 * Link no valor de um Dado (a fazenda, o produtor, o e-mail). Abaixo de 1024 px o próprio link
 * tem 44 px de altura (alvo de toque medido no elemento, não num ::after) e as margens
 * negativas de 10 px devolvem o espaço: a linha do Dado continua com a altura de sempre e o
 * texto fica na linha do rótulo, mesmo quando quebra em duas.
 */
export const LINK_DO_DADO =
  'text-primary hover:text-primary-hover rounded-controle underline-offset-4 hover:underline max-lg:-my-2.5 max-lg:inline-flex max-lg:min-h-11 max-lg:items-center' // design-ok: alvo de 44 px no próprio link

interface DadoProps {
  readonly rotulo: string
  readonly children: ReactNode
}

/** Um dado por linha: o rótulo numa coluna fixa, o valor ao lado (sobe para cima abaixo de 360 px). */
export function Dado({ rotulo, children }: DadoProps) {
  return (
    <div className="grid grid-cols-1 gap-0.5 py-2 first:pt-0 last:pb-0 min-[360px]:grid-cols-[8.5rem_minmax(0,1fr)] min-[360px]:gap-3">
      <dt className="text-meta text-muted-foreground min-[360px]:leading-6">{rotulo}</dt>
      <dd className="text-corpo min-w-0 font-medium break-words tabular-nums">
        {children}
      </dd>
    </div>
  )
}

interface ResumoDaFichaProps {
  /** Nome do bloco para o leitor de tela: "Resumo do talhão". */
  readonly rotulo: string
  /** Título da faixa da caixa, que também nomeia os dados: "Talhão". */
  readonly tituloDados: string
  /** Os Dado da ficha. */
  readonly dados: ReactNode
  readonly acao: ZonaDeAcaoProps
  /**
   * A peça própria da ficha, na largura toda, embaixo das duas zonas: a linha da
   * safra no talhão. É dado, não enfeite.
   */
  readonly faixa?: ReactNode
  /** Editar e Excluir da ficha: uma barra no alto da caixa, à direita. */
  readonly acoes?: ReactNode
}

export function ResumoDaFicha({
  rotulo,
  tituloDados,
  dados,
  acao,
  faixa,
  acoes,
}: ResumoDaFichaProps) {
  const dadosId = useId()
  return (
    <section
      aria-label={rotulo}
      className={cn(MOLDURA, 'grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]')}
    >
      {/* Faixa de título igual à das outras caixas (SuperficieTitulo): o nome e as ações. */}
      <div className="bg-muted/60 border-border flex min-h-12 min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-(--ring-reach) sm:px-6 lg:col-span-2">
        <h2 id={dadosId} className="text-corpo font-medium">
          {tituloDados}
        </h2>
        {acoes}
      </div>
      {/* Filetes explícitos (não divide-*): a faixa de baixo cruza as duas colunas. */}
      <div className="border-border min-w-0 border-b lg:border-r lg:border-b-0">
        <ZonaDeAcao {...acao} />
      </div>
      <div
        className={cn(
          'border-border min-w-0 p-4 sm:p-6',
          faixa && 'border-b lg:border-b-0',
        )}
      >
        <dl aria-labelledby={dadosId} className="divide-border divide-y">
          {dados}
        </dl>
      </div>
      {faixa && (
        <div className="border-border min-w-0 p-4 sm:p-6 lg:col-span-2 lg:border-t">
          {faixa}
        </div>
      )}
    </section>
  )
}
