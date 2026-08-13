import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import { motion } from 'motion/react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import ptBr from '@fullcalendar/core/locales/pt-br'
import {
  CalendarDays,
  CircleAlert,
  LandPlot,
  RotateCw,
  Users,
  Warehouse,
} from 'lucide-react'
import {
  listarFazendas,
  listarOperacoes,
  listarProdutores,
  listarTalhoes,
} from '@/api/recursos'
import { ROTULO_OPERACAO, type Operacao, type Talhao } from '@/api/tipos'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

/*
 * Cor do evento por tipo de operação.
 *
 * Usa a paleta --op-* e NÃO a cor da marca: com a marca em verde, pulverização
 * e adubação (que antes usavam --primary) colidiriam com plantio, e o agrônomo
 * veria três tipos iguais no calendário. Aqui cor é informação, não marca.
 */
const COR_OPERACAO: Record<string, string> = {
  PLANTING: 'var(--op-plantio)',
  HARVESTING: 'var(--op-colheita)',
  SPRAYING: 'var(--op-pulverizacao)',
  FERTILIZING: 'var(--op-adubacao)',
  LIMING: 'var(--op-calagem)',
  OTHER: 'var(--op-outro)',
}

export function DashboardPage() {
  const [produtores, fazendas, talhoes, operacoes] = useQueries({
    queries: [
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['fazendas'], queryFn: listarFazendas },
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
      { queryKey: ['operacoes'], queryFn: listarOperacoes },
    ],
  })

  const carregando =
    produtores.isPending || fazendas.isPending || talhoes.isPending || operacoes.isPending
  const erro = produtores.error ?? fazendas.error ?? talhoes.error ?? operacoes.error

  /*
   * O backend é REST puro e não devolve objeto aninhado: a operação traz
   * fieldId, não o talhão. O join é no cliente, via mapa — mesma estratégia do
   * sistema anterior, agora memoizada em vez de remontada a cada render.
   */
  const talhaoPorId = useMemo(() => {
    const mapa = new Map<number, Talhao>()
    for (const t of talhoes.data ?? []) mapa.set(t.id, t)
    return mapa
  }, [talhoes.data])

  const eventos = useMemo(
    () =>
      (operacoes.data ?? []).map((op: Operacao) => {
        const talhao = talhaoPorId.get(op.fieldId)
        const cor = COR_OPERACAO[op.type] ?? 'var(--op-outro)'
        return {
          id: String(op.id),
          title: `${ROTULO_OPERACAO[op.type]}${talhao ? ` — ${talhao.name}` : ''}`,
          start: op.hora ? `${op.date}T${op.hora}` : op.date,
          backgroundColor: cor,
          /*
           * borderColor precisa ser a MESMA cor, não 'transparent': no modo mês
           * o FullCalendar desenha operação com horário como um pontinho cuja
           * cor vem da borda. Com transparent, o indicador some e todos os
           * tipos ficam visualmente iguais.
           */
          borderColor: cor,
          classNames: op.status === 'COMPLETED' ? ['opacity-60'] : [],
        }
      }),
    [operacoes.data, talhaoPorId],
  )

  const pendentes = (operacoes.data ?? []).filter((o) => o.status === 'PENDING').length

  const indicadores = [
    { rotulo: 'Produtores', valor: produtores.data?.length, icone: Users },
    { rotulo: 'Fazendas', valor: fazendas.data?.length, icone: Warehouse },
    { rotulo: 'Talhões', valor: talhoes.data?.length, icone: LandPlot },
    { rotulo: 'Operações pendentes', valor: pendentes, icone: CalendarDays },
  ]

  function recarregar() {
    void produtores.refetch()
    void fazendas.refetch()
    void talhoes.refetch()
    void operacoes.refetch()
  }

  // ── Estado de erro ───────────────────────────────────────────────────────
  if (erro) {
    return (
      <div className="border-destructive/30 bg-destructive-subtle/40 grid min-h-[60vh] place-items-center rounded-xl border">
        <div className="max-w-md px-6 text-center">
          <span className="bg-destructive-subtle text-destructive-strong mx-auto grid size-12 place-items-center rounded-xl">
            <CircleAlert className="size-6" aria-hidden />
          </span>
          <h2 className="mt-4 text-lg font-semibold">Não deu para carregar o painel</h2>
          <p className="text-muted-foreground mt-2 text-sm">{erro.message}</p>
          <Button onClick={recarregar} className="mt-5">
            <RotateCw aria-hidden />
            Tentar de novo
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Indicadores */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {indicadores.map(({ rotulo, valor, icone: Icone }, i) => (
          <motion.div
            key={rotulo}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, type: 'spring', stiffness: 260, damping: 28 }}
            className="border-border bg-card flex items-center gap-4 rounded-xl border p-5 shadow-sm"
          >
            <span className="bg-primary-subtle text-primary grid size-11 shrink-0 place-items-center rounded-xl">
              <Icone className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-muted-foreground truncate text-sm">{rotulo}</p>
              {carregando ? (
                <Skeleton className="mt-1 h-7 w-12" />
              ) : (
                <p className="text-2xl font-bold">{valor ?? 0}</p>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Calendário */}
      <div className="border-border bg-card rounded-xl border p-4 shadow-sm sm:p-5">
        {carregando ? (
          <div className="space-y-3">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-[520px] w-full" />
          </div>
        ) : (
          <>
            {eventos.length === 0 && (
              <p className="text-muted-foreground border-border mb-4 rounded-lg border border-dashed px-4 py-3 text-sm">
                Nenhuma operação agendada ainda. As que você criar aparecem no calendário
                abaixo.
              </p>
            )}
            <FullCalendar
              plugins={[dayGridPlugin]}
              initialView="dayGridMonth"
              locale={ptBr}
              events={eventos}
              height="auto"
              headerToolbar={{
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,dayGridWeek',
              }}
              dayMaxEvents={3}
              moreLinkText={(n) => `+${n} mais`}
            />
          </>
        )}
      </div>
    </div>
  )
}
