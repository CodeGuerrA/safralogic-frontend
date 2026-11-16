import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { listarLancamentos, INSUMOS_POR_PAGINA } from '@/api/recursos'
import { ROTULO_UNIDADE, type Insumo } from '@/api/tipos'
import { formatarData, formatarMoeda, formatarQuantidade } from '@/lib/formatadores'
import { Skeleton } from '@/components/ui/skeleton'
import { EstadoErro } from '@/components/EstadoErro'
import { Paginacao } from '@/components/Paginacao'
import { ROTULO_LANCAMENTO } from './aparencia'
import { textoDoTotal } from './total'

/** Extrato do insumo, do mais recente ao mais antigo, 20 por página. */
export function ExtratoDoInsumo({ insumo }: { readonly insumo: Insumo }) {
  const [pagina, setPagina] = useState(0)
  const extrato = useQuery({
    queryKey: ['lancamentos', insumo.id, pagina],
    queryFn: () => listarLancamentos(insumo.id, pagina),
    placeholderData: keepPreviousData,
  })
  const unidade = ROTULO_UNIDADE[insumo.unidade]

  if (extrato.isPending) {
    return (
      <div className="space-y-3 p-4 sm:p-6">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    )
  }

  if (extrato.error) {
    return (
      <EstadoErro
        titulo="Não deu para carregar o extrato"
        erro={extrato.error}
        aoTentarDeNovo={() => void extrato.refetch()}
      />
    )
  }

  const itens = extrato.data.itens
  if (itens.length === 0) {
    return (
      <p className="text-corpo text-muted-foreground p-4 sm:p-6">
        Nenhum lançamento ainda. Registre uma entrada para começar o extrato.
      </p>
    )
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <caption className="sr-only">Extrato de {insumo.nome}</caption>
          <thead className="text-meta text-muted-foreground border-border border-b">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium sm:px-6">
                Data
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Lançamento
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Quantidade
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Valor
              </th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {itens.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 tabular-nums sm:px-6">{formatarData(l.data)}</td>
                <td className="px-4 py-3">
                  <span className="font-medium">{ROTULO_LANCAMENTO[l.tipo]}</span>
                  {(l.observacao || l.operacaoId) && (
                    <span className="text-meta text-muted-foreground block">
                      {l.observacao ?? `Operação ${l.operacaoId}`}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {l.quantidade > 0 ? '+' : ''}
                  {formatarQuantidade(l.quantidade)} {unidade}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatarMoeda(l.custoTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-border flex flex-col gap-3 border-t p-4 sm:p-6">
        <p className="text-meta text-muted-foreground">
          {textoDoTotal(
            extrato.data.pagina,
            itens.length,
            extrato.data.totalItens,
            INSUMOS_POR_PAGINA,
            { singular: 'lançamento', plural: 'lançamentos' },
          )}
        </p>
        <Paginacao
          pagina={extrato.data.pagina}
          totalPaginas={extrato.data.totalPaginas}
          aoAnterior={() => setPagina((p) => Math.max(p - 1, 0))}
          aoProxima={() => setPagina((p) => p + 1)}
        />
      </div>
    </div>
  )
}
