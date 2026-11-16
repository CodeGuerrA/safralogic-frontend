import { useState } from 'react'
import { ListFilter, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import {
  contarOpcoes,
  type FiltroDaLista,
  type OrdenacaoDaLista,
  type ValoresDosFiltros,
} from '@/components/filtrosDaLista'

const TODOS = '__todos__'

interface SeletorProps {
  readonly id: string
  readonly rotulo: string
  readonly valorAtual: string
  readonly rotuloAtual: string
  readonly ativo: boolean
  readonly opcoes: readonly { valor: string; rotulo: string; contagem?: number }[]
  readonly aoMudar: (valor: string) => void
  /** Na gaveta o rótulo fica em cima, visível; na barra ele vai dentro do botão. */
  readonly naGaveta?: boolean
  /** O "Ordenar por" sempre mostra o valor por inteiro, sem limite de largura. */
  readonly semLimite?: boolean
}

function Seletor({
  id,
  rotulo,
  valorAtual,
  rotuloAtual,
  ativo,
  opcoes,
  aoMudar,
  naGaveta = false,
  semLimite = false,
}: SeletorProps) {
  const gatilho = (
    <SelectTrigger
      id={id}
      title={naGaveta ? undefined : `${rotulo}: ${rotuloAtual}`}
      // combobox não tira o nome do conteúdo; o nome repete o texto visível do botão.
      aria-label={naGaveta ? undefined : `${rotulo}: ${rotuloAtual}`}
      className={cn(
        'text-corpo rounded-controle h-10 max-lg:h-11',
        naGaveta ? 'w-full' : semLimite ? 'shrink-0' : 'max-w-80 min-w-0',
        ativo && 'border-primary bg-primary-subtle',
      )}
    >
      {naGaveta ? (
        <span>{rotuloAtual}</span>
      ) : (
        <span>
          {ativo || semLimite ? (
            <>
              <span className="text-muted-foreground">{rotulo}:</span>{' '}
              <span className="font-medium">{rotuloAtual}</span>
            </>
          ) : (
            // Sem valor escolhido, só o nome do campo; o valor aparece ao escolher.
            <span className="text-muted-foreground">{rotulo}</span>
          )}
        </span>
      )}
    </SelectTrigger>
  )
  return (
    <div className={cn(naGaveta && 'space-y-1.5')}>
      {naGaveta && (
        <Label htmlFor={id} className="text-meta">
          {rotulo}
        </Label>
      )}
      <Select value={valorAtual} onValueChange={aoMudar}>
        {gatilho}
        <SelectContent>
          {opcoes.map((o) => (
            <SelectItem key={o.valor} value={o.valor}>
              {o.rotulo}
              {o.contagem !== undefined && (
                <span className="text-muted-foreground tabular-nums">
                  {' '}
                  ({o.contagem})
                </span>
              )}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

interface BarraDeFiltrosProps<T> {
  readonly dados: readonly T[]
  readonly filtros: readonly FiltroDaLista<T>[]
  readonly valores: ValoresDosFiltros
  readonly aoMudarFiltro: (id: string, valor: string) => void
  readonly ordenacoes: readonly OrdenacaoDaLista[]
  readonly ordemAtual: string
  readonly aoMudarOrdem: (valor: string) => void
  readonly aoLimpar: () => void
  /** Há filtro, busca ou ordem fora do padrão: "Limpar filtros" aparece. */
  readonly temAlgoAtivo: boolean
  /** "3 de 12 talhões"; só aparece com busca ou filtro ativo. */
  readonly resultado: string | null
  readonly totalResultados: number
}

/**
 * Filtros e ordem da lista, dentro da mesma caixa da busca. Do tablet para cima,
 * um botão por campo ("Fazenda: Boa Vista"). No celular, um botão "Filtros (N)"
 * que abre a gaveta, com "Ver N resultados" no rodapé.
 */
export function BarraDeFiltros<T>({
  dados,
  filtros,
  valores,
  aoMudarFiltro,
  ordenacoes,
  ordemAtual,
  aoMudarOrdem,
  aoLimpar,
  temAlgoAtivo,
  resultado,
  totalResultados,
}: BarraDeFiltrosProps<T>) {
  const [gavetaAberta, setGavetaAberta] = useState(false)
  const ativos = filtros.filter((f) => valores[f.id]).length

  function seletorDe(filtro: FiltroDaLista<T>, naGaveta: boolean) {
    const contagem = contarOpcoes(dados, filtros, valores, filtro)
    const valorAtual = valores[filtro.id] ?? TODOS
    const atual = filtro.opcoes.find((o) => o.valor === valorAtual)
    return (
      <Seletor
        key={filtro.id}
        id={`${naGaveta ? 'gaveta' : 'barra'}-${filtro.id}`}
        rotulo={filtro.rotulo}
        valorAtual={valorAtual}
        rotuloAtual={atual?.rotulo ?? filtro.todas}
        ativo={valorAtual !== TODOS}
        naGaveta={naGaveta}
        opcoes={[
          { valor: TODOS, rotulo: filtro.todas },
          ...filtro.opcoes.map((o) => ({ ...o, contagem: contagem.get(o.valor) ?? 0 })),
        ]}
        aoMudar={(valor) => aoMudarFiltro(filtro.id, valor === TODOS ? '' : valor)}
      />
    )
  }

  const seletorDeOrdem = (naGaveta: boolean) => {
    const atual = ordenacoes.find((o) => o.valor === ordemAtual) ?? ordenacoes[0]!
    return (
      <Seletor
        id={`${naGaveta ? 'gaveta' : 'barra'}-ordem`}
        rotulo="Ordenar por"
        valorAtual={atual.valor}
        rotuloAtual={atual.rotulo}
        ativo={false}
        naGaveta={naGaveta}
        semLimite
        opcoes={ordenacoes}
        aoMudar={aoMudarOrdem}
      />
    )
  }

  return (
    <>
      {/* Celular: um botão só abre a gaveta. */}
      <div className="md:hidden">
        <Button
          variant="secondary"
          className="w-full justify-center"
          onClick={() => setGavetaAberta(true)}
        >
          <ListFilter aria-hidden />
          {ativos > 0 ? `Filtros (${ativos})` : 'Filtros e ordem'}
        </Button>
      </div>

      {/* Tablet e computador: um botão por campo, com o valor escrito dentro. */}
      <div className="flex flex-wrap items-center gap-2 max-md:hidden">
        {filtros.map((filtro) => seletorDe(filtro, false))}
        <div className="ml-auto">{seletorDeOrdem(false)}</div>
      </div>

      {(resultado || temAlgoAtivo) && (
        <div className="text-meta flex flex-wrap items-center gap-x-4 gap-y-1">
          {resultado && (
            <output className="text-muted-foreground tabular-nums">{resultado}</output>
          )}
          {temAlgoAtivo && (
            <Button variant="ghost" size="sm" onClick={aoLimpar}>
              <X aria-hidden />
              Limpar filtros
            </Button>
          )}
        </div>
      )}

      <Sheet open={gavetaAberta} onOpenChange={setGavetaAberta}>
        <SheetContent lado="direita">
          <div className="border-border border-b p-4 pr-16">
            <SheetTitle className="text-destaque font-semibold">
              Filtros e ordem
            </SheetTitle>
            <SheetDescription className="sr-only">
              Escolha os filtros e a ordem da lista.
            </SheetDescription>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {filtros.map((filtro) => seletorDe(filtro, true))}
            {seletorDeOrdem(true)}
          </div>
          <div className="border-border flex flex-col gap-2 border-t p-4">
            <Button onClick={() => setGavetaAberta(false)}>
              Ver {totalResultados} {totalResultados === 1 ? 'resultado' : 'resultados'}
            </Button>
            {temAlgoAtivo && (
              <Button variant="secondary" onClick={aoLimpar}>
                Limpar filtros
              </Button>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
