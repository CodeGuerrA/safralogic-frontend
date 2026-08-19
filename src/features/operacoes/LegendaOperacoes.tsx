import { APARENCIA_OPERACAO, TIPOS_OPERACAO } from './aparencia'

/**
 * Legenda das cores de operação.
 *
 * Não é enfeite: o calendário usa seis cores para distinguir tipos, e sem
 * legenda o agrônomo vê um ponto violeta sem meio de saber que é adubação.
 * Cor que codifica informação exige chave de leitura.
 */
export function LegendaOperacoes() {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {TIPOS_OPERACAO.map((tipo) => {
        const { rotulo, classeFundo } = APARENCIA_OPERACAO[tipo]
        return (
          <li
            key={tipo}
            className="text-muted-foreground flex items-center gap-1.5 text-xs"
          >
            <span
              className={`${classeFundo} size-2.5 shrink-0 rounded-full`}
              aria-hidden
            />
            {rotulo}
          </li>
        )
      })}
    </ul>
  )
}
