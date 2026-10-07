import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { listarBibliotecaAgricola, excluirItemBiblioteca } from '@/api/recursos'
import { ROTULO_TIPO_BIBLIOTECA, type ItemBiblioteca, type TipoItemBiblioteca } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { useCrudDialogs } from '@/lib/useCrudDialogs'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { AcoesLinha } from '@/components/AcoesLinha'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { ItemBibliotecaFormDialog } from '@/features/biblioteca/ItemBibliotecaFormDialog'
import { plural } from '@/lib/formatadores'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

const VARIANTE_POR_TIPO: Record<TipoItemBiblioteca, 'destructive' | 'warning' | 'default'> = {
  PEST: 'destructive',
  DISEASE: 'warning',
  DEFICIENCY: 'default',
}

export function BibliotecaAgricolaPage() {
  const queryClient = useQueryClient()
  const itens = useQuery({ queryKey: ['biblioteca-agricola'], queryFn: listarBibliotecaAgricola })

  const {
    formAberto,
    itemForm,
    aoMudarFormAberto,
    abrirCriar,
    abrirEditar,
    itemExclusao,
    abrirExclusao,
    aoMudarExclusaoAberta,
  } = useCrudDialogs<ItemBiblioteca>()
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!itemExclusao) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirItemBiblioteca(itemExclusao.id)
      await queryClient.invalidateQueries({ queryKey: ['biblioteca-agricola'] })
      aoMudarExclusaoAberta(false)
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError ? error.message : 'Não foi possível excluir o item.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  const colunas = useMemo<ColumnDef<ItemBiblioteca, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Nome',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: 'type',
        header: 'Tipo',
        cell: ({ row }) => (
          <Badge variant={VARIANTE_POR_TIPO[row.original.type]}>
            {ROTULO_TIPO_BIBLIOTECA[row.original.type]}
          </Badge>
        ),
      },
    ],
    [],
  )

  if (itens.error) {
    return (
      <EstadoErro
        titulo="Não deu para carregar a biblioteca agrícola"
        erro={itens.error}
        aoTentarDeNovo={() => void itens.refetch()}
      />
    )
  }

  return (
    <div className="space-y-5">
      <CabecalhoPagina titulo="Biblioteca agrícola" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {itens.data
            ? `${itens.data.length} item${plural(itens.data.length, '', 'ns')} no catálogo`
            : 'Carregando...'}
        </p>
        <Button onClick={abrirCriar}>
          <Plus aria-hidden />
          Novo item
        </Button>
      </div>

      <TabelaDados
        dados={itens.data}
        colunas={colunas}
        carregando={itens.isPending}
        placeholderBusca="Buscar por nome..."
        acoes={(item) => (
          <AcoesLinha
            descricao={item.name}
            aoEditar={() => abrirEditar(item)}
            aoExcluir={() => abrirExclusao(item)}
          />
        )}
        vazio={{
          titulo: 'Nenhum item cadastrado',
          descricao:
            'Pragas, doenças e deficiências cadastradas aqui ficam disponíveis para diagnóstico nas visitas técnicas.',
          acao: (
            <Button onClick={abrirCriar}>
              <Plus aria-hidden />
              Cadastrar o primeiro
            </Button>
          ),
        }}
      />

      <ItemBibliotecaFormDialog
        aberto={formAberto}
        aoMudarAberto={aoMudarFormAberto}
        item={itemForm}
        aoSalvar={() => {}}
      />

      <ConfirmacaoExclusao
        aberto={!!itemExclusao}
        aoMudarAberto={aoMudarExclusaoAberta}
        titulo="Excluir item"
        descricao={
          <>
            Deseja realmente excluir <strong>{itemExclusao?.name}</strong>? Ele deixará de
            aparecer como opção de diagnóstico nas visitas técnicas.
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />
    </div>
  )
}
