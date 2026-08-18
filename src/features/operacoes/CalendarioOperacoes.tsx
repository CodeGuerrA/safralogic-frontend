import { useRef, useState } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import ptBr from '@fullcalendar/core/locales/pt-br'
import type { EventContentArg } from '@fullcalendar/core'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Operacao, Talhao, TipoOperacao } from '@/api/tipos'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { APARENCIA_OPERACAO } from './aparencia'

interface CalendarioOperacoesProps {
  readonly operacoes: Operacao[]
  readonly talhaoPorId: Map<number, Talhao>
}

type Visao = 'dayGridMonth' | 'dayGridWeek'

/**
 * Calendário de operações.
 *
 * Duas coisas fazem um calendário parecer "biblioteca com tema aplicado": a
 * barra de controle e o desenho do evento. Aqui as duas são nossas —
 * a toolbar do FullCalendar é desligada e controlada pela API via ref, e o
 * evento é renderizado por `eventContent` como pílula com ícone, em vez do
 * pontinho padrão.
 */
export function CalendarioOperacoes({
  operacoes,
  talhaoPorId,
}: CalendarioOperacoesProps) {
  const ref = useRef<FullCalendar>(null)
  const [titulo, setTitulo] = useState('')
  const [visao, setVisao] = useState<Visao>('dayGridMonth')

  const api = () => ref.current?.getApi()

  function trocarVisao(nova: Visao) {
    setVisao(nova)
    api()?.changeView(nova)
  }

  const eventos = operacoes.map((op) => {
    const { rotulo, cor } = APARENCIA_OPERACAO[op.type]
    const talhao = talhaoPorId.get(op.fieldId)
    return {
      id: String(op.id),
      title: rotulo,
      start: op.hora ? `${op.date}T${op.hora}` : op.date,
      allDay: !op.hora,
      backgroundColor: cor,
      borderColor: cor,
      extendedProps: {
        tipo: op.type,
        talhao: talhao?.name ?? 'Talhão não encontrado',
        hora: op.hora,
        concluida: op.status === 'COMPLETED',
      },
    }
  })

  /** Pílula com ícone, hora e talhão — no lugar do ponto + texto do padrão. */
  function conteudoEvento(arg: EventContentArg) {
    const { tipo, talhao, hora, concluida } = arg.event.extendedProps as {
      tipo: TipoOperacao
      talhao: string
      hora: string
      concluida: boolean
    }
    const { rotulo, cor, icone: Icone } = APARENCIA_OPERACAO[tipo]
    const sufixoHora = hora ? ` às ${hora}` : ''

    return (
      <div
        /*
         * A cor vai aqui, na pílula — o fundo do wrapper do FullCalendar é
         * zerado no CSS para ele não desenhar por baixo. Sem esta linha o
         * evento fica texto branco sobre branco.
         */
        style={{ backgroundColor: cor }}
        className={cn(
          'flex w-full items-center gap-1.5 overflow-hidden rounded-md px-1.5 py-1 text-white',
          concluida && 'opacity-45',
        )}
        title={`${rotulo} — ${talhao}${sufixoHora}`}
      >
        <Icone className="size-3 shrink-0" aria-hidden />
        <span className="truncate text-[11px] leading-tight font-semibold">
          {hora && <span className="tabular-nums opacity-80">{hora} </span>}
          {talhao}
        </span>
        {concluida && <span className="ml-auto shrink-0 text-[10px]">✓</span>}
      </div>
    )
  }

  return (
    <div>
      {/* Barra de controle própria */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Mês anterior"
            onClick={() => api()?.prev()}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Próximo mês"
            onClick={() => api()?.next()}
          >
            <ChevronRight />
          </Button>
          <h2 className="ml-2 text-lg font-semibold capitalize">{titulo}</h2>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => api()?.today()}>
            Hoje
          </Button>

          {/* Alternador de visão com indicador deslizante */}
          <div className="bg-muted flex rounded-lg p-1">
            {(
              [
                ['dayGridMonth', 'Mês'],
                ['dayGridWeek', 'Semana'],
              ] as const
            ).map(([valor, rotulo]) => (
              <button
                key={valor}
                type="button"
                onClick={() => trocarVisao(valor)}
                aria-pressed={visao === valor}
                className={cn(
                  'rounded-md px-3 py-1 text-xs font-medium transition-colors',
                  visao === valor
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {rotulo}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="calendario-safra">
        <FullCalendar
          ref={ref}
          plugins={[dayGridPlugin]}
          initialView="dayGridMonth"
          locale={ptBr}
          events={eventos}
          eventContent={conteudoEvento}
          /*
           * contentHeight fixo em vez de height="auto": com altura automática
           * as linhas encolhem nos meses vazios e a grade fica com aspecto de
           * tabela espremida. Altura constante mantém o ritmo entre os meses.
           */
          contentHeight={visao === 'dayGridMonth' ? 620 : 320}
          headerToolbar={false}
          datesSet={(info) => setTitulo(info.view.title)}
          dayMaxEvents={3}
          moreLinkText={(n) => `+${n}`}
          fixedWeekCount={false}
          dayHeaderFormat={{ weekday: 'short' }}
        />
      </div>
    </div>
  )
}
