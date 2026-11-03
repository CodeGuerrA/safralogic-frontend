import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
import { listarBibliotecaAgricola, excluirItemBiblioteca } from '@/api/recursos'
import { ROTULO_TIPO_BIBLIOTECA, type ItemBiblioteca } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { useCrudDialogs } from '@/lib/useCrudDialogs'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { AcoesLinha } from '@/components/AcoesLinha'
import { Badge } from '@/components/ui/badge'
import { Superficie } from '@/components/ui/superficie'
import { BotaoDaSecao } from '@/components/Secao'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { ItemBibliotecaFormDialog } from '@/features/biblioteca/ItemBibliotecaFormDialog'
import { contagemDaLista } from '@/lib/formatadores'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

export function BibliotecaAgricolaPage() {
  const queryClient = useQueryClient()
  const itens = useQuery({
    queryKey: ['biblioteca-agricola'],
    queryFn: listarBibliotecaAgricola,
  })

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
      toast.success('Item excluído', { description: itemExclusao.name })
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
        // O rótulo em português, e não o valor da API ("PEST"): é o que a busca compara.
        id: 'tipo',
        header: 'Tipo',
        accessorFn: (item) => ROTULO_TIPO_BIBLIOTECA[item.type],
        // Selo neutro: vermelho, laranja e verde são cores de estado e de ação no
        // sistema, e "praga" não é um erro.
        cell: ({ getValue }) => <Badge variant="neutro">{getValue() as string}</Badge>,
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

  const total = itens.data?.length

  return (
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoPagina
        titulo="Biblioteca agrícola"
        descricao={contagemDaLista(
          total,
          'item no catálogo',
          'itens no catálogo',
          'Nenhum item cadastrado ainda',
        )}
      />

      {/* A lista numa superfície: busca e o único botão verde na mesma linha. */}
      <Superficie className="p-4 sm:p-6">
        <TabelaDados
          dados={itens.data}
          colunas={colunas}
          carregando={itens.isPending}
          porPagina={20}
          ferramentas={
            <BotaoDaSecao
              acao={{ rotulo: 'Cadastrar item', aoClicar: abrirCriar, principal: true }}
            />
          }
          placeholderBusca="Buscar por nome ou tipo"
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
          }}
        />
      </Superficie>

      <ItemBibliotecaFormDialog
        aberto={formAberto}
        aoMudarAberto={aoMudarFormAberto}
        item={itemForm}
        aoSalvar={(item) => toast.success('Item salvo', { description: item.name })}
      />

      <ConfirmacaoExclusao
        aberto={!!itemExclusao}
        aoMudarAberto={aoMudarExclusaoAberta}
        titulo="Excluir item da biblioteca"
        descricao={
          <>
            <strong>{itemExclusao?.name}</strong> deixa de aparecer como opção de
            diagnóstico nas visitas técnicas. Não dá para desfazer.
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />
    </div>
  )
}
