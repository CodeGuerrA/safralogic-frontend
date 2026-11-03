import { useState, type ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export interface RegistradorProps {
  readonly id: string
  readonly rotulo: string
  /** Texto como digitado ("2,5"); a leitura do número é da montagem das entradas. */
  readonly valor: string
  readonly aoMudar: (valor: string) => void
  /** Unidade acoplada ao campo, dentro dele; entra no nome acessível. */
  readonly unidade?: string
  /** Faixa ao lado do rótulo: plausível (aviso) ou aceita (limite do método). */
  readonly faixa?: string
  readonly ajuda?: ReactNode
  /** Valor que impede o cálculo (fora do limite, mal digitado). */
  readonly erro?: string
  /** Valor atípico para solos: avisa, mas não impede o cálculo. */
  readonly atipico?: string
  readonly exemplo?: string
}

/** Só uma mensagem embaixo do campo, nesta ordem: erro (depois de tocado), valor atípico, ajuda. */
function qualMensagem(mostrarErro: boolean, atipico: unknown, ajuda: unknown) {
  if (mostrarErro) return 'erro'
  if (atipico) return 'atipico'
  if (ajuda) return 'ajuda'
  return null
}

/**
 * Um registrador do instrumento: rótulo com a faixa ao lado, o número digitado
 * como no laudo (vírgula decimal, teclado numérico no celular) e a unidade
 * acoplada ao campo — o agrônomo nunca precisa adivinhar em que unidade digitar.
 *
 * O erro só aparece depois de sair do campo: "2," no meio da digitação ainda não
 * é erro. O visor, esse sim, já pede a correção enquanto o valor não serve.
 */
export function Registrador({
  id,
  rotulo,
  valor,
  aoMudar,
  unidade,
  faixa,
  ajuda,
  erro,
  atipico,
  exemplo,
}: RegistradorProps) {
  const [tocado, setTocado] = useState(false)
  const mostrarErro = !!erro && tocado
  const mensagem = qualMensagem(mostrarErro, atipico, ajuda)
  const descricoes = [faixa && `${id}-faixa`, mensagem && `${id}-${mensagem}`].filter(
    Boolean,
  )

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>
          {rotulo}
          {unidade && (
            <>
              {' '}
              <span className="sr-only">em {unidade}</span>
            </>
          )}
        </Label>
        {faixa && (
          <span id={`${id}-faixa`} className="text-muted-foreground text-xs tabular-nums">
            {faixa}
          </span>
        )}
      </div>
      <div className="relative">
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off" // design-ok: valor de laudo; o navegador sugeriria números de outros laudos
          spellCheck={false}
          value={valor}
          // "ex.: 2,5": o número sozinho em cinza parecia já digitado, com o visor pedindo o campo.
          placeholder={exemplo && /\d/.test(exemplo) ? `ex.: ${exemplo}` : exemplo}
          onChange={(evento) => aoMudar(evento.target.value)}
          onBlur={() => setTocado(true)}
          invalid={mostrarErro}
          aria-describedby={descricoes.length > 0 ? descricoes.join(' ') : undefined}
          className={`text-base tabular-nums ${unidade ? 'pr-24' : ''}`}
        />
        {unidade && (
          <span
            aria-hidden
            className="text-muted-foreground pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs"
          >
            {unidade}
          </span>
        )}
      </div>
      {mensagem === 'erro' && (
        <p id={`${id}-erro`} className="text-destructive text-xs leading-relaxed">
          {erro}
        </p>
      )}
      {mensagem === 'atipico' && (
        <p
          id={`${id}-atipico`}
          className="text-warning-strong flex items-start gap-1.5 text-xs leading-relaxed"
        >
          <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
          <span>{atipico}</span>
        </p>
      )}
      {mensagem === 'ajuda' && (
        <p id={`${id}-ajuda`} className="text-muted-foreground text-xs leading-relaxed">
          {ajuda}
        </p>
      )}
    </div>
  )
}
