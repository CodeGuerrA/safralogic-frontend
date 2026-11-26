import { useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import {
  METODOS,
  METODOS_DE_CALAGEM,
  ROTULO_DA_CALAGEM,
  ehCalagem,
  type MetodoDeCalagem,
  type MetodoId,
} from './metodos'

interface EscolhaDoMetodoProps {
  readonly ativo: MetodoId
  /** Métodos de calagem que o manual da região indica; vazio fora das regiões. */
  readonly sugeridos: readonly MetodoId[]
  readonly aoEscolher: (metodo: MetodoId) => void
}

/** As quatro opções de cima: duas leituras da amostra e duas recomendações. */
type OpcaoDeCima = 'indices' | 'balanco' | 'calagem' | 'gessagem'

const OPCOES_DE_CIMA: readonly OpcaoDeCima[] = ['indices', 'balanco', 'calagem', 'gessagem']

const GRUPOS: readonly { id: string; titulo: string; opcoes: readonly OpcaoDeCima[] }[] = [
  { id: 'ler', titulo: 'Ler a amostra', opcoes: ['indices', 'balanco'] },
  { id: 'recomendar', titulo: 'Recomendar a correção', opcoes: ['calagem', 'gessagem'] },
]

/**
 * Rótulo e descrição de cada opção de cima. Índices, Balanço e Gesso vêm de `METODOS`
 * (fonte única); só a Calagem tem texto próprio, porque no topo ela reúne os três métodos.
 */
function textoDaOpcao(opcao: OpcaoDeCima): { rotulo: string; descricao: string } {
  if (opcao === 'calagem') return { rotulo: 'Calagem', descricao: 'Quanto calcário aplicar' }
  const { rotulo, descricao } = METODOS.find((metodo) => metodo.id === opcao)!
  return { rotulo, descricao }
}

/** Setas andam em círculo; Home e End vão às pontas. Outra tecla não move. */
function destinoDaTecla(tecla: string, indice: number, total: number) {
  switch (tecla) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (indice + 1) % total
    case 'ArrowLeft':
    case 'ArrowUp':
      return (indice - 1 + total) % total
    case 'Home':
      return 0
    case 'End':
      return total - 1
    default:
      return null
  }
}

/**
 * Feedback no aperto (100 ms, 0,97) e hover só onde há ponteiro fino. Sem sombra
 * e sem opacidade em texto; o alvo tem 44 px no celular e no tablet.
 */
const CLASSE_OPCAO =
  'relative flex min-h-22 cursor-pointer flex-col items-start justify-center rounded-controle border px-3.5 py-2 text-left transition-[transform,background-color,border-color,color] duration-(--duracao-aperto) ease-out active:scale-[0.97] motion-reduce:active:scale-100 motion-reduce:transition-[background-color,border-color,color]'

/**
 * O que calcular, em dois grupos com título: "Ler a amostra" (Índices e Balanço) e
 * "Recomendar a correção" (Calagem e Gesso). A calagem abre um controle segmentado
 * com os três métodos; o da região vem marcado, em texto. Escolha única: grupo de
 * rádios, com setas, Home e End. O indicador do segmento desliza só no clique.
 */
export function EscolhaDoMetodo({ ativo, sugeridos, aoEscolher }: EscolhaDoMetodoProps) {
  const opcaoAtiva: OpcaoDeCima = ehCalagem(ativo) ? 'calagem' : (ativo as OpcaoDeCima)
  const padraoDaCalagem: MetodoDeCalagem =
    (sugeridos.find(ehCalagem) as MetodoDeCalagem | undefined) ?? 'calagem'
  /** O método de calagem que valia da última vez, para voltar a ele ao reabrir a Calagem. */
  const [ultimaCalagem, setUltimaCalagem] = useState<MetodoDeCalagem>(padraoDaCalagem)
  if (ehCalagem(ativo) && ativo !== ultimaCalagem) setUltimaCalagem(ativo)
  /** O indicador só desliza depois de um clique; pela seta do teclado, troca na hora. */
  const [deslizar, setDeslizar] = useState(false)
  const opcoes = useRef<(HTMLButtonElement | null)[]>([])
  const segmentos = useRef<(HTMLButtonElement | null)[]>([])

  function escolherDeCima(opcao: OpcaoDeCima) {
    aoEscolher(opcao === 'calagem' ? ultimaCalagem : opcao)
  }

  function aoTeclarEmCima(evento: React.KeyboardEvent, indice: number) {
    const destino = destinoDaTecla(evento.key, indice, OPCOES_DE_CIMA.length)
    if (destino === null) return
    evento.preventDefault()
    escolherDeCima(OPCOES_DE_CIMA[destino]!)
    opcoes.current[destino]?.focus()
  }

  function aoTeclarNoSegmento(evento: React.KeyboardEvent, indice: number) {
    const destino = destinoDaTecla(evento.key, indice, METODOS_DE_CALAGEM.length)
    if (destino === null) return
    evento.preventDefault()
    setDeslizar(false)
    aoEscolher(METODOS_DE_CALAGEM[destino]!)
    segmentos.current[destino]?.focus()
  }

  const indiceDoSegmento = ehCalagem(ativo) ? METODOS_DE_CALAGEM.indexOf(ativo) : 0

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label="O que calcular" className="grid items-stretch gap-4 sm:grid-cols-2">
        {GRUPOS.map((grupo) => (
          <div key={grupo.id} className="flex flex-col">
            <p id={`grupo-metodo-${grupo.id}`} className="text-meta text-muted-foreground mb-2 font-medium">
              {grupo.titulo}
            </p>
            <div className="grid flex-1 auto-rows-fr grid-cols-2 gap-2">
              {grupo.opcoes.map((opcao) => {
                const indice = OPCOES_DE_CIMA.indexOf(opcao)
                const selecionado = opcao === opcaoAtiva
                const texto = textoDaOpcao(opcao)
                return (
                  <button
                    key={opcao}
                    ref={(elemento) => {
                      opcoes.current[indice] = elemento
                    }}
                    type="button"
                    role="radio"
                    id={`metodo-${opcao}`}
                    aria-checked={selecionado}
                    aria-describedby={`grupo-metodo-${grupo.id}`}
                    tabIndex={selecionado ? 0 : -1}
                    onClick={() => escolherDeCima(opcao)}
                    onKeyDown={(evento) => aoTeclarEmCima(evento, indice)}
                    className={cn(
                      CLASSE_OPCAO,
                      selecionado
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input bg-card text-foreground hover-fino:hover:border-primary hover-fino:hover:bg-muted',
                    )}
                  >
                    <span className="text-sm font-semibold">{texto.rotulo}</span>
                    <span
                      className={cn(
                        'text-xs',
                        selecionado ? 'text-primary-foreground' : 'text-muted-foreground',
                      )}
                    >
                      {texto.descricao}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {opcaoAtiva === 'calagem' && (
        <div>
          <p id="grupo-calagem" className="text-meta text-muted-foreground mb-2 font-medium">
            Método da calagem
          </p>
          <div
            role="radiogroup"
            aria-labelledby="grupo-calagem"
            className="bg-muted border-border rounded-controle relative grid border p-1"
            style={{ gridTemplateColumns: `repeat(${METODOS_DE_CALAGEM.length}, minmax(0, 1fr))` }}
          >
            <span
              aria-hidden
              data-indicador
              className={cn(
                'bg-card border-border rounded-dica pointer-events-none absolute inset-y-1 left-1 border',
                deslizar &&
                  'transition-transform duration-(--duracao-abre) ease-forte motion-reduce:transition-none',
              )}
              style={{
                width: `calc((100% - 0.5rem) / ${METODOS_DE_CALAGEM.length})`,
                transform: `translateX(${indiceDoSegmento * 100}%)`,
              }}
            />
            {METODOS_DE_CALAGEM.map((metodo, indice) => {
              const selecionado = metodo === ativo
              const daRegiao = sugeridos.includes(metodo)
              return (
                <button
                  key={metodo}
                  ref={(elemento) => {
                    segmentos.current[indice] = elemento
                  }}
                  type="button"
                  role="radio"
                  id={`metodo-${metodo}`}
                  aria-checked={selecionado}
                  tabIndex={selecionado ? 0 : -1}
                  onClick={() => {
                    setDeslizar(true)
                    aoEscolher(metodo)
                  }}
                  onKeyDown={(evento) => aoTeclarNoSegmento(evento, indice)}
                  className="rounded-dica text-foreground relative flex min-h-11 cursor-pointer flex-col items-center justify-center px-1.5 py-1.5 text-center transition-transform duration-(--duracao-aperto) ease-out active:scale-[0.97] motion-reduce:active:scale-100"
                >
                  <span className="text-sm font-semibold">{ROTULO_DA_CALAGEM[metodo]}</span>
                  {daRegiao && (
                    <span className="text-primary text-xs font-medium">método da sua região</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
