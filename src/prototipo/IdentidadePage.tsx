import type { ReactNode } from 'react'
import { CalendarClock, Plus } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'

interface Amostra {
  nome: string
  funcao: string
  hex: string
  fundo: string
  contraste?: string
}

const NEUTROS: Amostra[] = [
  { nome: 'Fundo', funcao: 'Área de trabalho', hex: '#f5f7f5', fundo: 'bg-background' },
  {
    nome: 'Superfície',
    funcao: 'Cartões, listas, modais',
    hex: '#ffffff',
    fundo: 'bg-card',
  },
  {
    nome: 'Apoio',
    funcao: 'Campo desabilitado, hover',
    hex: '#edf1ee',
    fundo: 'bg-muted',
  },
  {
    nome: 'Divisória',
    funcao: 'Linhas entre itens (decorativa)',
    hex: '#dce1dd',
    fundo: 'bg-border',
  },
  {
    nome: 'Borda de campo',
    funcao: 'Contorno de input',
    hex: '#878e88',
    fundo: 'bg-input',
    contraste: '3,4:1',
  },
  {
    nome: 'Texto secundário',
    funcao: 'Metadados, legendas',
    hex: '#565d57',
    fundo: 'bg-muted-foreground',
    contraste: '6,3:1',
  },
  {
    nome: 'Texto',
    funcao: 'Títulos e corpo',
    hex: '#171c18',
    fundo: 'bg-foreground',
    contraste: '16:1',
  },
]

const ESTADOS = [
  {
    rotulo: 'Concluída',
    fundo: 'bg-success-subtle',
    texto: 'text-success-strong',
    ponto: 'bg-success',
    contraste: '6,4:1',
  },
  {
    rotulo: 'Hoje',
    fundo: 'bg-warning-subtle',
    texto: 'text-warning-strong',
    ponto: 'bg-warning',
    contraste: '6,3:1',
  },
  {
    rotulo: 'Atrasada há 2 dias',
    fundo: 'bg-destructive-subtle',
    texto: 'text-destructive-strong',
    ponto: 'bg-destructive',
    contraste: '7,4:1',
  },
]

const CATEGORIAS = [
  { rotulo: 'Plantio', ponto: 'bg-op-plantio' },
  { rotulo: 'Colheita', ponto: 'bg-op-colheita' },
  { rotulo: 'Pulverização', ponto: 'bg-op-pulverizacao' },
  { rotulo: 'Adubação', ponto: 'bg-op-adubacao' },
  { rotulo: 'Calagem', ponto: 'bg-op-calagem' },
  { rotulo: 'Outro', ponto: 'bg-op-outro' },
]

const TIPOS = [
  {
    nome: 'Número',
    classe: 'text-numero font-semibold tabular-nums',
    medida: '40 px',
    exemplo: '148,5',
  },
  {
    nome: 'Título da página',
    classe: 'text-titulo font-semibold',
    medida: '28 / 34 px',
    exemplo: 'Talhão 12 — Soja',
  },
  {
    nome: 'Seção',
    classe: 'text-secao font-semibold',
    medida: '20 / 28 px',
    exemplo: 'Operações da safra',
  },
  {
    nome: 'Destaque',
    classe: 'text-destaque font-medium',
    medida: '17 / 24 px',
    exemplo: 'Pulverização',
  },
  {
    nome: 'Corpo',
    classe: 'text-corpo',
    medida: '15 / 24 px',
    exemplo: 'Aplicar 2,1 t/ha de calcário com PRNT 85% antes do plantio.',
  },
  {
    nome: 'Metadado',
    classe: 'text-meta text-muted-foreground',
    medida: '13 / 18 px',
    exemplo: 'Fazenda Boa Vista, Rio Verde (GO)',
  },
  {
    nome: 'Legenda',
    classe: 'text-legenda text-muted-foreground',
    medida: '12 / 16 px',
    exemplo: 'Fonte: Embrapa Cerrados, Circular Técnica 32',
  },
]

const ESPACOS = [4, 8, 12, 16, 24, 32, 48]

const RAIOS = [
  { nome: 'Selo', classe: 'rounded-selo', medida: 'pílula', uso: 'Estado, contagem' },
  { nome: 'Dica', classe: 'rounded-dica', medida: '8 px', uso: 'Tooltip, menu' },
  { nome: 'Campo', classe: 'rounded-controle', medida: '8 px', uso: 'Input, select' },
  { nome: 'Botão', classe: 'rounded-botao', medida: '8 px', uso: 'Toda ação' },
  {
    nome: 'Cartão',
    classe: 'rounded-cartao',
    medida: '16 px',
    uso: 'Grupo de lista, painel',
  },
  {
    nome: 'Modal',
    classe: 'rounded-modal',
    medida: '20 px',
    uso: 'Modal no computador; no celular, tela cheia',
  },
]

function Secao({
  titulo,
  descricao,
  children,
}: Readonly<{
  titulo: string
  descricao: string
  children: ReactNode
}>) {
  return (
    <section className="space-y-5">
      <div className="max-w-2xl space-y-1">
        <h2 className="text-secao font-semibold">{titulo}</h2>
        <p className="text-corpo text-muted-foreground">{descricao}</p>
      </div>
      {children}
    </section>
  )
}

export function IdentidadePage() {
  return (
    <main className="mx-auto max-w-5xl space-y-16 px-4 py-8 sm:px-6 lg:py-12">
      <header className="max-w-2xl space-y-2">
        <h1 className="text-titulo font-semibold">Guia de identidade</h1>
        <p className="text-corpo text-muted-foreground">
          Sério, neutro e com cor só onde ela informa: a ação principal da tela e o estado
          das coisas. Todos os valores estão em{' '}
          <code className="text-meta">src/index.css</code> e passaram no contraste AA.
        </p>
      </header>

      <Secao
        titulo="Neutros tingidos"
        descricao="Quase cinza, mas puxados para o verde da marca. A tela fica calma e ainda parece da mesma família."
      >
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {NEUTROS.map((a) => (
            <li
              key={a.nome}
              className="bg-card border-border rounded-cartao overflow-hidden border"
            >
              <div className={cn('border-border h-16 border-b', a.fundo)} />
              <div className="space-y-0.5 p-3">
                <p className="text-corpo font-medium">{a.nome}</p>
                <p className="text-meta text-muted-foreground">{a.funcao}</p>
                <p className="text-legenda text-muted-foreground tabular-nums">
                  {a.hex}
                  {a.contraste && `, contraste ${a.contraste} no branco`}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao
        titulo="Cor com função"
        descricao="Verde só na ação principal, no foco e no item selecionado. Estado tem cor e sempre tem texto. Categoria de operação é um ponto colorido ao lado do nome, nunca texto branco sobre a cor."
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="bg-card border-border rounded-cartao space-y-4 border p-5">
            <p className="text-destaque font-medium">Marca</p>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className={cn(buttonVariants(), 'rounded-botao')}>
                Abrir calculadora
              </button>
              <span className="text-meta text-muted-foreground">#047857, 5,5:1</span>
            </div>
            <p className="text-meta text-muted-foreground">
              Uma por tela. As outras ações são neutras.
            </p>
          </div>

          <div className="bg-card border-border rounded-cartao space-y-3 border p-5">
            <p className="text-destaque font-medium">Estado</p>
            <ul className="space-y-2">
              {ESTADOS.map((e) => (
                <li key={e.rotulo} className="flex items-center justify-between gap-3">
                  <span
                    className={cn(
                      'text-meta rounded-selo inline-flex items-center gap-1.5 px-2.5 py-1 font-medium',
                      e.fundo,
                      e.texto,
                    )}
                  >
                    <span className={cn('size-1.5 rounded-full', e.ponto)} aria-hidden />
                    {e.rotulo}
                  </span>
                  <span className="text-legenda text-muted-foreground tabular-nums">
                    {e.contraste}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-card border-border rounded-cartao space-y-3 border p-5">
            <p className="text-destaque font-medium">Categoria de operação</p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
              {CATEGORIAS.map((c) => (
                <li key={c.rotulo} className="text-corpo flex items-center gap-2">
                  <span className={cn('size-2.5 rounded-full', c.ponto)} aria-hidden />
                  {c.rotulo}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Secao>

      <Secao
        titulo="Tipografia"
        descricao="Uma família só (Inter), números com largura fixa para alinhar em coluna. Quanto maior o texto, mais apertado o espaço entre letras."
      >
        <ul className="bg-card border-border rounded-cartao divide-border divide-y border">
          {TIPOS.map((t) => (
            <li
              key={t.nome}
              className="grid gap-1 p-4 sm:grid-cols-[10rem_1fr_6rem] sm:items-baseline sm:gap-4"
            >
              <span className="text-meta text-muted-foreground">{t.nome}</span>
              <span className={cn('min-w-0', t.classe)}>{t.exemplo}</span>
              <span className="text-legenda text-muted-foreground tabular-nums sm:text-right">
                {t.medida}
              </span>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao
        titulo="Espaçamento"
        descricao="Escala fixa em múltiplos de 4. Nenhum valor solto."
      >
        <ul className="bg-card border-border rounded-cartao space-y-3 border p-5">
          {ESPACOS.map((px) => (
            <li key={px} className="flex items-center gap-4">
              <span className="text-meta text-muted-foreground w-12 tabular-nums">
                {px} px
              </span>
              <span
                className="bg-primary-subtle border-primary/30 h-3 rounded-sm border"
                style={{ width: px * 4 }}
              />
            </li>
          ))}
        </ul>
      </Secao>

      <Secao
        titulo="Raio por elemento"
        descricao="Quanto mais o elemento contém outros, mais arredondado. Selo é pílula; botão e campo têm o mesmo canto de 8 px, para a ação se ler como parte do formulário."
      >
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {RAIOS.map((r) => (
            <li key={r.nome} className="space-y-2">
              <div className={cn('bg-card border-input h-16 border', r.classe)} />
              <p className="text-corpo font-medium">
                {r.nome}{' '}
                <span className="text-meta text-muted-foreground font-normal">
                  {r.medida}
                </span>
              </p>
              <p className="text-meta text-muted-foreground">{r.uso}</p>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao
        titulo="Na prática"
        descricao="Um trecho de ficha montado só com os tokens acima."
      >
        <div className="bg-card border-border rounded-cartao space-y-6 border p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-titulo font-semibold">Talhão 12 — Soja</h3>
              <p className="text-meta text-muted-foreground">
                Safra 2025/26, Fazenda Boa Vista, João Batista Moreira
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className={cn(buttonVariants({ variant: 'secondary' }), 'rounded-botao')}
              >
                Editar
              </button>
              <button type="button" className={cn(buttonVariants(), 'rounded-botao')}>
                Abrir calculadora
              </button>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:gap-10">
            <div>
              <p className="text-meta text-muted-foreground">Área</p>
              <p className="flex items-baseline gap-1">
                <span className="text-numero font-semibold tabular-nums">148,5</span>
                <span className="text-destaque text-muted-foreground">ha</span>
              </p>
            </div>
            <label className="block max-w-xs space-y-1.5">
              <span className="text-meta font-medium">PRNT do calcário (%)</span>
              <input
                defaultValue="85"
                inputMode="decimal"
                className="text-corpo border-input bg-card rounded-controle focus-visible:ring-ring h-11 w-full border px-3 tabular-nums focus-visible:ring-2 focus-visible:outline-none"
              />
              <span className="text-legenda text-muted-foreground block">
                Informado na embalagem do calcário.
              </span>
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-secao font-semibold">Operações</h4>
              <button
                type="button"
                className="text-corpo text-foreground hover:bg-muted rounded-botao inline-flex items-center gap-1.5 px-3 py-1.5 font-medium"
              >
                <Plus className="size-4" aria-hidden />
                Nova operação
              </button>
            </div>
            <ul className="border-border divide-border rounded-cartao divide-y border">
              <li className="flex items-center gap-3 p-3">
                <span
                  className="bg-op-pulverizacao size-2.5 shrink-0 rounded-full"
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <p className="text-corpo font-medium">Pulverização</p>
                  <p className="text-meta text-muted-foreground flex items-center gap-1">
                    <CalendarClock className="size-3.5" aria-hidden />
                    02/10/2026, 06:00
                  </p>
                </div>
                <span className="text-meta rounded-selo bg-warning-subtle text-warning-strong px-2.5 py-1 font-medium">
                  Hoje
                </span>
              </li>
              <li className="flex items-center gap-3 p-3">
                <span
                  className="bg-op-plantio size-2.5 shrink-0 rounded-full"
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <p className="text-corpo font-medium">Plantio</p>
                  <p className="text-meta text-muted-foreground flex items-center gap-1">
                    <CalendarClock className="size-3.5" aria-hidden />
                    20/09/2026, 06:30
                  </p>
                </div>
                <span className="text-meta rounded-selo bg-success-subtle text-success-strong px-2.5 py-1 font-medium">
                  Concluída
                </span>
              </li>
            </ul>
          </div>
        </div>
      </Secao>
    </main>
  )
}
