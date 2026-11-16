import { useMemo, useState } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Mail } from 'lucide-react'
import { toast } from 'sonner'
import {
  listarFazendas,
  listarProdutores,
  listarTalhoes,
  listarOperacoes,
  excluirProdutor,
} from '@/api/recursos'
import type { Produtor } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { formatarTelefone } from '@/lib/formatadores'
import { useCrudDialogs } from '@/hooks/useCrudDialogs'
import { TabelaDados } from '@/components/TabelaDados'
import type { FiltroDaLista, OrdenacaoDaLista } from '@/components/filtrosDaLista'
import { EstadoErro } from '@/components/EstadoErro'
import { AcoesLinha } from '@/components/AcoesLinha'
import { Avatar } from '@/components/Avatar'
import { BotaoDaSecao } from '@/components/Secao'
import { Superficie } from '@/components/ui/superficie'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { ProdutorFormDialog } from '@/features/produtores/ProdutorFormDialog'
import { atrasadasPorTalhao } from '@/features/operacoes/situacao'
import { CelulaAtrasos } from '@/features/operacoes/CelulasDeSituacao'

const ORDENACOES: OrdenacaoDaLista[] = [
  { valor: 'atrasos', rotulo: 'Atrasados primeiro' },
  { valor: 'nome', rotulo: 'Nome A–Z', coluna: 'name' },
  {
    valor: 'mais-fazendas',
    rotulo: 'Mais fazendas',
    coluna: 'fazendas',
    decrescente: true,
  },
]

export function ProdutoresPage() {
  const queryClient = useQueryClient()

  const [produtores, fazendas, talhoes, operacoes] = useQueries({
    queries: [
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['fazendas'], queryFn: listarFazendas },
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
      { queryKey: ['operacoes'], queryFn: listarOperacoes },
    ],
  })

  // Sem talhões e operações a coluna diria "Em dia" sem ser verdade: erro também.
  const erro = produtores.error ?? fazendas.error ?? talhoes.error ?? operacoes.error

  const {
    formAberto,
    itemForm,
    aoMudarFormAberto,
    abrirCriar,
    abrirEditar,
    itemExclusao,
    abrirExclusao,
    aoMudarExclusaoAberta,
  } = useCrudDialogs<Produtor>()
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!itemExclusao) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirProdutor(itemExclusao.id)
      await queryClient.invalidateQueries({ queryKey: ['produtores'] })
      aoMudarExclusaoAberta(false)
      toast.success('Produtor excluído', { description: itemExclusao.name })
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível excluir o produtor.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  /* Quantas fazendas cada produtor tem — join no cliente, o backend não aninha. */
  const fazendasPorProdutor = useMemo(() => {
    const contagem = new Map<number, number>()
    for (const f of fazendas.data ?? []) {
      contagem.set(f.producerId, (contagem.get(f.producerId) ?? 0) + 1)
    }
    return contagem
  }, [fazendas.data])

  /* Operações atrasadas de cada produtor: talhão → fazenda → produtor. */
  const atrasadasPorProdutor = useMemo(() => {
    const porTalhao = atrasadasPorTalhao(operacoes.data ?? [])
    const produtorDaFazenda = new Map(
      (fazendas.data ?? []).map((f) => [f.id, f.producerId]),
    )
    const contagem = new Map<number, number>()
    for (const t of talhoes.data ?? []) {
      const atrasadas = porTalhao.get(t.id)
      const produtorId = produtorDaFazenda.get(t.farmId)
      if (atrasadas && produtorId !== undefined) {
        contagem.set(produtorId, (contagem.get(produtorId) ?? 0) + atrasadas)
      }
    }
    return contagem
  }, [operacoes.data, fazendas.data, talhoes.data])

  /* Quem tem atraso primeiro; o resto em ordem de nome. */
  const linhas = useMemo(
    () =>
      produtores.data &&
      [...produtores.data].sort(
        (a, b) =>
          (atrasadasPorProdutor.get(b.id) ?? 0) - (atrasadasPorProdutor.get(a.id) ?? 0) ||
          a.name.localeCompare(b.name, 'pt-BR'),
      ),
    [produtores.data, atrasadasPorProdutor],
  )

  const colunas = useMemo<ColumnDef<Produtor, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Produtor',
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-3">
            <Avatar nome={row.original.name} />
            <span className="min-w-0 font-medium break-words">{row.original.name}</span>
          </span>
        ),
      },
      {
        accessorKey: 'whatsapp',
        header: 'WhatsApp',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatarTelefone(row.original.whatsapp)}</span>
        ),
      },
      {
        accessorKey: 'email',
        header: 'E-mail',
        meta: { celular: 'oculta' },
        cell: ({ row }) =>
          row.original.email ? (
            <a
              href={`mailto:${row.original.email}`}
              className="text-primary hover:text-primary-hover inline-flex items-center gap-1.5 transition-colors"
            >
              <Mail className="size-3.5" aria-hidden />
              {row.original.email}
            </a>
          ) : (
            <span className="text-muted-foreground">Sem e-mail</span>
          ),
      },
      {
        id: 'fazendas',
        header: 'Fazendas',
        accessorFn: (produtor) => fazendasPorProdutor.get(produtor.id) ?? 0,
        meta: { celular: 'oculta' },
        cell: ({ row }) => {
          const total = fazendasPorProdutor.get(row.original.id) ?? 0
          return total === 0 ? (
            <span className="text-muted-foreground">Nenhuma</span>
          ) : (
            <span className="tabular-nums">{total}</span>
          )
        },
      },
      {
        id: 'operacoes',
        header: 'Operações',
        accessorFn: (produtor) => atrasadasPorProdutor.get(produtor.id) ?? 0,
        cell: ({ row }) => (
          <CelulaAtrasos atrasadas={atrasadasPorProdutor.get(row.original.id) ?? 0} />
        ),
      },
    ],
    [fazendasPorProdutor, atrasadasPorProdutor],
  )

  const filtros = useMemo<FiltroDaLista<Produtor>[]>(
    () => [
      {
        id: 'situacao',
        rotulo: 'Situação',
        todas: 'Todas as situações',
        opcoes: [
          { valor: 'atrasada', rotulo: 'Com operação atrasada' },
          { valor: 'em-dia', rotulo: 'Operações em dia' },
        ],
        valorDe: (p) =>
          (atrasadasPorProdutor.get(p.id) ?? 0) > 0 ? 'atrasada' : 'em-dia',
      },
      {
        id: 'fazendas',
        rotulo: 'Fazendas',
        todas: 'Com ou sem fazendas',
        opcoes: [
          { valor: 'com', rotulo: 'Com fazendas' },
          { valor: 'sem', rotulo: 'Sem fazendas' },
        ],
        valorDe: (p) => ((fazendasPorProdutor.get(p.id) ?? 0) > 0 ? 'com' : 'sem'),
      },
    ],
    [atrasadasPorProdutor, fazendasPorProdutor],
  )

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar os produtores"
        erro={erro}
        aoTentarDeNovo={() => {
          void produtores.refetch()
          void fazendas.refetch()
          void talhoes.refetch()
          void operacoes.refetch()
        }}
      />
    )
  }

  return (
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoPagina titulo="Produtores" />

      {/* A lista numa superfície: busca e o único botão verde na mesma linha. */}
      <Superficie className="p-4 sm:p-6">
        <TabelaDados
          dados={linhas}
          colunas={colunas}
          carregando={produtores.isPending || talhoes.isPending || operacoes.isPending}
          porPagina={20}
          filtros={filtros}
          ordenacoes={ORDENACOES}
          substantivo={{ singular: 'produtor', plural: 'produtores' }}
          ferramentas={
            <BotaoDaSecao
              acao={{
                rotulo: 'Cadastrar produtor',
                aoClicar: abrirCriar,
                principal: true,
              }}
            />
          }
          placeholderBusca="Buscar por nome, telefone ou e-mail"
          recuoCelular
          hrefLinha={(produtor) => `/produtores/${produtor.id}`}
          acoes={(produtor) => (
            <AcoesLinha
              descricao={produtor.name}
              aoEditar={() => abrirEditar(produtor)}
              aoExcluir={() => abrirExclusao(produtor)}
            />
          )}
          vazio={{
            titulo: 'Nenhum produtor cadastrado',
            descricao:
              'Comece pelo produtor: depois dele vêm as fazendas, os talhões e as recomendações.',
          }}
        />
      </Superficie>

      <ProdutorFormDialog
        aberto={formAberto}
        aoMudarAberto={aoMudarFormAberto}
        produtor={itemForm}
        aoSalvar={(produtor) =>
          toast.success('Produtor salvo', { description: produtor.name })
        }
      />

      <ConfirmacaoExclusao
        aberto={!!itemExclusao}
        aoMudarAberto={aoMudarExclusaoAberta}
        titulo="Excluir produtor"
        descricao={
          <>
            Excluir <strong>{itemExclusao?.name}</strong> apaga também as fazendas, os
            talhões e tudo o que foi registrado neles. Não dá para desfazer.
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />
    </div>
  )
}
