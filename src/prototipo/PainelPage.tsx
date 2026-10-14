import { CalendarDays, ChevronRight, Plus } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'
import type { EstadoOperacao } from './dados'
import { Selo } from './Selo'

const INDICADORES = [
  { rotulo: 'Para hoje', valor: 2, detalhe: 'operações' },
  { rotulo: 'Nesta semana', valor: 5, detalhe: 'operações' },
  { rotulo: 'Atrasadas', valor: 1, detalhe: 'precisa remarcar', alerta: true },
  { rotulo: 'Visitas em aberto', valor: 3, detalhe: 'sem relatório' },
]

interface Compromisso {
  tipo: string
  cor: string
  onde: string
  hora: string
  estado?: EstadoOperacao
  rotuloEstado?: string
}

const HOJE: Compromisso[] = [
  {
    tipo: 'Adubação',
    cor: 'bg-op-adubacao',
    onde: 'Talhão 13 — Milho',
    hora: '03/10',
    estado: 'atrasada',
    rotuloEstado: 'Atrasada há 2 dias',
  },
  {
    tipo: 'Pulverização',
    cor: 'bg-op-pulverizacao',
    onde: 'Talhão 12 — Soja',
    hora: '06:00',
    estado: 'hoje',
    rotuloEstado: 'Hoje',
  },
]

const SEMANA: { dia: string; itens: Compromisso[] }[] = [
  {
    dia: 'Terça, 6 de outubro',
    itens: [{ tipo: 'Plantio', cor: 'bg-op-plantio', onde: 'Gleba Sul', hora: '06:15' }],
  },
  {
    dia: 'Quinta, 8 de outubro',
    itens: [
      { tipo: 'Calagem', cor: 'bg-op-calagem', onde: 'Pivô 1', hora: '08:00' },
      {
        tipo: 'Visita técnica',
        cor: 'bg-op-outro',
        onde: 'Fazenda Boa Vista',
        hora: '14:00',
      },
    ],
  },
  {
    dia: 'Domingo, 11 de outubro',
    itens: [
      { tipo: 'Colheita', cor: 'bg-op-colheita', onde: 'Gleba Norte', hora: '07:30' },
    ],
  },
]

function Linha({ c }: { readonly c: Compromisso }) {
  return (
    <li>
      <a href="#operacao" className="hover:bg-muted/50 flex items-center gap-3 px-4 py-3">
        <span className="text-meta text-muted-foreground w-11 shrink-0 tabular-nums">
          {c.hora}
        </span>
        <span className={cn('size-2.5 shrink-0 rounded-full', c.cor)} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="text-corpo block font-medium">{c.tipo}</span>
          <span className="text-meta text-muted-foreground line-clamp-2 block">
            {c.onde}
          </span>
        </span>
        {c.estado && c.rotuloEstado && <Selo estado={c.estado}>{c.rotuloEstado}</Selo>}
        <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
      </a>
    </li>
  )
}

export function PainelPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:px-6 lg:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-titulo font-semibold">Agendamento</h1>
          <p className="text-corpo text-muted-foreground">
            Segunda-feira, 5 de outubro de 2026
          </p>
        </div>
        <button
          type="button"
          className={cn(buttonVariants({ size: 'lg' }), 'rounded-botao w-full sm:w-auto')}
        >
          <Plus aria-hidden />
          Agendar operação
        </button>
      </header>

      <ul
        aria-label="Resumo da agenda"
        className="bg-card border-border rounded-cartao divide-border grid grid-cols-2 divide-x divide-y border lg:grid-cols-4 lg:divide-y-0"
      >
        {INDICADORES.map((i) => (
          <li key={i.rotulo} className="p-4 sm:p-5">
            <p
              className={cn(
                'text-meta',
                i.alerta
                  ? 'text-destructive-strong font-medium'
                  : 'text-muted-foreground',
              )}
            >
              {i.rotulo}
            </p>
            <p className="text-numero mt-1 font-semibold tabular-nums">{i.valor}</p>
            <p className="text-meta text-muted-foreground mt-1">{i.detalhe}</p>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section aria-labelledby="titulo-hoje" className="space-y-2">
          <h2 id="titulo-hoje" className="text-secao font-semibold">
            Hoje
          </h2>
          <ul className="bg-card border-border rounded-cartao divide-border divide-y border">
            {HOJE.map((c) => (
              <Linha key={c.tipo} c={c} />
            ))}
          </ul>
        </section>

        <section aria-labelledby="titulo-semana" className="space-y-2">
          <div className="flex min-h-10 items-center justify-between gap-3">
            <h2 id="titulo-semana" className="text-secao font-semibold">
              Próximos 7 dias
            </h2>
            <a
              href="#calendario"
              className="text-corpo hover:bg-muted rounded-botao inline-flex h-10 items-center gap-1.5 px-3 font-medium"
            >
              <CalendarDays className="size-4" aria-hidden />
              Ver o mês
            </a>
          </div>
          <div className="bg-card border-border rounded-cartao divide-border divide-y overflow-hidden border">
            {SEMANA.map((d) => (
              <div key={d.dia}>
                <p className="text-meta text-muted-foreground bg-muted/60 border-border border-b px-4 py-2 font-medium">
                  {d.dia}
                </p>
                <ul className="divide-border divide-y">
                  {d.itens.map((c) => (
                    <Linha key={c.tipo} c={c} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
