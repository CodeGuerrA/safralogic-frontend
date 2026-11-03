import { useMemo, useState } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
import {
  listarFazendas,
  listarProdutores,
  listarTalhoes,
  listarOperacoes,
  excluirTalhao,
} from '@/api/recursos'
import type { Operacao, Talhao } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { contagemDaLista, formatarArea } from '@/lib/formatadores'
import { useCrudDialogs } from '@/lib/useCrudDialogs'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { AcoesLinha } from '@/components/AcoesLinha'
import { TalhaoFormDialog } from '@/features/talhoes/TalhaoFormDialog'
import { BotaoDaSecao } from '@/components/Secao'
import { Superficie } from '@/components/ui/superficie'
import { estaAtrasada, proximaOperacao } from '@/features/operacoes/situacao'
import { CelulaProximaOperacao } from '@/features/operacoes/CelulasDeSituacao'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

interface TalhaoNaTela extends Talhao {
  fazenda: string
  produtor: string
  proxima: Operacao | undefined
  atrasadas: number
}

export function TalhoesPage() {
  const queryClient = useQueryClient()

  const [talhoes, fazendas, produtores, operacoes] = useQueries({
    queries: [
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
      { queryKey: ['fazendas'], queryFn: listarFazendas },
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['operacoes'], queryFn: listarOperacoes },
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
        // Nome e cultura no mesmo valor: a busca acha "soja" e ordenar segue pelo nome.
        id: 'talhao',
        accessorFn: (talhao) => `${talhao.name} ${talhao.crop ?? ''}`,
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

  const areaTotal = (talhoes.data ?? []).reduce((soma, t) => soma + t.area, 0)

  const total = talhoes.data?.length
  const contagem = contagemDaLista(total, 'talhão', 'talhões', 'Nenhum cadastrado ainda')

  return (
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoPagina
        titulo="Talhões"
        descricao={total ? `${contagem}, ${formatarArea(areaTotal)} no total` : contagem}
      />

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
