import { useMemo, useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
import { ApiError } from '@/data/erro-da-api'
import { fazendasOptions } from '@/features/fazendas/data/consultas'
import { operacoesOptions, type Operacao } from '@/features/operacoes/data/consultas'
import { produtoresOptions } from '@/features/produtores/data/consultas'
import {
  talhoesOptions,
  useAtualizarTalhoes,
  useExcluirTalhao,
  useRestaurarTalhao,
  type Talhao,
} from '@/features/talhoes/data/lista'
import { formatarArea } from '@/lib/formatadores'
import { useCrudDialogs } from '@/lib/useCrudDialogs'
import {
  avisarExclusaoComDesfazer,
  DESCRICAO_TALHAO_RESTAURADO,
} from '@/lib/desfazerExclusao'
import { TabelaDados } from '@/components/TabelaDados'
import type { FiltroDaLista, OrdenacaoDaLista } from '@/components/filtrosDaLista'
import { EstadoErro } from '@/components/EstadoErro'
import { AcoesLinha } from '@/components/AcoesLinha'
import { TalhaoFormDialog } from '@/features/talhoes/TalhaoFormDialog'
import { BotaoDaSecao } from '@/components/Secao'
import { Superficie } from '@/components/ui/superficie'
import { estaAtrasada, proximaOperacao } from '@/features/operacoes/situacao'
import { CelulaProximaOperacao } from '@/features/operacoes/CelulasDeSituacao'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

const SEM_CULTURA = '(sem cultura)'

const ORDENACOES: OrdenacaoDaLista[] = [
  { valor: 'atrasos', rotulo: 'Atrasadas primeiro' },
  { valor: 'nome', rotulo: 'Nome A–Z', coluna: 'talhao' },
  { valor: 'maior-area', rotulo: 'Maior área', coluna: 'area', decrescente: true },
  { valor: 'menor-area', rotulo: 'Menor área', coluna: 'area' },
  { valor: 'proxima', rotulo: 'Próxima operação', coluna: 'proxima' },
]

interface TalhaoNaTela extends Talhao {
  fazenda: string
  produtor: string
  produtorId: number | undefined
  proxima: Operacao | undefined
  atrasadas: number
}

export function TalhoesPage() {
  const excluir = useExcluirTalhao()
  const restaurar = useRestaurarTalhao()
  const atualizarTalhoes = useAtualizarTalhoes()

  const [talhoes, fazendas, produtores, operacoes] = useQueries({
    queries: [
      talhoesOptions(),
      fazendasOptions(),
      produtoresOptions(),
      operacoesOptions(),
    ],
  })

  // Sem as operações a coluna diria "Nenhuma agendada" sem ser verdade: erro também.
  const erro = talhoes.error ?? fazendas.error ?? produtores.error ?? operacoes.error

  const {
    formAberto,
    itemForm,
    aoMudarFormAberto,
    abrirCriar,
    abrirEditar,
    itemExclusao,
    abrirExclusao,
    aoMudarExclusaoAberta,
  } = useCrudDialogs<Talhao>()
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!itemExclusao) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluir.mutateAsync(itemExclusao.id)
      aoMudarExclusaoAberta(false)
      const { id, name } = itemExclusao
      avisarExclusaoComDesfazer({
        titulo: 'Talhão excluído',
        descricao: name,
        restaurar: () => restaurar.mutateAsync(id),
        aoRestaurar: atualizarTalhoes,
        tituloRestaurado: 'Talhão restaurado',
        descricaoRestaurado: DESCRICAO_TALHAO_RESTAURADO,
      })
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError ? error.message : 'Não foi possível excluir o talhão.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  /*
   * Join de dois níveis: talhão → fazenda → produtor. É o caso que mais
   * justifica carregar os três recursos em paralelo e cruzar por mapa, em vez
   * de uma requisição por linha.
   */
  const linhas = useMemo<TalhaoNaTela[]>(() => {
    const porFazenda = new Map((fazendas.data ?? []).map((f) => [f.id, f]))
    const nomePorProdutor = new Map((produtores.data ?? []).map((p) => [p.id, p.name]))

    const operacoesPorTalhao = new Map<number, Operacao[]>()
    for (const o of operacoes.data ?? []) {
      operacoesPorTalhao.set(o.fieldId, [...(operacoesPorTalhao.get(o.fieldId) ?? []), o])
    }

    // Quem tem atraso primeiro; o resto em ordem de nome.
    return (talhoes.data ?? [])
      .map((t) => {
        const fazenda = porFazenda.get(t.farmId)
        const doTalhao = operacoesPorTalhao.get(t.id) ?? []
        return {
          ...t,
          fazenda: fazenda?.name ?? '—',
          produtor: fazenda ? (nomePorProdutor.get(fazenda.producerId) ?? '—') : '—',
          produtorId: fazenda?.producerId,
          proxima: proximaOperacao(doTalhao),
          atrasadas: doTalhao.filter((o) => estaAtrasada(o)).length,
        }
      })
      .sort(
        (a, b) =>
          b.atrasadas - a.atrasadas ||
          a.name.localeCompare(b.name, 'pt-BR', { numeric: true }),
      )
  }, [talhoes.data, fazendas.data, produtores.data, operacoes.data])

  const colunas = useMemo<ColumnDef<TalhaoNaTela, unknown>[]>(
    () => [
      {
        id: 'talhao',
        accessorKey: 'name',
        header: 'Talhão',
        // "Talhão 01" não quebra em duas linhas.
        cell: ({ row }) => (
          <span className="font-medium whitespace-nowrap">{row.original.name}</span>
        ),
      },
      {
        // Coluna própria, não embaixo do nome (Carlos, 16/11/2026): um dado por coluna.
        // O texto entra na busca ("soja") porque a coluna é de texto.
        id: 'cultura',
        accessorFn: (talhao) => talhao.crop?.trim() || 'Sem cultura',
        header: 'Cultura',
        cell: ({ row }) =>
          row.original.crop?.trim() || (
            <span className="text-muted-foreground">Sem cultura</span>
          ),
      },
      {
        accessorKey: 'fazenda',
        header: 'Fazenda',
      },
      {
        // Sai abaixo de 1280 px: o produtor se deduz da fazenda e tem filtro próprio.
        accessorKey: 'produtor',
        header: 'Produtor',
        meta: { celular: 'oculta', aPartirDe: 'xl' },
      },
      {
        accessorKey: 'area',
        header: 'Área',
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums">
            {formatarArea(row.original.area)}
          </span>
        ),
      },
      {
        // O solo está na ficha; na lista entra o que decide para onde ir.
        id: 'proxima',
        header: 'Próxima operação',
        accessorFn: (talhao) =>
          talhao.proxima ? `${talhao.proxima.date} ${talhao.proxima.hora}` : '~',
        cell: ({ row }) => <CelulaProximaOperacao operacao={row.original.proxima} />,
      },
    ],
    [],
  )

  const filtros = useMemo<FiltroDaLista<TalhaoNaTela>[]>(() => {
    const porNome = (a: { rotulo: string }, b: { rotulo: string }) =>
      a.rotulo.localeCompare(b.rotulo, 'pt-BR', { numeric: true })
    const culturas = [
      ...new Set((talhoes.data ?? []).map((t) => t.crop?.trim()).filter(Boolean)),
    ]
      .map((c) => ({ valor: c as string, rotulo: c as string }))
      .sort(porNome)
    return [
      {
        id: 'fazenda',
        rotulo: 'Fazenda',
        todas: 'Todas as fazendas',
        opcoes: (fazendas.data ?? [])
          .map((f) => ({ valor: String(f.id), rotulo: f.name }))
          .sort(porNome),
        valorDe: (t) => String(t.farmId),
      },
      {
        id: 'produtor',
        rotulo: 'Produtor',
        todas: 'Todos os produtores',
        opcoes: (produtores.data ?? [])
          .map((p) => ({ valor: String(p.id), rotulo: p.name }))
          .sort(porNome),
        valorDe: (t) => String(t.produtorId ?? ''),
      },
      {
        id: 'cultura',
        rotulo: 'Cultura',
        todas: 'Todas as culturas',
        opcoes: [...culturas, { valor: SEM_CULTURA, rotulo: 'Sem cultura' }],
        valorDe: (t) => t.crop?.trim() || SEM_CULTURA,
      },
      {
        id: 'situacao',
        rotulo: 'Situação',
        todas: 'Todas as situações',
        opcoes: [
          { valor: 'atrasada', rotulo: 'Com operação atrasada' },
          { valor: 'em-dia', rotulo: 'Operações em dia' },
          { valor: 'sem-operacao', rotulo: 'Sem operação agendada' },
        ],
        valorDe: (t) =>
          t.atrasadas > 0 ? 'atrasada' : t.proxima ? 'em-dia' : 'sem-operacao',
      },
    ]
  }, [talhoes.data, fazendas.data, produtores.data])

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar os talhões"
        erro={erro}
        aoTentarDeNovo={() => {
          void talhoes.refetch()
          void fazendas.refetch()
          void produtores.refetch()
          void operacoes.refetch()
        }}
      />
    )
  }

  return (
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoPagina titulo="Talhões" />

      {/* A lista numa superfície: busca e o único botão verde na mesma linha. */}
      <Superficie className="p-4 sm:p-6">
        <TabelaDados
          dados={linhas}
          colunas={colunas}
          carregando={talhoes.isPending || operacoes.isPending}
          porPagina={20}
          ferramentas={
            <BotaoDaSecao
              acao={{ rotulo: 'Cadastrar talhão', aoClicar: abrirCriar, principal: true }}
            />
          }
          placeholderBusca="Buscar por talhão, fazenda ou cultura"
          filtros={filtros}
          ordenacoes={ORDENACOES}
          substantivo={{ singular: 'talhão', plural: 'talhões' }}
          hrefLinha={(talhao) => `/talhoes/${talhao.id}`}
          acoes={(talhao) => (
            <AcoesLinha
              descricao={talhao.name}
              aoEditar={() => abrirEditar(talhao)}
              aoExcluir={() => abrirExclusao(talhao)}
            />
          )}
          vazio={{
            titulo: 'Nenhum talhão cadastrado',
            descricao:
              'O talhão é onde tudo acontece: visitas, operações, laudos e safras.',
          }}
        />
      </Superficie>

      <TalhaoFormDialog
        aberto={formAberto}
        aoMudarAberto={aoMudarFormAberto}
        talhao={itemForm}
        aoSalvar={(talhao) => toast.success('Talhão salvo', { description: talhao.name })}
      />

      <ConfirmacaoExclusao
        aberto={!!itemExclusao}
        aoMudarAberto={aoMudarExclusaoAberta}
        titulo="Excluir talhão"
        descricao={
          <>
            Excluir <strong>{itemExclusao?.name}</strong> apaga também as visitas, as
            operações e as análises de solo dele. Não dá para desfazer.
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />
    </div>
  )
}
