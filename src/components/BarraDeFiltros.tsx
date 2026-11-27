import { useId, useState, type ReactNode } from 'react'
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
  readonly ordenacoes: readonly OrdenacaoDaLista<T>[]
  readonly ordemAtual: string
  readonly aoMudarOrdem: (valor: string) => void
  readonly aoLimpar: () => void
  /** Há filtro, busca ou ordem fora do padrão: "Limpar filtros" aparece. */
  readonly temAlgoAtivo: boolean
  /** Termo da busca: entra nas fichas dos filtros ativos, com o mesmo X para tirar. */
  readonly busca?: string
  readonly aoLimparBusca?: () => void
  /** "Mostrando 3 de 12 talhões"; só aparece com busca ou filtro ativo. */
  readonly resultado: string | null
  readonly totalResultados: number
  /** Lista que o servidor filtra: sem contagem por opção (a tabela só vê uma página). */
  readonly semContagem?: boolean
  /** A busca da lista: abre a mesma faixa dos filtros (busca, filtros e ordem alinhados e com a mesma altura). */
  readonly inicio?: ReactNode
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
  busca = '',
  aoLimparBusca,
  resultado,
  totalResultados,
  semContagem = false,
  inicio,
}: BarraDeFiltrosProps<T>) {
  const [gavetaAberta, setGavetaAberta] = useState(false)
  // Duas listas na mesma página (abas do talhão): os ids do DOM não podem repetir.
  const prefixo = useId()
  const ativos = filtros.filter((f) => valores[f.id]).length
  const fichas = [
    ...filtros
      .filter((f) => valores[f.id])
      .map((f) => ({
        id: f.id,
        texto: `${f.rotulo}: ${f.opcoes.find((o) => o.valor === valores[f.id])?.rotulo ?? valores[f.id]}`,
        remover: () => aoMudarFiltro(f.id, ''),
      })),
    ...(busca && aoLimparBusca
      ? [{ id: '__busca__', texto: `Busca: ${busca}`, remover: aoLimparBusca }]
      : []),
  ]

  function seletorDe(filtro: FiltroDaLista<T>, naGaveta: boolean) {
    const contagem = semContagem
      ? undefined
      : contarOpcoes(dados, filtros, valores, filtro)
    const valorAtual = valores[filtro.id] ?? TODOS
    const atual = filtro.opcoes.find((o) => o.valor === valorAtual)
    return (
      <Seletor
        key={filtro.id}
        id={`${prefixo}-${naGaveta ? 'gaveta' : 'barra'}-${filtro.id}`}
        rotulo={filtro.rotulo}
        valorAtual={valorAtual}
        rotuloAtual={atual?.rotulo ?? filtro.todas}
        ativo={valorAtual !== TODOS}
        naGaveta={naGaveta}
        opcoes={[
          { valor: TODOS, rotulo: filtro.todas },
          ...filtro.opcoes.map((o) => ({
            ...o,
            contagem: contagem ? (contagem.get(o.valor) ?? 0) : undefined,
          })),
        ]}
        aoMudar={(valor) => aoMudarFiltro(filtro.id, valor === TODOS ? '' : valor)}
      />
    )
  }

  const seletorDeOrdem = (naGaveta: boolean) => {
    if (ordenacoes.length === 0) return null
    const atual = ordenacoes.find((o) => o.valor === ordemAtual) ?? ordenacoes[0]!
    return (
      <Seletor
        id={`${prefixo}-${naGaveta ? 'gaveta' : 'barra'}-ordem`}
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
      {/*
        Régua da faixa (Carlos, 26/11/2026: "milimetricamente organizados e alinhados"): todo controle
        tem 40 px (44 abaixo de 1024), o vão é 8 px dentro de um grupo e 16 px entre grupos (proximidade):
        controles, depois fichas, e a contagem colada nas fichas. Nada passa do recuo da caixa.
      */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {/* Com a busca na faixa, a ordem fica à direita dela: duas peças que sempre cabem na mesma linha. */}
          {inicio && (
            <div className="flex w-full items-center gap-2 max-md:contents">
              {inicio}
              {ordenacoes.length > 0 && (
                <div className="ml-auto max-md:hidden">{seletorDeOrdem(false)}</div>
              )}
            </div>
          )}
          {/* Celular: busca e um botão só, cada um na largura inteira; ele abre a gaveta. */}
          <Button
            variant="secondary"
            className="w-full justify-center md:hidden"
            onClick={() => setGavetaAberta(true)}
          >
            <ListFilter aria-hidden />
            {ativos > 0 ? `Filtros (${ativos})` : 'Filtros e ordem'}
          </Button>
          {/* Tablet e computador: um botão por campo, com o valor escrito dentro; a ordem fica à direita. */}
          <div className="contents max-md:hidden">
            {filtros.map((filtro) => seletorDe(filtro, false))}
            {/* Sem a busca na faixa, a ordem segue os filtros no mesmo fluxo (nada empurrado sozinho para a direita). */}
            {!inicio && ordenacoes.length > 0 && seletorDeOrdem(false)}
          </div>
        </div>

        {/* Fichas dos filtros ativos: colunas iguais, cada uma tira o seu filtro; "Limpar filtros" só com 2 ou mais. */}
        <div
          className={cn(
            'flex-col gap-2',
            // Sem fichas nem total, o grupo some do fluxo (sem vão de 16 px à toa), mas a região viva fica no DOM.
            fichas.length > 0 || resultado ? 'flex' : 'contents',
          )}
        >
          {fichas.length > 0 && (
            <ul
              className="grid grid-cols-[repeat(auto-fill,minmax(min(17rem,100%),1fr))] gap-2"
              aria-label="Filtros ativos"
            >
              {fichas.map((ficha) => (
                <li key={ficha.id} className="min-w-0">
                  <button
                    type="button"
                    onClick={ficha.remover}
                    title={ficha.texto}
                    aria-label={`Remover filtro ${ficha.texto}`}
                    className="rounded-controle border-border bg-primary-subtle text-meta hover:bg-muted inline-flex h-10 w-full items-center justify-between gap-2 border pr-2.5 pl-3 transition-colors max-lg:h-11"
                  >
                    <span className="truncate">{ficha.texto}</span>
                    <X className="text-muted-foreground size-3.5 shrink-0" aria-hidden />
                  </button>
                </li>
              ))}
              {fichas.length >= 2 && (
                <li className="min-w-0 max-md:col-span-full">
                  <Button
                    variant="secondary"
                    className="h-10 w-full max-lg:h-11"
                    onClick={aoLimpar}
                  >
                    Limpar filtros
                  </Button>
                </li>
              )}
            </ul>
          )}

          {/* Região viva: o leitor de tela anuncia o novo total quando o filtro muda. */}
          <div
            className="text-meta text-muted-foreground tabular-nums empty:sr-only"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {resultado}
          </div>
        </div>
      </div>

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
