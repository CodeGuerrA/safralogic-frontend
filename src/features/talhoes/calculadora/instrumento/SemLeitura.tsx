import { ListaDeCampos } from './ListaDeCampos'
import { textoDoQueFalta } from './queFalta'
import type { ItemDoResultado } from './tiposDoVisor'

interface SemLeituraProps {
  /** Campos que faltam para calcular, em linguagem do laudo. */
  readonly pendencias: readonly ItemDoResultado[]
  /** Quantos dados o método exige no total ("Faltam 3 de 7 teores"). */
  readonly totalExigidos: number
  /** Como chamar o que falta: "teores" nos métodos da amostra, "dados" nos que pedem mais. */
  readonly substantivo: 'teores' | 'dados'
  /** Campos preenchidos com valor que não serve (fora do limite, mal digitado). */
  readonly corrigir: readonly ItemDoResultado[]
}

/** Sem número ainda: o que falta, com a contagem, e o que corrigir, cada um levando ao campo. */
export function SemLeitura({ pendencias, totalExigidos, substantivo, corrigir }: SemLeituraProps) {
  return (
    <div className="mt-3">
      {pendencias.length > 0 ? (
        <>
          <p className="text-visor-foreground text-2xl leading-tight font-semibold tabular-nums">
            {textoDoQueFalta(pendencias.length, totalExigidos, substantivo)}
          </p>
          <ListaDeCampos itens={pendencias} rotuloDaLista="O que falta informar" />
        </>
      ) : (
        corrigir.length === 0 && (
          <p className="text-visor-muted text-sm leading-relaxed">Calculando…</p>
        )
      )}
      {corrigir.length > 0 && (
        <div className="mt-3">
          <p className="text-visor-warning text-sm font-medium">Corrija</p>
          <ListaDeCampos itens={corrigir} rotuloDaLista="O que corrigir" />
        </div>
      )}
    </div>
  )
}
