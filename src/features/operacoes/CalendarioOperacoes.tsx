import { useRef, useState } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import ptBr from '@fullcalendar/core/locales/pt-br'
import type { EventContentArg, EventDropArg } from '@fullcalendar/core'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Operacao, Talhao, TipoOperacao } from '@/api/tipos'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { APARENCIA_OPERACAO } from './aparencia'

interface CalendarioOperacoesProps {
  readonly operacoes: Operacao[]
  readonly talhaoPorId: Map<number, Talhao>
  /**
   * Chamado ao soltar a operação em outro dia. Deve resolver quando o novo
   * horário estiver salvo — rejeitar devolve a pílula ao lugar de origem, para
   * a tela não afirmar uma data que o servidor não aceitou.
   */
  readonly aoRemarcar?: (operacaoId: number, quando: Date) => Promise<void>
  /** Chamado ao clicar num dia vazio, com a data no formato ISO (YYYY-MM-DD). */
  readonly aoClicarData?: (dataIso: string) => void
  /** Chamado ao clicar numa operação já agendada. */
  readonly aoClicarOperacao?: (operacaoId: number) => void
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
  aoRemarcar,
  aoClicarData,
  aoClicarOperacao,
}: CalendarioOperacoesProps) {
  const ref = useRef<FullCalendar>(null)
  const [titulo, setTitulo] = useState('')
  const [visao, setVisao] = useState<Visao>('dayGridMonth')

  const api = () => ref.current?.getApi()

  async function soltarOperacao(info: EventDropArg) {
    const quando = info.event.start
    // Sem data nova não há o que salvar; devolver evita deixar a pílula solta
    // num estado que não corresponde a nada.
    if (!aoRemarcar || !quando) {
      info.revert()
      return
    }
    try {
      await aoRemarcar(Number(info.event.id), quando)
    } catch {
      // A pílula volta ao dia de origem: manter a posição nova daria a
      // entender que salvou. Quem chama é responsável por avisar do erro.
      info.revert()
    }
  }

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
      /*
       * Concluída não se arrasta: ela registra o que já aconteceu no campo, e
       * o backend recusa o reagendamento. Desligar por evento evita oferecer um
       * gesto que terminaria em erro -- a regra de verdade mora no domínio,
       * aqui é só não prometer o que não vai acontecer.
       */
      editable: aoRemarcar !== undefined && op.status !== 'COMPLETED',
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
         * Ponto na cor da operação e texto escuro, como no resto do app (SeloOperacao):
         * texto branco sobre a cor reprovava no AA, e faixa colorida na lateral é
         * antipadrão (side-tab). O fundo do wrapper do FullCalendar é zerado no CSS.
         */
        className={cn(
          'bg-card text-foreground border-border flex w-full items-center gap-1.5 overflow-hidden rounded-md border px-1.5 py-1',
          concluida && 'text-muted-foreground',
        )}
        title={`${rotulo} — ${talhao}${sufixoHora}${concluida ? ' (feita)' : ''}`}
      >
        <span
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: cor }}
          aria-hidden
        />
        <Icone className="text-muted-foreground size-3 shrink-0" aria-hidden />
        <span className="text-legenda truncate leading-tight font-semibold">
          {hora && <span className="tabular-nums">{hora} </span>}
          {talhao}
        </span>
        {concluida && (
          <Check
            className="text-success-strong ml-auto size-3 shrink-0"
            aria-label="feita"
          />
        )}
      </div>
    )
  }

  return (
    <div>
      {/* Barra de controle própria */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost" /* design-ok: botão só de ícone */
            size="icon"
            aria-label="Mês anterior"
            onClick={() => api()?.prev()}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost" /* design-ok: botão só de ícone */
            size="icon"
            aria-label="Próximo mês"
            onClick={() => api()?.next()}
          >
            <ChevronRight />
          </Button>
          {/* Só a primeira letra: "capitalize" fazia "Novembro De 2026". */}
          <h2 className="ml-2 text-lg font-semibold">
            {titulo.charAt(0).toUpperCase() + titulo.slice(1)}
          </h2>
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
                  'rounded-md px-3 py-1 text-xs font-medium transition-colors max-lg:min-h-11',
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
          plugins={[dayGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          locale={ptBr}
          events={eventos}
          eventContent={conteudoEvento}
          /*
           * Arrastar só é oferecido quando há para onde salvar. Deixar
           * `editable` fixo permitiria mover a pílula numa tela sem handler, e
           * ela voltaria sozinha no próximo render — parece bug para quem usa.
           */
          editable={Boolean(aoRemarcar)}
          eventStartEditable={Boolean(aoRemarcar)}
          eventDurationEditable={false}
          eventDrop={(info) => void soltarOperacao(info)}
          /*
           * dateStr já vem como YYYY-MM-DD nas células de dia inteiro, que é o
           * formato que o formulário espera — não passa por Date, então não há
           * conversão de fuso para errar o dia.
           */
          dateClick={aoClicarData ? (info) => aoClicarData(info.dateStr) : undefined}
          /*
           * O id volta como string porque foi assim que entrou no evento. O
           * FullCalendar trata clique no dia e clique no evento como gestos
           * distintos, então abrir o detalhe aqui não dispara o dateClick junto.
           */
          eventClick={
            aoClicarOperacao
              ? (info) => aoClicarOperacao(Number(info.event.id))
              : undefined
          }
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
