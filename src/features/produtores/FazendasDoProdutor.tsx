import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import type { Fazenda, Operacao, Talhao } from '@/api/tipos'
import { formatarArea, plural } from '@/lib/formatadores'
import { hojeIso } from '@/lib/datas'
import { TabelaDados } from '@/components/TabelaDados'
import { BotaoDaSecao } from '@/components/Secao'
import { estaAtrasada } from '@/features/operacoes/situacao'

interface LinhaFazenda {
  readonly id: number
  readonly name: string
  readonly cidade: string
  readonly talhoes: number
  readonly area: number
  readonly atrasadas: number
}

interface FazendasDoProdutorProps {
  readonly fazendas: readonly Fazenda[]
  readonly talhoes: readonly Talhao[]
  readonly operacoes: readonly Operacao[] | undefined
  readonly carregando: boolean
  readonly aoCadastrar: () => void
}

/**
 * Fazendas do produtor: o que identifica (nome e cidade), o tamanho (talhões
 * e área) e se há operação atrasada, escrita em vermelho. Abre com as
 * atrasadas no topo; busca e 20 por página dão conta de produtor com muitas
 * fazendas.
 */
export function FazendasDoProdutor({
  fazendas,
  talhoes,
  operacoes,
  carregando,
  aoCadastrar,
}: FazendasDoProdutorProps) {
  const linhas = useMemo<LinhaFazenda[]>(() => {
    const hoje = hojeIso()
    return fazendas
      .map((f) => {
        const daFazenda = talhoes.filter((t) => t.farmId === f.id)
        const ids = new Set(daFazenda.map((t) => t.id))
        return {
          id: f.id,
          name: f.name,
          cidade: [f.city, f.state].filter(Boolean).join(', '),
          talhoes: daFazenda.length,
          area: daFazenda.reduce((soma, t) => soma + t.area, 0),
          atrasadas: (operacoes ?? []).filter(
            (o) => ids.has(o.fieldId) && estaAtrasada(o, hoje),
          ).length,
        }
      })
      .sort(
        (a, b) =>
          b.atrasadas - a.atrasadas ||
          a.name.localeCompare(b.name, 'pt-BR', { numeric: true }),
      )
  }, [fazendas, talhoes, operacoes])

  const colunas = useMemo<ColumnDef<LinhaFazenda, unknown>[]>(
    () => [
      {
        // Nome e cidade no mesmo valor: a busca acha "Rio Verde" e ordenar segue pelo nome.
        id: 'fazenda',
        accessorFn: (linha) => `${linha.name} ${linha.cidade}`,
        header: 'Fazenda',
        cell: ({ row }) => (
          <span className="block min-w-0">
            <span className="block font-medium">{row.original.name}</span>
            <span className="text-meta text-muted-foreground block">
              {row.original.cidade || 'Sem cidade'}
            </span>
          </span>
        ),
      },
      {
        accessorKey: 'talhoes',
        header: 'Talhões',
        // O valor diz o que é: no celular a linha vira bloco e perde o cabeçalho.
        cell: ({ row }) =>
          row.original.talhoes === 0 ? (
            <span className="text-muted-foreground">Nenhum talhão</span>
          ) : (
            <span className="tabular-nums">
              {row.original.talhoes} {plural(row.original.talhoes, 'talhão', 'talhões')}
            </span>
          ),
      },
      {
        accessorKey: 'area',
        header: 'Área',
        cell: ({ row }) =>
          row.original.talhoes === 0 ? (
            <span className="text-muted-foreground">Sem área</span>
          ) : (
            <span className="tabular-nums">{formatarArea(row.original.area)}</span>
          ),
      },
      {
        accessorKey: 'atrasadas',
        header: 'Operações',
        cell: ({ row }) =>
          row.original.atrasadas > 0 ? (
            <span className="text-destructive-strong font-medium tabular-nums">
              {row.original.atrasadas}{' '}
              {plural(row.original.atrasadas, 'atrasada', 'atrasadas')}
            </span>
          ) : (
            <span className="text-muted-foreground">Em dia</span>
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
      placeholderBusca="Buscar fazenda ou cidade"
      hrefLinha={(linha) => `/fazendas/${linha.id}`}
      porPagina={20}
      ferramentas={
        <BotaoDaSecao
          acao={{ rotulo: 'Cadastrar fazenda', aoClicar: aoCadastrar, principal: true }}
        />
      }
      vazio={{
        titulo: 'Nenhuma fazenda cadastrada',
        descricao: 'Cada fazenda agrupa os talhões do produtor.',
      }}
    />
  )
}
