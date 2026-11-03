import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import type { Operacao, Talhao } from '@/api/tipos'
import { formatarArea, plural } from '@/lib/formatadores'
import { hojeIso } from '@/lib/datas'
import { cn } from '@/lib/utils'
import { TabelaDados } from '@/components/TabelaDados'
import { BotaoDaSecao } from '@/components/Secao'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import {
  estaAtrasada,
  proximaOperacao,
  quandoAcontece,
} from '@/features/operacoes/situacao'

interface LinhaTalhao {
  readonly id: number
  readonly name: string
  readonly crop: string | null
  readonly area: number
  readonly proxima: Operacao | undefined
  readonly atrasadas: number
  readonly feitas: number
  readonly total: number
}

interface TalhoesDaFazendaProps {
  readonly talhoes: readonly Talhao[]
  readonly operacoes: readonly Operacao[] | undefined
  readonly carregando: boolean
  readonly aoCadastrar: () => void
}

/** Atrasados primeiro, depois a próxima operação mais cedo, depois o nome. */
function ordemDeAtencao(a: LinhaTalhao, b: LinhaTalhao) {
  if (a.atrasadas !== b.atrasadas) return b.atrasadas - a.atrasadas
  const quandoA = a.proxima ? `${a.proxima.date} ${a.proxima.hora}` : '~'
  const quandoB = b.proxima ? `${b.proxima.date} ${b.proxima.hora}` : '~'
  if (quandoA !== quandoB) return quandoA.localeCompare(quandoB)
  return a.name.localeCompare(b.name, 'pt-BR', { numeric: true })
}

/**
 * Talhões da fazenda, para quem tem muitos: cada linha diz o que identifica
 * (nome e cultura), o tamanho, o que vem a seguir e como andam as operações,
 * com o atraso escrito em vermelho. A lista abre com o que pede atenção no
 * topo; busca e 20 por página dão conta de fazendas com dezenas de talhões.
 */
export function TalhoesDaFazenda({
  talhoes,
  operacoes,
  carregando,
  aoCadastrar,
}: TalhoesDaFazendaProps) {
  const linhas = useMemo<LinhaTalhao[]>(() => {
    const hoje = hojeIso()
    return talhoes
      .map((t) => {
        const doTalhao = (operacoes ?? []).filter((o) => o.fieldId === t.id)
        return {
          id: t.id,
          name: t.name,
          crop: t.crop,
          area: t.area,
          proxima: proximaOperacao(doTalhao),
          atrasadas: doTalhao.filter((o) => estaAtrasada(o, hoje)).length,
          feitas: doTalhao.filter((o) => o.status === 'COMPLETED').length,
          total: doTalhao.length,
        }
      })
      .sort(ordemDeAtencao)
  }, [talhoes, operacoes])

  const colunas = useMemo<ColumnDef<LinhaTalhao, unknown>[]>(
    () => [
      {
        // Nome e cultura no mesmo valor: a busca acha "soja" e ordenar segue pelo nome.
        id: 'talhao',
        accessorFn: (linha) => `${linha.name} ${linha.crop ?? ''}`,
        header: 'Talhão',
        cell: ({ row }) => (
          <span className="block min-w-0">
            <span className="block font-medium">{row.original.name}</span>
            <span className="text-meta text-muted-foreground block">
              {row.original.crop || 'Sem cultura'}
            </span>
          </span>
        ),
      },
      {
        accessorKey: 'area',
        header: 'Área',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatarArea(row.original.area)}</span>
        ),
      },
      {
        id: 'proxima',
        header: 'Próxima operação',
        accessorFn: (linha) =>
          linha.proxima ? `${linha.proxima.date} ${linha.proxima.hora}` : '~',
        cell: ({ row }) => {
          const { proxima } = row.original
          if (!proxima) {
            return <span className="text-muted-foreground">Nenhuma agendada</span>
          }
          const atrasada = estaAtrasada(proxima)
          return (
            <span className="block">
              <span className="block">{APARENCIA_OPERACAO[proxima.type].rotulo}</span>
              <span
                className={cn(
                  'text-meta block tabular-nums',
                  atrasada
                    ? 'text-destructive-strong font-medium'
                    : proxima.date === hojeIso()
                      ? 'text-warning-strong font-medium'
                      : 'text-muted-foreground',
                )}
              >
                {quandoAcontece(proxima)}
              </span>
            </span>
          )
        },
      },
      {
        id: 'operacoes',
        header: 'Operações',
        accessorFn: (linha) => linha.atrasadas,
        cell: ({ row }) => {
          const { feitas, total, atrasadas } = row.original
          if (total === 0) {
            return <span className="text-muted-foreground">Nenhuma</span>
          }
          return (
            <span className="block tabular-nums">
              <span className="block">
                {feitas} de {total} {plural(total, 'feita', 'feitas')}
              </span>
              {atrasadas > 0 && (
                <span className="text-meta text-destructive-strong block font-medium">
                  {atrasadas} {plural(atrasadas, 'atrasada', 'atrasadas')}
                </span>
              )}
            </span>
          )
        },
      },
    ],
    [],
  )

  return (
    <TabelaDados
      dados={carregando ? undefined : linhas}
      colunas={colunas}
      carregando={carregando}
      placeholderBusca="Buscar talhão ou cultura"
      hrefLinha={(linha) => `/talhoes/${linha.id}`}
      porPagina={20}
      ferramentas={
        <BotaoDaSecao
          acao={{ rotulo: 'Cadastrar talhão', aoClicar: aoCadastrar, principal: true }}
        />
      }
      vazio={{
        titulo: 'Nenhum talhão cadastrado',
        descricao:
          'É no talhão que ficam as visitas, as operações e as análises de solo.',
      }}
    />
  )
}
