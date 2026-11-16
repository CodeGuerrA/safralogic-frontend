import { AlertTriangle, Check } from 'lucide-react'
import type { Operacao } from '@/api/tipos'
import { formatarData } from '@/lib/formatadores'
import { cn } from '@/lib/utils'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import type { Situacao } from './agruparMarcas'
import { situacaoDe, TEXTO_SITUACAO } from './situacaoDaOperacao'

/*
 * O desenho das marcas da linha da safra: a marca de uma operação, o selo que repete o
 * estado em forma (nunca só em cor), a legenda e a lista que o leitor de tela lê no
 * lugar das marcas. A posição de cada marca vem da linha; aqui só se desenha.
 */

export const TAMANHO_MARCA = 32

/** Uma operação no trilho: ícone no tipo, preenchida se feita, tracejada se atrasada. */
export function MarcaDaOperacao({
  operacao,
  situacao,
  esquerda,
  topo,
}: {
  readonly operacao: Operacao
  readonly situacao: Situacao
  readonly esquerda: number
  readonly topo: number
}) {
  const { icone: Icone, cor, rotulo } = APARENCIA_OPERACAO[operacao.type]
  const feita = situacao === 'feita'
  return (
    <span
      aria-hidden
      title={`${rotulo}, ${formatarData(operacao.date)}, ${TEXTO_SITUACAO[situacao]}`}
      className={cn(
        'rounded-controle absolute grid place-items-center border-2',
        feita ? 'border-transparent text-white' : 'bg-card',
        situacao === 'atrasada' && 'border-dashed',
      )}
      style={{
        left: esquerda,
        top: topo,
        width: TAMANHO_MARCA,
        height: TAMANHO_MARCA,
        color: feita ? undefined : cor,
        borderColor: feita ? undefined : cor,
        backgroundColor: feita ? cor : undefined,
      }}
    >
      <Icone className="size-4" />
      <Selo situacao={situacao} />
    </span>
  )
}

/** A legenda repete a forma da marca (quadrado, contorno, tracejado e o selo), em neutro. */
export function LegendaDasMarcas({ comGrupo }: { readonly comGrupo: boolean }) {
  return (
    <ul
      aria-hidden
      className="text-meta text-muted-foreground mt-3 flex flex-wrap gap-x-5 gap-y-1"
    >
      <li className="flex items-center gap-2">
        <Amostra situacao="feita" />
        Feita
      </li>
      <li className="flex items-center gap-2">
        <Amostra situacao="afazer" />A fazer
      </li>
      <li className="flex items-center gap-2">
        <Amostra situacao="atrasada" />
        Atrasada
      </li>
      {comGrupo && (
        <li className="flex items-center gap-2">
          <span className="rounded-controle border-muted-foreground text-meta grid size-4 place-items-center border-2 font-semibold">
            N
          </span>
          Várias operações juntas, com o pior estado
        </li>
      )}
    </ul>
  )
}

/** O que o leitor de tela lê: as marcas são aria-hidden, esta lista as substitui. */
export function ListaDoLeitorDeTela({
  operacoes,
  hoje,
}: {
  readonly operacoes: readonly Operacao[]
  readonly hoje: string
}) {
  return (
    <ol className="sr-only">
      {operacoes.map((o) => (
        <li key={o.id}>
          {APARENCIA_OPERACAO[o.type].rotulo}, {formatarData(o.date)}, {o.hora},{' '}
          {TEXTO_SITUACAO[situacaoDe(o, hoje)]}
        </li>
      ))}
    </ol>
  )
}

function Amostra({ situacao }: { readonly situacao: 'feita' | 'afazer' | 'atrasada' }) {
  return (
    <span
      className={cn(
        'rounded-controle border-muted-foreground relative size-4 border-2',
        situacao === 'feita' && 'bg-muted-foreground',
        situacao === 'atrasada' && 'border-dashed',
      )}
    >
      {situacao !== 'afazer' && (
        <span
          className={cn(
            'absolute -right-1.5 -bottom-1.5 grid size-3 place-items-center rounded-full',
            situacao === 'feita'
              ? 'bg-success text-success-foreground'
              : 'bg-destructive text-destructive-foreground',
          )}
        >
          {situacao === 'feita' ? (
            <Check className="size-2" />
          ) : (
            <AlertTriangle className="size-2" />
          )}
        </span>
      )}
    </span>
  )
}

/** Selo no canto da marca: o estado também em forma, nunca só em cor. */
export function Selo({ situacao }: { readonly situacao: Situacao }) {
  if (situacao === 'pendente') return null
  return (
    <span
      className={cn(
        'absolute -right-1.5 -bottom-1.5 grid size-4 place-items-center rounded-full',
        situacao === 'atrasada'
          ? 'bg-destructive text-destructive-foreground'
          : 'bg-success text-success-foreground',
      )}
    >
      {situacao === 'atrasada' ? (
        <AlertTriangle className="size-2.5" />
      ) : (
        <Check className="size-2.5" />
      )}
    </span>
  )
}
