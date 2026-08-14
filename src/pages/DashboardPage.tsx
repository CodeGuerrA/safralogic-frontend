import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import ptBr from '@fullcalendar/core/locales/pt-br'
import { CalendarClock, LandPlot, TriangleAlert, Users, Warehouse } from 'lucide-react'
import {
  listarFazendas,
  listarOperacoes,
  listarProdutores,
  listarTalhoes,
} from '@/api/recursos'
import type { Talhao } from '@/api/tipos'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import { LegendaOperacoes } from '@/features/operacoes/LegendaOperacoes'
import { ProximasOperacoes } from '@/features/operacoes/ProximasOperacoes'
import { IndicadorCard } from '@/components/IndicadorCard'
import { EstadoErro } from '@/components/EstadoErro'
import { Skeleton } from '@/components/ui/skeleton'
import { formatarArea } from '@/lib/formatadores'

const hojeIso = () => new Date().toISOString().slice(0, 10)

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
      (operacoes.data ?? []).map((op) => {
        const { rotulo, cor } = APARENCIA_OPERACAO[op.type]
        const talhao = talhaoPorId.get(op.fieldId)
        return {
          id: String(op.id),
          title: `${rotulo}${talhao ? ` — ${talhao.name}` : ''}`,
          start: op.hora ? `${op.date}T${op.hora}` : op.date,
          backgroundColor: cor,
          /*
           * Mesma cor na borda, não 'transparent': no modo mês o FullCalendar
           * desenha operação com horário como um ponto cuja cor vem da BORDA.
           */
          borderColor: cor,
          classNames: op.status === 'COMPLETED' ? ['opacity-50'] : [],
        }
      }),
    [operacoes.data, talhaoPorId],
  )

  const pendentes = (operacoes.data ?? []).filter((o) => o.status === 'PENDING')
  const atrasadas = pendentes.filter((o) => o.date < hojeIso()).length
  const areaTotal = (talhoes.data ?? []).reduce((s, t) => s + t.area, 0)
  const semTalhao = (fazendas.data ?? []).filter((f) => f.fieldCount === 0).length

  function recarregar() {
    void produtores.refetch()
    void fazendas.refetch()
    void talhoes.refetch()
    void operacoes.refetch()
  }

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar o painel"
        mensagem={erro.message}
        aoTentarDeNovo={recarregar}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/*
        Indicadores com detalhe: o número sozinho informa pouco. "12 fazendas"
        vira acionável quando diz que 3 estão sem talhão cadastrado.
      */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <IndicadorCard
          indice={0}
          rotulo="Produtores"
          valor={produtores.data?.length}
          icone={Users}
          carregando={carregando}
        />
        <IndicadorCard
          indice={1}
          rotulo="Fazendas"
          valor={fazendas.data?.length}
          detalhe={semTalhao > 0 ? `${semTalhao} sem talhão cadastrado` : undefined}
          icone={Warehouse}
          carregando={carregando}
        />
        <IndicadorCard
          indice={2}
          rotulo="Talhões"
          valor={talhoes.data?.length}
          detalhe={areaTotal > 0 ? `${formatarArea(areaTotal)} no total` : undefined}
          icone={LandPlot}
          carregando={carregando}
        />
        <IndicadorCard
          indice={3}
          rotulo="Operações pendentes"
          valor={pendentes.length}
          detalhe={atrasadas > 0 ? `${atrasadas} com data vencida` : undefined}
          icone={atrasadas > 0 ? TriangleAlert : CalendarClock}
          destaque={atrasadas > 0}
          carregando={carregando}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* Calendário */}
        <section className="border-border bg-card rounded-xl border p-4 shadow-sm sm:p-5">
          {carregando ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-56" />
              <Skeleton className="h-[520px] w-full" />
            </div>
          ) : (
            <>
              <div className="border-border mb-4 border-b pb-4">
                <LegendaOperacoes />
              </div>

              {eventos.length === 0 && (
                <p className="text-muted-foreground border-border mb-4 rounded-lg border border-dashed px-4 py-3 text-sm">
                  Nenhuma operação agendada ainda. As que você criar aparecem no
                  calendário abaixo.
                </p>
              )}

              <div className="calendario-safra">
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
                  fixedWeekCount={false}
                />
              </div>
            </>
          )}
        </section>

        {/* Próximas operações */}
        <section className="border-border bg-card h-fit rounded-xl border p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-semibold">Próximas operações</h2>
            {!carregando && pendentes.length > 0 && (
              <span className="bg-primary-subtle text-accent-foreground rounded-full px-2.5 py-1 text-xs font-semibold">
                {pendentes.length}
              </span>
            )}
          </div>

          <ProximasOperacoes
            operacoes={operacoes.data}
            talhaoPorId={talhaoPorId}
            carregando={carregando}
          />
        </section>
      </div>
    </div>
  )
}
