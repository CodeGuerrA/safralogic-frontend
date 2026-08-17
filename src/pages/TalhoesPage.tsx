import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Plus, Sprout } from 'lucide-react'
import {
  listarFazendas,
  listarProdutores,
  listarTalhoes,
  excluirTalhao,
} from '@/api/recursos'
import type { Talhao } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { formatarArea } from '@/lib/formatadores'
import { useCrudDialogs } from '@/lib/useCrudDialogs'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { AcoesLinha } from '@/components/AcoesLinha'
import { AreaPorCultura } from '@/features/talhoes/AreaPorCultura'
import { TalhaoFormDialog } from '@/features/talhoes/TalhaoFormDialog'
import { Button } from '@/components/ui/button'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'

interface TalhaoNaTela extends Talhao {
  fazenda: string
  produtor: string
}

export function TalhoesPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [talhoes, fazendas, produtores] = useQueries({
    queries: [
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
      { queryKey: ['fazendas'], queryFn: listarFazendas },
      { queryKey: ['produtores'], queryFn: listarProdutores },
    ],
  })

  const erro = talhoes.error ?? fazendas.error ?? produtores.error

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
      await excluirTalhao(itemExclusao.id)
      await queryClient.invalidateQueries({ queryKey: ['talhoes'] })
      aoMudarExclusaoAberta(false)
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

    return (talhoes.data ?? []).map((t) => {
      const fazenda = porFazenda.get(t.farmId)
      return {
        ...t,
        fazenda: fazenda?.name ?? '—',
        produtor: fazenda ? (nomePorProdutor.get(fazenda.producerId) ?? '—') : '—',
      }
    })
  }, [talhoes.data, fazendas.data, produtores.data])

  const colunas = useMemo<ColumnDef<TalhaoNaTela, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Talhão',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: 'fazenda',
        header: 'Fazenda',
        cell: ({ row }) => (
          <span className="text-muted-foreground">{row.original.fazenda}</span>
        ),
      },
      {
        accessorKey: 'produtor',
        header: 'Produtor',
        cell: ({ row }) => (
          <span className="text-muted-foreground">{row.original.produtor}</span>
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
        accessorKey: 'crop',
        header: 'Cultura atual',
        cell: ({ row }) =>
          row.original.crop ? (
            <span className="bg-success-subtle text-success-strong inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold">
              <Sprout className="size-3.5" aria-hidden />
              {row.original.crop}
            </span>
          ) : (
            <span className="text-muted-foreground text-xs">Sem cultura</span>
          ),
      },
      {
        accessorKey: 'soilType',
        header: 'Solo',
        cell: ({ row }) => (
          <span className="text-muted-foreground text-sm">{row.original.soilType}</span>
        ),
      },
    ],
    [],
  )

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar os talhões"
        mensagem={erro.message}
        aoTentarDeNovo={() => {
          void talhoes.refetch()
          void fazendas.refetch()
          void produtores.refetch()
        }}
      />
    )
  }

  const areaTotal = (talhoes.data ?? []).reduce((soma, t) => soma + t.area, 0)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {talhoes.data
            ? `${talhoes.data.length} ${talhoes.data.length === 1 ? 'talhão' : 'talhões'} · ${formatarArea(areaTotal)} no total`
            : 'Carregando...'}
        </p>
        <Button onClick={abrirCriar}>
          <Plus aria-hidden />
          Novo talhão
        </Button>
      </div>

      {/*
        Distribuição de área antes da tabela: a tabela responde "quais talhões
        eu tenho", o gráfico responde "onde está minha área" — que é a pergunta
        de planejamento, e nenhuma tabela de 7 linhas entrega de relance.
      */}
      <section className="border-border bg-card rounded-xl border p-5 shadow-sm">
        <h2 className="mb-1 font-semibold">Área por cultura</h2>
        <AreaPorCultura talhoes={talhoes.data} carregando={talhoes.isPending} />
      </section>

      <TabelaDados
        dados={linhas}
        colunas={colunas}
        carregando={talhoes.isPending}
        placeholderBusca="Buscar por talhão, fazenda, produtor ou cultura..."
        aoClicarLinha={(talhao) => navigate(`/talhoes/${talhao.id}`)}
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
            'O talhão é onde tudo acontece: visitas, operações, análise de solo e ciclos.',
          acao: (
            <Button onClick={abrirCriar}>
              <Plus aria-hidden />
              Cadastrar o primeiro
            </Button>
          ),
        }}
      />

      <TalhaoFormDialog
        aberto={formAberto}
        aoMudarAberto={aoMudarFormAberto}
        talhao={itemForm}
        aoSalvar={() => {}}
      />

      <ConfirmacaoExclusao
        aberto={!!itemExclusao}
        aoMudarAberto={aoMudarExclusaoAberta}
        titulo="Excluir talhão"
        descricao={
          <>
            Deseja realmente excluir <strong>{itemExclusao?.name}</strong>? Esta ação não
            pode ser desfeita.
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />
    </div>
  )
}
