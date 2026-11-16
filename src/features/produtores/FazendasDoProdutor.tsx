import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import type { Fazenda, Operacao, Talhao } from '@/api/tipos'
import { formatarArea, plural } from '@/lib/formatadores'
import { hojeIso } from '@/lib/datas'
import { TabelaDados } from '@/components/TabelaDados'
import { BotaoDaSecao } from '@/components/Secao'
import { estaAtrasada } from '@/features/operacoes/situacao'
import { CelulaSituacao } from '@/features/operacoes/CelulasDeSituacao'

interface LinhaFazenda {
  readonly id: number
  readonly name: string
  readonly cidade: string
  readonly talhoes: number
  readonly area: number
  readonly atrasadas: number
  readonly pendentes: number
}

interface FazendasDoProdutorProps {
  readonly fazendas: readonly Fazenda[]
  readonly talhoes: readonly Talhao[]
  readonly operacoes: readonly Operacao[] | undefined
  readonly carregando: boolean
  readonly aoCadastrar: () => void
}

/**
 * Fazendas do produtor: nome, local, talhões, área e a situação (as atrasadas dos
 * talhões da fazenda somadas, escritas). Abre com as atrasadas no topo; busca e 20 por
 * página dão conta de produtor com muitas fazendas. Sem fazenda nenhuma, o único vazio
 * da ficha é o daqui, com o único botão de cadastrar.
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
        const dosTalhoes = (operacoes ?? []).filter((o) => ids.has(o.fieldId))
        return {
          id: f.id,
          name: f.name,
          cidade: [f.city, f.state].filter(Boolean).join(', '),
          talhoes: daFazenda.length,
          area: daFazenda.reduce((soma, t) => soma + t.area, 0),
          atrasadas: dosTalhoes.filter((o) => estaAtrasada(o, hoje)).length,
          pendentes: dosTalhoes.filter((o) => o.status === 'PENDING').length,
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
        accessorKey: 'name',
        header: 'Fazenda',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: 'cidade',
        header: 'Local',
        cell: ({ row }) =>
          row.original.cidade || (
            <span className="text-muted-foreground">Sem cidade</span>
          ),
      },
      {
        accessorKey: 'talhoes',
        header: 'Talhões',
        enableGlobalFilter: false,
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
        enableGlobalFilter: false,
        cell: ({ row }) =>
          row.original.talhoes === 0 ? (
            <span className="text-muted-foreground">Sem área</span>
          ) : (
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
      placeholderBusca="Buscar fazenda ou cidade"
      hrefLinha={(linha) => `/fazendas/${linha.id}`}
      porPagina={20}
      ferramentas={
        <BotaoDaSecao
          acao={{ rotulo: 'Cadastrar fazenda', aoClicar: aoCadastrar, principal: true }}
        />
      }
      vazio={{
        titulo: 'Nenhuma fazenda neste produtor',
        descricao: 'Cada fazenda agrupa os talhões do produtor.',
      }}
    />
  )
}
