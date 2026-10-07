import { useMemo, useState } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import {
  listarFazendas,
  listarProdutores,
  listarTalhoes,
  excluirFazenda,
} from '@/api/recursos'
import type { Fazenda } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { contagemDaLista, formatarArea } from '@/lib/formatadores'
import { useCrudDialogs } from '@/lib/useCrudDialogs'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { AcoesLinha } from '@/components/AcoesLinha'
import { Button } from '@/components/ui/button'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { FazendaFormDialog } from '@/features/fazendas/FazendaFormDialog'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

/** Fazenda com os dados que a tela mostra mas que vêm de outros recursos. */
interface FazendaNaTela extends Fazenda {
  produtor: string
  areaTotal: number
}

export function FazendasPage() {
  const queryClient = useQueryClient()

  const [fazendas, produtores, talhoes] = useQueries({
    queries: [
      { queryKey: ['fazendas'], queryFn: listarFazendas },
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
    ],
  })

  const erro = fazendas.error ?? produtores.error ?? talhoes.error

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
    for (const t of talhoes.data ?? []) {
      areaPorFazenda.set(t.farmId, (areaPorFazenda.get(t.farmId) ?? 0) + t.area)
    }

    return (fazendas.data ?? []).map((f) => ({
      ...f,
      produtor: nomePorProdutor.get(f.producerId) ?? '—',
      areaTotal: areaPorFazenda.get(f.id) ?? 0,
    }))
  }, [fazendas.data, produtores.data, talhoes.data])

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
        meta: { celular: 'oculta' },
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
        meta: { celular: 'oculta' },
        cell: ({ row }) =>
          row.original.areaTotal > 0 ? (
            <span className="tabular-nums">{formatarArea(row.original.areaTotal)}</span>
          ) : (
            <span className="text-muted-foreground">Sem talhão</span>
          ),
      },
    ],
    [],
  )

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar as fazendas"
        erro={erro}
        aoTentarDeNovo={() => {
          void fazendas.refetch()
          void produtores.refetch()
          void talhoes.refetch()
        }}
      />
    )
  }

  const total = fazendas.data?.length

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <CabecalhoPagina
        titulo="Fazendas"
        descricao={contagemDaLista(
          total,
          'fazenda cadastrada',
          'fazendas cadastradas',
          'Nenhuma cadastrada ainda',
        )}
        acao={
          total ? (
            <Button size="lg" onClick={abrirCriar}>
              <Plus aria-hidden />
              Cadastrar fazenda
            </Button>
          ) : null
        }
      />

      <TabelaDados
        dados={linhas}
        colunas={colunas}
        carregando={fazendas.isPending}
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
          acao: (
            <Button size="lg" onClick={abrirCriar}>
              <Plus aria-hidden />
              Cadastrar a primeira fazenda
            </Button>
          ),
        }}
      />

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
