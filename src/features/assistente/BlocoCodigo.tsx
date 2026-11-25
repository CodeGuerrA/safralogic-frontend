import { useContext } from 'react'
import { BotaoCopiar } from './BotaoCopiar'
import { EscritaContexto } from './escritaContexto'

interface BlocoCodigoProps {
  readonly linguagem: string | null
  readonly codigo: string
}

/**
 * Bloco de código da resposta: rótulo da linguagem e Copiar numa faixa, código abaixo com
 * rolagem horizontal (nunca quebra a linha, para o código continuar legível). A área rolável
 * recebe foco para dar para rolar pelo teclado.
 */
export function BlocoCodigo({ linguagem, codigo }: BlocoCodigoProps) {
  const rotulo = linguagem ?? 'Código'
  // Código pela metade não se copia: o botão entra quando o bloco termina.
  const emEscrita = useContext(EscritaContexto)
  return (
    <figure className="border-border bg-card my-3 overflow-hidden rounded-lg border first:mt-0 last:mb-0">
      <figcaption className="border-border bg-muted flex items-center justify-between gap-2 border-b py-1 pr-1.5 pl-3">
        <span className="text-foreground text-meta font-medium">{rotulo}</span>
        {!emEscrita && <BotaoCopiar texto={codigo} descricao="Copiar código" />}
      </figcaption>
      <pre
        tabIndex={0}
        aria-label={`Código, ${rotulo}`}
        className="text-foreground overflow-x-auto p-3 font-mono text-[0.8125rem] leading-relaxed"
      >
        <code>{codigo}</code>
      </pre>
    </figure>
  )
}
