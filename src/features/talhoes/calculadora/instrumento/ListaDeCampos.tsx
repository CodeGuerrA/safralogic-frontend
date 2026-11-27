import type { ItemDoResultado } from './tiposDoVisor'

/** Leva o foco ao campo que falta, para a pessoa continuar de onde parou (Zeigarnik). */
function irAoCampo(campoId: string) {
  const campo = document.getElementById(campoId)
  if (!campo) return
  campo.scrollIntoView({ block: 'center' })
  campo.focus({ preventScroll: true })
}

/** Lista de dados que faltam ou precisam de correção; cada um com campo leva o foco até ele. */
export function ListaDeCampos({
  itens,
  rotuloDaLista,
}: {
  readonly itens: readonly ItemDoResultado[]
  readonly rotuloDaLista: string
}) {
  return (
    <ul aria-label={rotuloDaLista} className="mt-2">
      {itens.map((item) => (
        <li key={item.rotulo} className="flex items-center">
          {item.campoId ? (
            <a
              href={`#${item.campoId}`}
              onClick={(evento) => {
                evento.preventDefault()
                irAoCampo(item.campoId!)
              }}
              className="text-visor-foreground hover-fino:hover:text-visor-accent rounded-dica inline-flex min-h-11 items-center text-sm underline underline-offset-4 xl:min-h-8"
            >
              {item.rotulo}
            </a>
          ) : (
            <span className="text-visor-foreground flex min-h-11 items-center text-sm xl:min-h-8">{item.rotulo}</span>
          )}
        </li>
      ))}
    </ul>
  )
}
