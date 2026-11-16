import { Link } from 'react-router-dom'
import { BellOff, CheckCheck } from 'lucide-react'
import { TAMANHO_PAGINA_ALERTAS } from '@/api/recursos'
import type { Alerta } from '@/api/tipos'
import { Aviso } from '@/components/Aviso'
import { EstadoErro } from '@/components/EstadoErro'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { DentroDaSuperficie } from '@/components/ui/moldura'
import { SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { ItemAlerta } from './ItemAlerta'
import {
  haAlertaNaoLido,
  useContagemDeAlertas,
  useListaDeAlertas,
  useMarcarAlertaComoLido,
  useMarcarTodosComoLidos,
} from './useAlertas'

interface PainelAlertasProps {
  /** Fecha o painel (ao abrir o lugar de um alerta ou ir para a página inteira). */
  readonly aoFechar: () => void
}

/** O conteúdo do painel do sino: os alertas mais importantes, a ação de ler tudo e o caminho para a lista inteira. */
export function PainelAlertas({ aoFechar }: PainelAlertasProps) {
  const lista = useListaDeAlertas(0, false)
  const contagem = useContagemDeAlertas()
  const marcarLido = useMarcarAlertaComoLido()
  const marcarTodos = useMarcarTodosComoLidos()

  const itens = lista.data?.itens ?? []
  const haNaoLido = haAlertaNaoLido(contagem.data, itens)
  const total = lista.data?.totalItens ?? 0

  function abrir(alerta: Alerta) {
    if (!alerta.read) marcarLido.mutate(alerta.id)
    aoFechar()
  }

  return (
    <>
      <div className="border-border border-b px-4 pt-4 pr-16 pb-3 sm:px-6 sm:pr-16">
        <SheetTitle className="text-destaque font-semibold">Alertas</SheetTitle>
        <SheetDescription className="sr-only">
          Avisos sobre operações atrasadas, risco climático e laudos de solo vencidos
        </SheetDescription>
        <Button
          variant="secondary"
          className="mt-3"
          disabled={!haNaoLido || marcarTodos.isPending}
          onClick={() => marcarTodos.mutate()}
        >
          <CheckCheck aria-hidden />
          Marcar todos como lidos
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <DentroDaSuperficie.Provider value={true}>
          <ConteudoDoPainel
            carregando={lista.isPending}
            erro={lista.isError ? lista.error : null}
            itens={itens}
            aoTentarDeNovo={() => void lista.refetch()}
            aoAbrir={abrir}
            aoMarcarLido={(alerta) => marcarLido.mutate(alerta.id)}
          />
        </DentroDaSuperficie.Provider>
      </div>

      <div className="border-border border-t px-4 py-3 sm:px-6">
        {total > TAMANHO_PAGINA_ALERTAS && (
          <p className="text-meta text-muted-foreground mb-2">
            Mostrando {itens.length} de {total} alertas abertos
          </p>
        )}
        <Link to="/alertas" onClick={aoFechar} className={buttonVariants({ variant: 'secondary' })}>
          Ver todos os alertas
        </Link>
      </div>
    </>
  )
}

interface ConteudoDoPainelProps {
  readonly carregando: boolean
  readonly erro: unknown
  readonly itens: Alerta[]
  readonly aoTentarDeNovo: () => void
  readonly aoAbrir: (alerta: Alerta) => void
  readonly aoMarcarLido: (alerta: Alerta) => void
}

function ConteudoDoPainel({
  carregando,
  erro,
  itens,
  aoTentarDeNovo,
  aoAbrir,
  aoMarcarLido,
}: ConteudoDoPainelProps) {
  if (carregando) {
    return (
      <div role="status" aria-label="Carregando alertas" className="space-y-4 p-4 sm:p-6">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    )
  }
  if (erro) {
    return <EstadoErro titulo="Não foi possível carregar os alertas" erro={erro} aoTentarDeNovo={aoTentarDeNovo} />
  }
  if (itens.length === 0) {
    return (
      <Aviso
        icone={BellOff}
        titulo="Nenhum alerta"
        texto="Quando uma operação atrasar, o tempo ameaçar uma operação ou um laudo de solo vencer, o aviso aparece aqui."
      />
    )
  }
  return (
    <ul className="divide-border divide-y">
      {itens.map((alerta) => (
        <ItemAlerta key={alerta.id} alerta={alerta} aoAbrir={aoAbrir} aoMarcarLido={aoMarcarLido} />
      ))}
    </ul>
  )
}
