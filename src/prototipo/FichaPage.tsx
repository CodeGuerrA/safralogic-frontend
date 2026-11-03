import type { ReactNode } from 'react'
import { ChevronRight, Calculator, Ellipsis, Eye, Plus, Sprout } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'
import { OPERACOES, ROTULO_ESTADO, VISITAS } from './dados'
import { Selo } from './Selo'
import satelite from './satelite.jpg'

const acaoDeSecao =
  'text-corpo text-foreground hover:bg-muted rounded-botao inline-flex h-10 items-center gap-1.5 px-3 font-medium'

function Secao({
  titulo,
  contagem,
  acao,
  children,
}: {
  readonly titulo: string
  readonly contagem?: number
  readonly acao?: string
  readonly children: ReactNode
}) {
  return (
    <section className="space-y-2">
      <div className="flex min-h-10 items-center justify-between gap-3">
        <h2 className="text-secao font-semibold">
          {titulo}
          {contagem !== undefined && (
            <span className="text-muted-foreground ml-2 font-normal tabular-nums">
              {contagem}
            </span>
          )}
        </h2>
        {acao && (
          <button type="button" className={acaoDeSecao}>
            <Plus className="size-4" aria-hidden />
            {acao}
          </button>
        )}
      </div>
      {children}
    </section>
  )
}

const SEGMENTOS = [
  { estado: 'concluida', cor: 'bg-success', rotulo: 'Concluída' },
  { estado: 'hoje', cor: 'bg-warning', rotulo: 'Hoje' },
  { estado: 'pendente', cor: 'bg-border', rotulo: 'Pendente' },
] as const

const ORDEM = SEGMENTOS.map((s) => s.estado as string)

export function FichaPage() {
  const concluidas = OPERACOES.filter((o) => o.estado === 'concluida').length

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <nav aria-label="Você está em" className="text-meta text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <a href="#talhoes" className="hover:text-foreground">
              Talhões
            </a>
          </li>
          <li className="flex items-center gap-1">
            <ChevronRight className="size-3.5" aria-hidden />
            <a href="#fazenda" className="hover:text-foreground">
              Fazenda Boa Vista
            </a>
          </li>
          <li aria-current="page" className="text-foreground flex items-center gap-1">
            <ChevronRight className="text-muted-foreground size-3.5" aria-hidden />
            Talhão 12
          </li>
        </ol>
      </nav>

      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-titulo font-semibold">Talhão 12 — Soja</h1>
          <p className="text-corpo text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-success-strong inline-flex items-center gap-1.5 font-medium">
              <span className="bg-success size-2 rounded-full" aria-hidden />
              <span>Safra 2025/26 em andamento</span>
            </span>
            <span>Fazenda Boa Vista, de João Batista Moreira</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={cn(
              buttonVariants({ variant: 'secondary', size: 'lg' }),
              'rounded-botao flex-1 sm:flex-none',
            )}
          >
            Editar
          </button>
          <button
            type="button"
            className={cn(
              buttonVariants({ size: 'lg' }),
              'rounded-botao order-first w-full sm:order-none sm:w-auto',
            )}
          >
            <Calculator aria-hidden />
            Abrir calculadora
          </button>
          <button
            type="button"
            aria-label="Mais ações do talhão"
            className="hover:bg-muted border-border grid size-12 shrink-0 place-items-center rounded-full border"
          >
            <Ellipsis className="size-5" aria-hidden />
          </button>
        </div>
      </header>

      <section
        aria-label="Resumo do talhão"
        className="bg-card border-border rounded-cartao grid overflow-hidden border lg:grid-cols-[1.35fr_1fr]"
      >
        <figure className="relative min-h-56 lg:min-h-80">
          <img
            src={satelite}
            alt="Imagem de satélite da região da Fazenda Boa Vista, com o ponto da sede marcado"
            className="absolute inset-0 size-full object-cover"
          />
          <span
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
            aria-hidden
          >
            <span className="size-3.5 rounded-full bg-white ring-4 ring-black/30" />
          </span>
          <figcaption className="text-legenda absolute right-3 bottom-3 left-3 flex flex-wrap items-end justify-between gap-2 text-white">
            <span className="rounded-dica bg-black/65 px-2.5 py-1.5 backdrop-blur-sm"> {/* design-ok: rótulo por cima do mapa; o desfoque mantém o texto legível sobre a imagem */}
              <span className="text-meta block font-semibold">
                Localização da Fazenda Boa Vista
              </span>
              <span>Rio Verde (GO). O contorno do talhão ainda não é registrado.</span>
            </span>
            <span className="rounded-dica bg-black/55 px-2 py-1">
              Imagem: Esri World Imagery
            </span>
          </figcaption>
        </figure>

        <div className="divide-border grid grid-cols-2 divide-x divide-y">
          <div className="p-5">
            <p className="text-meta text-muted-foreground">Área</p>
            <p className="mt-1 flex items-baseline gap-1">
              <span className="text-numero font-semibold tabular-nums">148,5</span>
              <span className="text-destaque text-muted-foreground">ha</span>
            </p>
            <p className="text-meta text-muted-foreground mt-1">Latossolo vermelho</p>
          </div>
          <div className="p-5">
            <p className="text-meta text-muted-foreground">Próxima operação</p>
            <p className="text-secao mt-1 font-semibold">Pulverização</p>
            <p className="text-meta text-warning-strong mt-1 font-medium">
              Hoje, às 06:00
            </p>
          </div>
          <div className="col-span-2 p-5">
            <p className="text-meta text-muted-foreground">Operações da safra</p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="text-numero font-semibold tabular-nums">{concluidas}</span>
              <span className="text-destaque text-muted-foreground">
                de {OPERACOES.length} concluída
              </span>
            </p>
            <div className="mt-4 flex h-2 gap-1" aria-hidden>
              {[...OPERACOES]
                .sort((a, b) => ORDEM.indexOf(a.estado) - ORDEM.indexOf(b.estado))
                .map((o) => (
                  <span
                    key={o.tipo}
                    className={cn(
                      'flex-1 rounded-full',
                      SEGMENTOS.find((s) => s.estado === o.estado)?.cor,
                    )}
                  />
                ))}
            </div>
            <ul className="text-meta text-muted-foreground mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
              {SEGMENTOS.map((s) => (
                <li key={s.estado} className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'size-2 rounded-full',
                      s.cor,
                      s.estado === 'pendente' && 'bg-input',
                    )}
                    aria-hidden
                  />
                  {s.rotulo}: {OPERACOES.filter((o) => o.estado === s.estado).length}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-8">
          <Secao titulo="Operações" contagem={OPERACOES.length} acao="Nova operação">
            <ul className="bg-card border-border rounded-cartao divide-border divide-y border">
              {OPERACOES.map((o) => (
                <li key={o.tipo}>
                  <a
                    href="#operacao"
                    className="hover:bg-muted/50 flex items-center gap-3 px-4 py-3"
                  >
                    <span
                      className={cn('size-2.5 shrink-0 rounded-full', o.cor)}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className="text-corpo block font-medium">{o.tipo}</span>
                      <span className="text-meta text-muted-foreground line-clamp-2 block">
                        {o.quando}, {o.detalhe}
                      </span>
                    </span>
                    <Selo estado={o.estado}>{ROTULO_ESTADO[o.estado]}</Selo>
                    <ChevronRight
                      className="text-muted-foreground size-4 shrink-0"
                      aria-hidden
                    />
                  </a>
                </li>
              ))}
            </ul>
          </Secao>

          <Secao titulo="Visitas técnicas" contagem={VISITAS.length} acao="Nova visita">
            <ul className="bg-card border-border rounded-cartao divide-border divide-y border">
              {VISITAS.map((v) => (
                <li key={v.titulo}>
                  <a
                    href="#visita"
                    className="hover:bg-muted/50 flex items-center gap-3 px-4 py-3"
                  >
                    <Eye className="text-muted-foreground size-5 shrink-0" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="text-corpo block font-medium">{v.titulo}</span>
                      <span className="text-meta text-muted-foreground line-clamp-2 block">
                        {v.quando}, {v.detalhe}
                      </span>
                    </span>
                    <Selo estado={v.estado}>{v.rotuloEstado}</Selo>
                    <ChevronRight
                      className="text-muted-foreground size-4 shrink-0"
                      aria-hidden
                    />
                  </a>
                </li>
              ))}
            </ul>
          </Secao>
        </div>

        <div className="space-y-8">
          <Secao titulo="Ciclos de safra">
            <ul className="bg-card border-border rounded-cartao divide-border divide-y border">
              <li className="flex items-center gap-3 px-4 py-3">
                <Sprout className="text-primary size-5 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="text-corpo block font-medium">Soja 2025/26</span>
                  <span className="text-meta text-muted-foreground block">
                    Desde 01/10/2025, em andamento
                  </span>
                </span>
              </li>
              <li className="flex items-center gap-3 px-4 py-3">
                <Sprout className="text-muted-foreground size-5 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="text-corpo block font-medium">
                    Milho safrinha 2024/25
                  </span>
                  <span className="text-meta text-muted-foreground block">
                    01/10/2024 a 01/03/2025
                  </span>
                </span>
              </li>
            </ul>
          </Secao>

          <Secao titulo="Dados do talhão">
            <dl className="bg-card border-border rounded-cartao divide-border divide-y border">
              {[
                ['Produtor', 'João Batista Moreira'],
                ['Fazenda', 'Fazenda Boa Vista'],
                ['Município', 'Rio Verde (GO)'],
                ['Cultura atual', 'Soja'],
                ['Solo', 'Latossolo vermelho'],
                ['Manual de recomendação', 'Cerrado (Embrapa)'],
              ].map(([rotulo, valor]) => (
                <div key={rotulo} className="grid grid-cols-[9rem_1fr] gap-3 px-4 py-3">
                  <dt className="text-meta text-muted-foreground">{rotulo}</dt>
                  <dd className="text-corpo">{valor}</dd>
                </div>
              ))}
            </dl>
          </Secao>
        </div>
      </div>
    </div>
  )
}
