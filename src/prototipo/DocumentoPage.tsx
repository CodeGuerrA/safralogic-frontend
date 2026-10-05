import { BookOpenCheck, ChevronRight, Download, FileText } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'

/*
 * Valores de exemplo, mas a conta é verdadeira: saturação por bases,
 * NC = T × (V2 − V1) ÷ PRNT = 8,2 × 18 ÷ 85 = 1,736 → 1,7 t/ha (ABNT NBR 5891);
 * 1,7 × 148,5 ha = 252,45 → 252,4 t.
 */
const ENTRADAS = [
  { rotulo: 'CTC a pH 7 (T)', valor: '8,2', unidade: 'cmolc/dm³', origem: 'do laudo' },
  {
    rotulo: 'Saturação por bases atual (V1)',
    valor: '32',
    unidade: '%',
    origem: 'do laudo',
  },
  {
    rotulo: 'Saturação por bases desejada (V2)',
    valor: '50',
    unidade: '%',
    origem: 'manual, para soja',
  },
  {
    rotulo: 'PRNT do calcário',
    valor: '85',
    unidade: '%',
    origem: 'informado pelo agrônomo',
  },
]

export function DocumentoPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-6 sm:px-6 lg:py-10">
      <nav aria-label="Você está em" className="text-meta text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <a href="#talhoes" className="hover:text-foreground">
              Talhões
            </a>
          </li>
          <li className="flex items-center gap-1">
            <ChevronRight className="size-3.5" aria-hidden />
            <a href="#talhao" className="hover:text-foreground">
              Talhão 12
            </a>
          </li>
          <li aria-current="page" className="text-foreground flex items-center gap-1">
            <ChevronRight className="text-muted-foreground size-3.5" aria-hidden />
            Recomendação de calagem
          </li>
        </ol>
      </nav>

      <header className="space-y-3">
        <h1 className="text-titulo font-semibold">
          Recomendação de calagem do Talhão 12, safra de soja 2025/26
        </h1>
        <p className="text-destaque max-w-2xl">
          Aplicar <strong className="font-semibold">1,7 t/ha</strong> de calcário com PRNT
          85%, incorporado até 20 cm, antes do plantio.
        </p>
        <dl className="text-meta grid gap-x-6 gap-y-1 pt-1 sm:grid-cols-[auto_1fr]">
          <dt className="text-muted-foreground">Feita por</dt>
          <dd>Guilherme Rubatto, engenheiro agrônomo, em 05/10/2026</dd>
          <dt className="text-muted-foreground">A partir de</dt>
          <dd>Laudo de solo de 12/09/2026, camada de 0 a 20 cm</dd>
        </dl>
        <div className="flex flex-col gap-2 pt-2 sm:flex-row">
          <button
            type="button"
            className={cn(buttonVariants({ size: 'lg' }), 'rounded-botao')}
          >
            <Download aria-hidden />
            Baixar PDF para assinar
          </button>
          <button
            type="button"
            className={cn(
              buttonVariants({ variant: 'secondary', size: 'lg' }),
              'rounded-botao',
            )}
          >
            <FileText aria-hidden />
            Ver o laudo
          </button>
        </div>
      </header>

      <div className="bg-muted rounded-cartao flex gap-3 p-4">
        <BookOpenCheck className="text-foreground mt-0.5 size-5 shrink-0" aria-hidden />
        <p className="text-corpo">
          <span className="font-semibold">
            Manual do Cerrado (Embrapa), método da saturação por bases.
          </span>{' '}
          Escolhido pela UF da fazenda (GO). Vale para a camada de 0 a 20 cm.
        </p>
      </div>

      <section aria-labelledby="titulo-conta" className="space-y-3">
        <h2 id="titulo-conta" className="text-secao font-semibold">
          Como a dose foi calculada
        </h2>
        <div className="bg-card border-border rounded-cartao overflow-hidden border">
          <dl className="divide-border divide-y">
            {ENTRADAS.map((e) => (
              <div
                key={e.rotulo}
                className="flex items-baseline justify-between gap-4 px-4 py-3"
              >
                <dt className="min-w-0">
                  <span className="text-corpo block">{e.rotulo}</span>
                  <span className="text-meta text-muted-foreground block">
                    {e.origem}
                  </span>
                </dt>
                <dd className="text-corpo shrink-0 text-right tabular-nums">
                  {e.valor} <span className="text-muted-foreground">{e.unidade}</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="bg-muted/60 border-border text-meta text-muted-foreground border-t px-4 py-3 tabular-nums">
            T × (V2 − V1) ÷ PRNT = 8,2 × 18 ÷ 85 = 1,736
          </div>
          <div className="border-border flex items-baseline justify-between gap-4 border-t px-4 py-4">
            <span className="text-destaque font-semibold">Necessidade de calcário</span>
            <span className="text-numero font-semibold tabular-nums">
              1,7{' '}
              <span className="text-destaque text-muted-foreground font-normal">
                t/ha
              </span>
            </span>
          </div>
          <div className="border-border text-corpo flex items-baseline justify-between gap-4 border-t px-4 py-3">
            <span>Para os 148,5 ha do talhão</span>
            <span className="font-semibold tabular-nums">252,4 t</span>
          </div>
        </div>
        <p className="text-meta text-muted-foreground max-w-prose">
          Arredondamento pela ABNT NBR 5891. Se o calcário comprado tiver outro PRNT, a
          dose muda: refaça o cálculo com o valor da embalagem.
        </p>
      </section>

      <section aria-labelledby="titulo-assinatura" className="space-y-3">
        <h2 id="titulo-assinatura" className="text-secao font-semibold">
          Assinatura
        </h2>
        <div className="border-border rounded-cartao border border-dashed p-5">
          <div className="border-foreground mb-2 h-12 max-w-xs border-b" />
          <p className="text-corpo font-medium">Guilherme Rubatto</p>
          <p className="text-meta text-muted-foreground">
            Engenheiro agrônomo, CREA preenchido no perfil
          </p>
          <p className="text-meta text-muted-foreground">Rio Verde (GO), 05/10/2026</p>
        </div>
        <p className="text-meta text-muted-foreground max-w-prose">
          Esta recomendação vale para o laudo de 12/09/2026. Um laudo novo pede um cálculo
          novo.
        </p>
      </section>
    </div>
  )
}
