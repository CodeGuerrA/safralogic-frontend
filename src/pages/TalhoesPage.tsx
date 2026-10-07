import { useMemo, useState } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import {
  listarFazendas,
  listarProdutores,
  listarTalhoes,
  excluirTalhao,
} from '@/api/recursos'
import type { Talhao } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { contagemDaLista, formatarArea } from '@/lib/formatadores'
import { useCrudDialogs } from '@/lib/useCrudDialogs'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { AcoesLinha } from '@/components/AcoesLinha'
import { TalhaoFormDialog } from '@/features/talhoes/TalhaoFormDialog'
import { Button } from '@/components/ui/button'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

interface TalhaoNaTela extends Talhao {
  fazenda: string
  produtor: string
}

export function TalhoesPage() {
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
      toast.success('Talhão excluído', { description: itemExclusao.name })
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
      },
      {
        accessorKey: 'produtor',
        header: 'Produtor',
        meta: { celular: 'oculta' },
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
        meta: { celular: 'oculta' },
        cell: ({ row }) =>
          row.original.crop || <span className="text-muted-foreground">Sem cultura</span>,
      },
      {
        accessorKey: 'soilType',
        header: 'Solo',
        meta: { celular: 'oculta' },
      },
    ],
    [],
  )

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar os talhões"
        erro={erro}
        aoTentarDeNovo={() => {
          void talhoes.refetch()
          void fazendas.refetch()
          void produtores.refetch()
        }}
      />
    )
  }

  const areaTotal = (talhoes.data ?? []).reduce((soma, t) => soma + t.area, 0)

  const total = talhoes.data?.length
  const contagem = contagemDaLista(total, 'talhão', 'talhões', 'Nenhum cadastrado ainda')

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <CabecalhoPagina
        titulo="Talhões"
        descricao={total ? `${contagem}, ${formatarArea(areaTotal)} no total` : contagem}
        acao={
          total ? (
            <Button size="lg" onClick={abrirCriar}>
              <Plus aria-hidden />
              Cadastrar talhão
            </Button>
          ) : null
        }
      />

      <TabelaDados
        dados={linhas}
        colunas={colunas}
        carregando={talhoes.isPending}
        placeholderBusca="Buscar por talhão, fazenda ou cultura"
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
            'O talhão é onde tudo acontece: visitas, operações, análise de solo e ciclos.',
          acao: (
            <Button size="lg" onClick={abrirCriar}>
              <Plus aria-hidden />
              Cadastrar o primeiro talhão
            </Button>
          ),
        }}
      />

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
