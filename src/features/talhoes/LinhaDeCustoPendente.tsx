import type { Operacao } from '@/api/tipos'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import { formatarData } from '@/lib/formatadores'

interface LinhaDeCustoPendenteProps {
  readonly operacao: Operacao
  readonly valor: string
  readonly erro?: string
  readonly salvando: boolean
  /** A linha acabou de ser salva e está saindo da lista. */
  readonly saindo: boolean
  /** Safra encerrada: o campo trava e o botão some. */
  readonly travada: boolean
  readonly aoMudar: (valor: string) => void
  readonly aoSair: () => void
  readonly aoSalvar: () => void
}

/** O id do campo da linha: o diálogo usa o mesmo para devolver o foco depois de salvar. */
export const idDoCampoDeCusto = (operacaoId: number) => `custo-operacao-${operacaoId}`

/** Uma operação sem custo: quem é, o campo em reais, o erro da linha e o seu Salvar. */
export function LinhaDeCustoPendente({
  operacao: o,
  valor,
  erro,
  salvando,
  saindo,
  travada,
  aoMudar,
  aoSair,
  aoSalvar,
}: LinhaDeCustoPendenteProps) {
  const tipo = APARENCIA_OPERACAO[o.type]
  const id = idDoCampoDeCusto(o.id)
  const tituloId = `titulo-${id}`
  return (
    <li
      className={`space-y-2 py-4 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] first:pt-0 ${
        saindo ? 'translate-x-2 opacity-0 motion-reduce:translate-x-0' : ''
      }`}
    >
      <div className="min-w-0">
        <p id={tituloId} className="text-corpo font-medium [overflow-wrap:anywhere]">
          {tipo.rotulo}, {formatarData(o.date)}
          {o.status === 'COMPLETED' && (
            <span className="text-meta text-muted-foreground font-normal">
              {' '}
              (finalizada)
            </span>
          )}
        </p>
        <p className="text-meta text-muted-foreground [overflow-wrap:anywhere]">
          {o.produto ?? 'Sem produto'}
        </p>
      </div>
      <div className="space-y-1">
        <Label id={`rotulo-${id}`} htmlFor={id}>
          Custo da operação (R$)
        </Label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <Input
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off" // design-ok: valor em reais, não há o que o navegador preencher
            placeholder="R$ 0,00"
            className="text-base tabular-nums sm:max-w-48 sm:text-sm"
            aria-labelledby={`${tituloId} rotulo-${id}`}
            value={valor}
            disabled={travada || salvando}
            onChange={(e) => aoMudar(e.target.value)}
            onBlur={aoSair}
            enterKeyHint="done"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                aoSalvar()
              }
            }}
            invalid={!!erro}
            aria-describedby={erro ? `erro-${id}` : undefined}
          />
          {!travada && (
            <Button
              variant="secondary"
              className="max-lg:h-11"
              loading={salvando}
              aria-label={`Salvar custo, ${tipo.rotulo} de ${formatarData(o.date)}`}
              onClick={aoSalvar}
            >
              Salvar
            </Button>
          )}
        </div>
        {erro && (
          <p
            id={`erro-${id}`}
            role="alert"
            className="text-meta text-destructive-strong font-medium [overflow-wrap:anywhere]"
          >
            {erro}
          </p>
        )}
      </div>
    </li>
  )
}
