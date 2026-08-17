import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Mail, Plus } from 'lucide-react'
import { listarFazendas, listarProdutores, excluirProdutor } from '@/api/recursos'
import type { Produtor } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { formatarDocumento, formatarTelefone } from '@/lib/formatadores'
import { useCrudDialogs } from '@/lib/useCrudDialogs'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { AcoesLinha } from '@/components/AcoesLinha'
import { Avatar } from '@/components/Avatar'
import { Button } from '@/components/ui/button'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { ProdutorFormDialog } from '@/features/produtores/ProdutorFormDialog'

export function ProdutoresPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [produtores, fazendas] = useQueries({
    queries: [
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['fazendas'], queryFn: listarFazendas },
    ],
  })

  const erro = produtores.error ?? fazendas.error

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

  const colunas = useMemo<ColumnDef<Produtor, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Produtor',
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <Avatar nome={row.original.name} />
            <span className="font-medium">{row.original.name}</span>
          </div>
        ),
      },
      {
        accessorKey: 'document',
        header: 'Documento',
        cell: ({ row }) => (
          <span className="text-muted-foreground tabular-nums">
            {formatarDocumento(row.original.document)}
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
        cell: ({ row }) =>
          row.original.email ? (
            <a
              href={`mailto:${row.original.email}`}
              onClick={(e) => e.stopPropagation()}
              className="text-primary hover:text-primary-hover inline-flex items-center gap-1.5 transition-colors"
            >
              <Mail className="size-3.5" aria-hidden />
              {row.original.email}
            </a>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: 'fazendas',
        header: 'Fazendas',
        enableSorting: false,
        cell: ({ row }) => {
          const total = fazendasPorProdutor.get(row.original.id) ?? 0
          return (
            <span className="bg-primary-subtle text-accent-foreground rounded-full px-2.5 py-1 text-xs font-semibold">
              {total}
            </span>
          )
        },
      },
    ],
    [fazendasPorProdutor],
  )

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar os produtores"
        mensagem={erro.message}
        aoTentarDeNovo={() => {
          void produtores.refetch()
          void fazendas.refetch()
        }}
      />
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {produtores.data
            ? `${produtores.data.length} produtor${produtores.data.length === 1 ? '' : 'es'} cadastrado${produtores.data.length === 1 ? '' : 's'}`
            : 'Carregando...'}
        </p>
        <Button onClick={abrirCriar}>
          <Plus aria-hidden />
          Novo produtor
        </Button>
      </div>

      <TabelaDados
        dados={produtores.data}
        colunas={colunas}
        carregando={produtores.isPending}
        placeholderBusca="Buscar por nome, documento ou e-mail..."
        aoClicarLinha={(produtor) => navigate(`/produtores/${produtor.id}`)}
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
            'Os produtores são a base do sistema: fazendas e talhões ficam vinculados a eles.',
          acao: (
            <Button onClick={abrirCriar}>
              <Plus aria-hidden />
              Cadastrar o primeiro
            </Button>
          ),
        }}
      />

      <ProdutorFormDialog
        aberto={formAberto}
        aoMudarAberto={aoMudarFormAberto}
        produtor={itemForm}
        aoSalvar={() => {}}
      />

      <ConfirmacaoExclusao
        aberto={!!itemExclusao}
        aoMudarAberto={aoMudarExclusaoAberta}
        titulo="Excluir produtor"
        descricao={
          <>
            Deseja realmente excluir <strong>{itemExclusao?.name}</strong>? Esta ação
            excluirá todas as fazendas e dados associados a ele e não pode ser desfeita.
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />
    </div>
  )
}
