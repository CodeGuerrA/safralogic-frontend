import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import type { Operacao, Talhao } from '@/api/tipos'
import { formatarArea } from '@/lib/formatadores'
import { hojeIso } from '@/lib/datas'
import { TabelaDados } from '@/components/TabelaDados'
import { BotaoDaSecao } from '@/components/Secao'
import { estaAtrasada } from '@/features/operacoes/situacao'
import { CelulaSituacao } from '@/features/operacoes/CelulasDeSituacao'

interface LinhaTalhao {
  readonly id: number
  readonly name: string
  readonly crop: string | null
  readonly area: number
  readonly atrasadas: number
  readonly pendentes: number
}

interface TalhoesDaFazendaProps {
  readonly talhoes: readonly Talhao[]
  readonly operacoes: readonly Operacao[] | undefined
  readonly carregando: boolean
  readonly aoCadastrar: () => void
}

/** Quem está atrasado primeiro, depois pelo nome. */
function ordemDeAtencao(a: LinhaTalhao, b: LinhaTalhao) {
  if (a.atrasadas !== b.atrasadas) return b.atrasadas - a.atrasadas
  return a.name.localeCompare(b.name, 'pt-BR', { numeric: true })
}

/**
 * Talhões da fazenda, para quem tem muitos: nome, cultura, área e a situação das
 * operações, com o atraso escrito. A lista abre com o que pede atenção no topo; busca
 * e 20 por página dão conta de fazendas com dezenas de talhões. O que fazer com a
 * operação atrasada (Remarcar) mora na ficha do talhão, para onde a linha leva.
 *
 * Sem talhão nenhum, o único vazio da ficha é o daqui, com o único botão de cadastrar.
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
          atrasadas: doTalhao.filter((o) => estaAtrasada(o, hoje)).length,
          pendentes: doTalhao.filter((o) => o.status === 'PENDING').length,
        }
      })
      .sort(ordemDeAtencao)
  }, [talhoes, operacoes])

  const colunas = useMemo<ColumnDef<LinhaTalhao, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Talhão',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        // A busca acha "soja"; no celular o texto diz o que é, porque a linha perde o cabeçalho.
        accessorKey: 'crop',
        header: 'Cultura',
        cell: ({ row }) =>
          row.original.crop || <span className="text-muted-foreground">Sem cultura</span>,
      },
      {
        accessorKey: 'area',
        header: 'Área',
        enableGlobalFilter: false,
        cell: ({ row }) => (
          <span className="tabular-nums">{formatarArea(row.original.area)}</span>
        ),
      },
      {
        id: 'situacao',
        header: 'Situação',
        enableGlobalFilter: false,
        accessorFn: (linha) => linha.atrasadas,
        cell: ({ row }) => (
          <CelulaSituacao
            atrasadas={row.original.atrasadas}
            pendentes={row.original.pendentes}
          />
        ),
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
        titulo: 'Nenhum talhão nesta fazenda',
        descricao: 'Cadastre o primeiro para registrar visitas, operações e análises.',
      }}
    />
  )
}
