import { useState } from 'react'
import { Link } from 'react-router-dom'
import { INSUMOS_POR_PAGINA } from '@/api/recursos'
import { ROTULO_OPERACAO, ROTULO_UNIDADE, type Insumo, type Lancamento } from '@/api/tipos'
import { formatarData, formatarMoeda, formatarQuantidade } from '@/lib/formatadores'
import { Skeleton } from '@/components/ui/skeleton'
import { EstadoErro } from '@/components/EstadoErro'
import { Paginacao } from '@/components/Paginacao'
import { LINK_DO_DADO } from '@/components/ResumoDaFicha'
import { ROTULO_LANCAMENTO } from './aparencia'
import { useExtratoDoInsumo } from './data/insumos'
import { textoDoTotal } from './total'

/**
 * De qual operação a saída veio: "Adubação de 16/11/2026, Talhão 01", com o caminho até a operação no
 * talhão. Se a operação foi excluída, o resumo não vem e a linha diz isso em texto.
 */
function OrigemDaSaida({ lancamento }: { readonly lancamento: Lancamento }) {
  const operacao = lancamento.operacao
  if (operacao === null) return <>Operação excluída</>
  return (
    <Link to={`/talhoes/${operacao.talhaoId}?aba=operacoes`} className={LINK_DO_DADO}>
      {ROTULO_OPERACAO[operacao.tipo]} de {formatarData(operacao.data)}, {operacao.talhaoNome}
    </Link>
  )
}

/** Extrato do insumo, do mais recente ao mais antigo, 20 por página. */
export function ExtratoDoInsumo({ insumo }: { readonly insumo: Insumo }) {
  const [pagina, setPagina] = useState(0)
  const extrato = useExtratoDoInsumo(insumo.id, pagina)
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
                  {l.operacaoId !== null && (
                    <span className="text-meta text-muted-foreground block">
                      <OrigemDaSaida lancamento={l} />
                    </span>
                  )}
                  {l.observacao && (
                    <span className="text-meta text-muted-foreground block">{l.observacao}</span>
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
