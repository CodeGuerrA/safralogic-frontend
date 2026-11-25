import { useId } from 'react'
import { History } from 'lucide-react'
import type { TarefaEmEspera } from '@/api/assistente'
import { Button } from '@/components/ui/button'

interface CartaoTarefaEmEsperaProps {
  readonly tarefa: TarefaEmEspera
  /** Há resposta em andamento: os dois botões ficam parados até ela terminar. */
  readonly desabilitado: boolean
  readonly aoRetomar: () => void
  readonly aoDescartar: () => void
}

/** Mesma geometria do resumo do CartaoAcao: rótulo em coluna fixa, valor ao lado; abaixo de ~288 px o rótulo sobe. */
const LINHA =
  'grid grid-cols-1 gap-x-3 gap-y-0.5 @[18rem]:grid-cols-[6.5rem_minmax(0,1fr)]'
const VALOR = 'min-w-0 [overflow-wrap:anywhere] tabular-nums'

/**
 * Coleta que ficou parada quando a pessoa mudou de assunto. Vive dentro do balão da resposta,
 * na família do CartaoAcao (borda, raio, botões); a entrada reaproveita o `cartao-acao-estado`,
 * que já troca a subida de 4 px por um fade curto com menos movimento.
 */
export function CartaoTarefaEmEspera({
  tarefa,
  desabilitado,
  aoRetomar,
  aoDescartar,
}: CartaoTarefaEmEsperaProps) {
  const idInformado = useId()

  return (
    <section
      aria-label="Tarefa em espera"
      className="border-border bg-card text-foreground cartao-acao-estado @container mt-1 w-full overflow-hidden rounded-lg border"
    >
      <header className="border-border border-b px-3 py-2.5">
        <h3 className="flex items-start gap-2 text-sm font-semibold">
          <History className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            Você estava em: {tarefa.titulo}
          </span>
        </h3>
      </header>

      <div className="divide-border divide-y">
        {tarefa.informado.length > 0 && (
          <div
            role="group"
            aria-labelledby={idInformado}
            className="space-y-2 px-3 py-2.5"
          >
            <h4 id={idInformado} className="text-foreground text-meta font-medium">
              Já informado
            </h4>
            <dl className="space-y-2 text-sm">
              {tarefa.informado.map((item, indice) => (
                <div key={`${item.rotulo}-${indice}`} className={LINHA}>
                  <dt className="text-muted-foreground text-meta min-w-0 [overflow-wrap:anywhere]">
                    {item.rotulo}
                  </dt>
                  <dd className={VALOR}>{item.valor}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <dl className="px-3 py-2.5 text-sm">
          <div className={LINHA}>
            <dt className="text-muted-foreground text-meta">Falta</dt>
            <dd className={VALOR}>{tarefa.faltam.join(', ')}</dd>
          </div>
        </dl>
      </div>

      <footer className="border-border border-t px-3 py-2.5">
        <div className="grid grid-cols-2 gap-2">
          <Button
            size="sm"
            className="w-full"
            disabled={desabilitado}
            onClick={aoRetomar}
          >
            Retomar
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="w-full"
            disabled={desabilitado}
            onClick={aoDescartar}
          >
            Descartar
          </Button>
        </div>
      </footer>
    </section>
  )
}
