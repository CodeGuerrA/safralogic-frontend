import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { BellOff, Check, CheckCheck, ChevronRight } from 'lucide-react'
import { TAMANHO_PAGINA_ALERTAS } from '@/api/recursos'
import type { Alerta } from '@/api/tipos'
import { Aviso } from '@/components/Aviso'
import { EstadoErro } from '@/components/EstadoErro'
import { Button } from '@/components/ui/button'
import { DentroDaSuperficie } from '@/components/ui/moldura'
import { SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { GrupoDeAlertas } from './GrupoDeAlertas'
import { ItemAlerta } from './ItemAlerta'
import { agruparAlertas } from './tipoDeAlerta'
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

  const statusRef = useRef<HTMLParagraphElement>(null)

  /** O botão some quando tudo está lido; o foco vai ao aviso, para o teclado não cair no corpo da página. */
  function marcarTodosComoLidos() {
    marcarTodos.mutate(undefined, { onSuccess: () => statusRef.current?.focus() })
  }

  const marcados = marcarTodos.data?.updated ?? 0
  const naoLidos = Math.max(
    contagem.data ?? 0,
    itens.filter((a) => !a.read && !a.resolved).length,
  )

  return (
    <>
      <div className="px-4 pt-4 pr-16 pb-3 sm:px-6 sm:pr-16">
        <SheetTitle className="text-destaque font-semibold">Alertas</SheetTitle>
        <SheetDescription className="sr-only">
          Avisos sobre operações atrasadas, risco climático, laudos de solo vencidos e
          plantio fora da janela do ZARC
        </SheetDescription>
      </div>

      <div className="border-border bg-card rounded-cartao mx-4 mb-4 flex min-h-0 flex-col overflow-hidden border sm:mx-6 sm:mb-6">
        {/* 45 px = botão de 44 px + filete: a faixa tem a mesma altura com e sem o botão */}
        <div className="border-border flex min-h-[45px] items-center justify-between gap-x-3 border-b pr-2 pl-4 sm:pl-6">
          <p
            ref={statusRef}
            role="status"
            tabIndex={-1}
            className="text-meta text-muted-foreground min-w-0 focus-visible:[outline-offset:var(--ring-inset)]"
          >
            {naoLidos === 0 && marcados > 0 ? (
              <span className="text-foreground inline-flex items-center gap-1.5 font-medium">
                <Check aria-hidden className="text-success-strong size-4 shrink-0" />
                {textoDosMarcados(marcados)}
              </span>
            ) : (
              textoDosNaoLidos(naoLidos)
            )}
          </p>
          {haNaoLido && (
            <Button
              variant="secondary"
              disabled={marcarTodos.isPending}
              onClick={marcarTodosComoLidos}
            >
              <CheckCheck aria-hidden />
              Marcar todos como lidos
            </Button>
          )}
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

        <div className="border-border border-t">
          {total > TAMANHO_PAGINA_ALERTAS && (
            <p className="text-meta text-muted-foreground px-4 pt-3 sm:px-6">
              Mostrando {itens.length} de {total} alertas abertos
            </p>
          )}
          <Link
            to="/alertas"
            onClick={aoFechar}
            className="text-corpo hover:bg-muted/60 flex min-h-11 items-center justify-between gap-3 px-4 py-2 font-medium transition-colors duration-150 focus-visible:[outline-offset:var(--ring-inset)] motion-reduce:transition-none sm:px-6"
          >
            Ver todos os alertas
            <ChevronRight aria-hidden className="text-muted-foreground size-4" />
          </Link>
        </div>
      </div>
    </>
  )
}

/** "8 alertas marcados como lidos": a confirmação de "Marcar todos", em palavras, até chegar alerta novo. */
function textoDosMarcados(quantidade: number): string {
  return quantidade === 1
    ? '1 alerta marcado como lido'
    : `${quantidade} alertas marcados como lidos`
}

/** "2 não lidos" / "Tudo lido": o estado em palavras, no alto da caixa. */
function textoDosNaoLidos(quantidade: number): string {
  if (quantidade === 0) return 'Tudo lido'
  return quantidade === 1 ? '1 não lido' : `${quantidade} não lidos`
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
      <div role="status" aria-label="Carregando alertas" className="space-y-3 p-4 sm:p-6">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    )
  }
  if (erro) {
    return (
      <EstadoErro
        titulo="Não foi possível carregar os alertas"
        erro={erro}
        aoTentarDeNovo={aoTentarDeNovo}
      />
    )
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
      {agruparAlertas(itens).map((entrada) =>
        entrada.tipo === 'grupo' ? (
          <GrupoDeAlertas
            key={`grupo-${entrada.tipoAlerta}`}
            tipo={entrada.tipoAlerta}
            alertas={entrada.alertas}
            aoAbrir={aoAbrir}
            aoMarcarLido={aoMarcarLido}
          />
        ) : (
          <ItemAlerta
            key={entrada.alerta.id}
            alerta={entrada.alerta}
            aoAbrir={aoAbrir}
            aoMarcarLido={aoMarcarLido}
          />
        ),
      )}
    </ul>
  )
}
