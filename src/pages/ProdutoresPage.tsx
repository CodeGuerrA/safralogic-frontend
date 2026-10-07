import { useMemo, useState } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Mail, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { listarFazendas, listarProdutores, excluirProdutor } from '@/api/recursos'
import type { Produtor } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { formatarTelefone, plural } from '@/lib/formatadores'
import { useCrudDialogs } from '@/lib/useCrudDialogs'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { AcoesLinha } from '@/components/AcoesLinha'
import { Avatar } from '@/components/Avatar'
import { Button } from '@/components/ui/button'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { ProdutorFormDialog } from '@/features/produtores/ProdutorFormDialog'

function resumoDaLista(total: number | undefined) {
  if (total === undefined) return 'Carregando...'
  if (total === 0) return 'Nenhum cadastrado ainda'
  return `${total} ${plural(total, 'produtor cadastrado', 'produtores cadastrados')}`
}

export function ProdutoresPage() {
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

  const colunas = useMemo<ColumnDef<Produtor, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Produtor',
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-3">
            <Avatar nome={row.original.name} />
            <span className="truncate font-medium">{row.original.name}</span>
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
        enableSorting: false,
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
    ],
    [fazendasPorProdutor],
  )

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar os produtores"
        erro={erro}
        aoTentarDeNovo={() => {
          void produtores.refetch()
          void fazendas.refetch()
        }}
      />
    )
  }

  const total = produtores.data?.length

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <CabecalhoPagina
        titulo="Produtores"
        descricao={resumoDaLista(total)}
        acao={
          total ? (
            <Button size="lg" onClick={abrirCriar}>
              <Plus aria-hidden />
              Cadastrar produtor
            </Button>
          ) : null
        }
      />

      <TabelaDados
        dados={produtores.data}
        colunas={colunas}
        carregando={produtores.isPending}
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
          acao: (
            <Button size="lg" onClick={abrirCriar}>
              <Plus aria-hidden />
              Cadastrar o primeiro produtor
            </Button>
          ),
        }}
      />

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
