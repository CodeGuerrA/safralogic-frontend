import { Link } from 'react-router-dom'
import { ROTULO_UNIDADE, type InsumoDaOperacao } from '@/api/tipos'
import { formatarMoeda, formatarQuantidade } from '@/lib/formatadores'

/** O que vai sair do estoque ao finalizar, com a falta em texto e o caminho para resolver. */
export function ResumoDaBaixa({ insumos }: { readonly insumos: readonly InsumoDaOperacao[] }) {
  const aBaixar = insumos.filter((i) => !i.baixado)
  if (aBaixar.length === 0) return null
  const emFalta = aBaixar.filter((i) => i.falta > 0)
  return (
    <div className="mt-4 space-y-2">
      <p className="text-corpo text-foreground font-medium">Vai sair do estoque</p>
      <ul className="divide-border divide-y">
        {aBaixar.map((i) => {
          const unidade = i.unidade ? ROTULO_UNIDADE[i.unidade] : ''
          return (
            <li key={i.insumoId} className="py-2">
              <span className="text-corpo flex justify-between gap-3">
                <span className="min-w-0 break-words">{i.nome}</span>
                <span className="shrink-0 tabular-nums">
                  {formatarQuantidade(i.quantidade)} {unidade}
                </span>
              </span>
              <span className="text-meta text-muted-foreground block tabular-nums">
                Custo {formatarMoeda(i.custo)}
              </span>
              {i.falta > 0 && (
                <span className="text-meta text-destructive-strong block font-medium">
                  Faltam {formatarQuantidade(i.falta)} {unidade}: o saldo é{' '}
                  {formatarQuantidade(i.saldo ?? 0)} {unidade}.
                </span>
              )}
            </li>
          )
        })}
      </ul>
      {emFalta.length > 0 && (
        <p className="text-meta text-destructive-strong font-medium">
          Não dá para finalizar com saldo insuficiente. Registre a entrada em{' '}
          <Link to="/estoque" className="underline underline-offset-4">
            Estoque
          </Link>{' '}
          ou ajuste a quantidade na operação.
        </p>
      )}
    </div>
  )
}
