import { useMemo, useState } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
import {
  listarFazendas,
  listarProdutores,
  listarTalhoes,
  listarOperacoes,
  excluirFazenda,
} from '@/api/recursos'
import type { Fazenda } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { formatarArea } from '@/lib/formatadores'
import { useCrudDialogs } from '@/hooks/useCrudDialogs'
import { TabelaDados } from '@/components/TabelaDados'
import type { FiltroDaLista, OrdenacaoDaLista } from '@/components/filtrosDaLista'
import { EstadoErro } from '@/components/EstadoErro'
import { AcoesLinha } from '@/components/AcoesLinha'
import { BotaoDaSecao } from '@/components/Secao'
import { Superficie } from '@/components/ui/superficie'
import { atrasadasPorTalhao } from '@/features/operacoes/situacao'
import { CelulaAtrasos } from '@/features/operacoes/CelulasDeSituacao'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { FazendaFormDialog } from '@/features/fazendas/FazendaFormDialog'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

const SEM_CIDADE = '(sem cidade)'

const ORDENACOES: OrdenacaoDaLista[] = [
  { valor: 'atrasos', rotulo: 'Atrasadas primeiro' },
  { valor: 'nome', rotulo: 'Nome A–Z', coluna: 'name' },
  {
    valor: 'maior-area',
    rotulo: 'Maior área total',
    coluna: 'areaTotal',
    decrescente: true,
  },
  {
    valor: 'mais-talhoes',
    rotulo: 'Mais talhões',
    coluna: 'fieldCount',
    decrescente: true,
  },
]

/** Fazenda com os dados que a tela mostra mas que vêm de outros recursos. */
interface FazendaNaTela extends Fazenda {
  produtor: string
  areaTotal: number
  atrasadas: number
}

export function FazendasPage() {
  const queryClient = useQueryClient()

  const [fazendas, produtores, talhoes, operacoes] = useQueries({
    queries: [
      { queryKey: ['fazendas'], queryFn: listarFazendas },
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
      { queryKey: ['operacoes'], queryFn: listarOperacoes },
    ],
  })

  // Sem as operações a coluna diria "Em dia" sem ser verdade: erro também.
  const erro = fazendas.error ?? produtores.error ?? talhoes.error ?? operacoes.error

  const {
    formAberto,
    itemForm,
    aoMudarFormAberto,
    abrirCriar,
    abrirEditar,
    itemExclusao,
    abrirExclusao,
    aoMudarExclusaoAberta,
  } = useCrudDialogs<Fazenda>()
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!itemExclusao) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirFazenda(itemExclusao.id)
      await queryClient.invalidateQueries({ queryKey: ['fazendas'] })
      aoMudarExclusaoAberta(false)
      toast.success('Fazenda excluída', { description: itemExclusao.name })
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError ? error.message : 'Não foi possível excluir a fazenda.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  /*
   * Join no cliente: a fazenda traz producerId, não o produtor. A área total
   * também não existe no backend — é a soma dos talhões dela.
   *
   * O total de talhões, esse SIM vem pronto (FarmResponse.fieldCount), então
   * não é recontado aqui.
   */
  const linhas = useMemo<FazendaNaTela[]>(() => {
    const nomePorProdutor = new Map((produtores.data ?? []).map((p) => [p.id, p.name]))

    const areaPorFazenda = new Map<number, number>()
    const atrasadasPorFazenda = new Map<number, number>()
    const porTalhao = atrasadasPorTalhao(operacoes.data ?? [])
    for (const t of talhoes.data ?? []) {
      areaPorFazenda.set(t.farmId, (areaPorFazenda.get(t.farmId) ?? 0) + t.area)
      const atrasadas = porTalhao.get(t.id) ?? 0
      atrasadasPorFazenda.set(
        t.farmId,
        (atrasadasPorFazenda.get(t.farmId) ?? 0) + atrasadas,
      )
    }

    // Quem tem atraso primeiro; o resto em ordem de nome.
    return (fazendas.data ?? [])
      .map((f) => ({
        ...f,
        produtor: nomePorProdutor.get(f.producerId) ?? '—',
        areaTotal: areaPorFazenda.get(f.id) ?? 0,
        atrasadas: atrasadasPorFazenda.get(f.id) ?? 0,
      }))
      .sort((a, b) => b.atrasadas - a.atrasadas || a.name.localeCompare(b.name, 'pt-BR'))
  }, [fazendas.data, produtores.data, talhoes.data, operacoes.data])

  const colunas = useMemo<ColumnDef<FazendaNaTela, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Fazenda',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: 'produtor',
        header: 'Produtor',
      },
      {
        id: 'local',
        header: 'Cidade',
        accessorFn: (f) => [f.city, f.state].filter(Boolean).join(', '),
        cell: ({ getValue }) =>
          (getValue() as string) || (
            <span className="text-muted-foreground">Sem cidade</span>
          ),
      },
      {
        accessorKey: 'fieldCount',
        header: 'Talhões',
        // Talhões e área saem abaixo de 1280 px (estão na ficha): a 1024 a tabela rolava de lado.
        meta: { celular: 'oculta', aPartirDe: 'xl' },
        cell: ({ row }) =>
          row.original.fieldCount === 0 ? (
            <span className="text-muted-foreground">Nenhum</span>
          ) : (
            <span className="tabular-nums">{row.original.fieldCount}</span>
          ),
      },
      {
        accessorKey: 'areaTotal',
        header: 'Área total',
        meta: { celular: 'oculta', aPartirDe: 'xl' },
        cell: ({ row }) =>
          row.original.areaTotal > 0 ? (
            <span className="tabular-nums">{formatarArea(row.original.areaTotal)}</span>
          ) : (
            <span className="text-muted-foreground">Sem talhão</span>
          ),
      },
      {
        accessorKey: 'atrasadas',
        header: 'Operações',
        cell: ({ row }) => <CelulaAtrasos atrasadas={row.original.atrasadas} />,
      },
    ],
    [],
  )

  const filtros = useMemo<FiltroDaLista<FazendaNaTela>[]>(() => {
    const porNome = (a: { rotulo: string }, b: { rotulo: string }) =>
      a.rotulo.localeCompare(b.rotulo, 'pt-BR')
    const cidadeDe = (f: Fazenda) => [f.city, f.state].filter(Boolean).join(', ')
    const cidades = [...new Set((fazendas.data ?? []).map(cidadeDe).filter(Boolean))]
      .map((c) => ({ valor: c, rotulo: c }))
      .sort(porNome)
    return [
      {
        id: 'produtor',
        rotulo: 'Produtor',
        todas: 'Todos os produtores',
        opcoes: (produtores.data ?? [])
          .map((p) => ({ valor: String(p.id), rotulo: p.name }))
          .sort(porNome),
        valorDe: (f) => String(f.producerId),
      },
      {
        id: 'cidade',
        rotulo: 'Cidade',
        todas: 'Todas as cidades',
        opcoes: [...cidades, { valor: SEM_CIDADE, rotulo: 'Sem cidade' }],
        valorDe: (f) => cidadeDe(f) || SEM_CIDADE,
      },
      {
        id: 'situacao',
        rotulo: 'Situação',
        todas: 'Todas as situações',
        opcoes: [
          { valor: 'atrasada', rotulo: 'Com operação atrasada' },
          { valor: 'em-dia', rotulo: 'Operações em dia' },
        ],
        valorDe: (f) => (f.atrasadas > 0 ? 'atrasada' : 'em-dia'),
      },
    ]
  }, [fazendas.data, produtores.data])

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar as fazendas"
        erro={erro}
        aoTentarDeNovo={() => {
          void fazendas.refetch()
          void produtores.refetch()
          void talhoes.refetch()
          void operacoes.refetch()
        }}
      />
    )
  }

  return (
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoPagina titulo="Fazendas" />

      {/* A lista numa superfície: busca e o único botão verde na mesma linha. */}
      <Superficie className="p-4 sm:p-6">
        <TabelaDados
          dados={linhas}
          colunas={colunas}
          carregando={fazendas.isPending || talhoes.isPending || operacoes.isPending}
          porPagina={20}
          filtros={filtros}
          ordenacoes={ORDENACOES}
          substantivo={{ singular: 'fazenda', plural: 'fazendas' }}
          ferramentas={
            <BotaoDaSecao
              acao={{
                rotulo: 'Cadastrar fazenda',
                aoClicar: abrirCriar,
                principal: true,
              }}
            />
          }
          placeholderBusca="Buscar por fazenda, produtor ou cidade"
          hrefLinha={(fazenda) => `/fazendas/${fazenda.id}`}
          acoes={(fazenda) => (
            <AcoesLinha
              descricao={fazenda.name}
              aoEditar={() => abrirEditar(fazenda)}
              aoExcluir={() => abrirExclusao(fazenda)}
            />
          )}
          vazio={{
            titulo: 'Nenhuma fazenda cadastrada',
            descricao: 'Cada fazenda pertence a um produtor e agrupa os talhões dele.',
          }}
        />
      </Superficie>

      <FazendaFormDialog
        aberto={formAberto}
        aoMudarAberto={aoMudarFormAberto}
        fazenda={itemForm}
        aoSalvar={(fazenda) =>
          toast.success('Fazenda salva', { description: fazenda.name })
        }
      />

      <ConfirmacaoExclusao
        aberto={!!itemExclusao}
        aoMudarAberto={aoMudarExclusaoAberta}
        titulo="Excluir fazenda"
        descricao={
          <>
            Excluir <strong>{itemExclusao?.name}</strong> apaga também os talhões e tudo o
            que foi registrado neles. Não dá para desfazer.
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />
    </div>
  )
}
