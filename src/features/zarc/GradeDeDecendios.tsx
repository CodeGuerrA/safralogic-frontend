import { useEffect, useRef } from 'react'
import { Check } from 'lucide-react'
import type { CicloDaJanela } from '@/api/tipos'
import { cn } from '@/lib/utils'
import { MESES, TOTAL_DE_DECENDIOS, nomeDoDecendio } from './decendios'
import { AMOSTRA_DO_RISCO, ESTILO_DO_RISCO } from './estiloDoRisco'
import { LEGENDA_DO_RISCO, riscoDoCiclo, rotuloDoRisco } from './janela'

export interface GrupoDaGrade {
  /** Identifica o grupo entre todas as culturas da janela. */
  readonly chave: string
  /** "Grupo II", ou "Milho 2ª Safra, Grupo II" quando há mais de uma cultura. */
  readonly nome: string
  readonly ciclo: CicloDaJanela
}

interface GradeDeDecendiosProps {
  readonly grupos: readonly GrupoDaGrade[]
  /** Chave do grupo escolhido. */
  readonly escolhido: string | null
  /** Decêndio (1 a 36) da data prevista, se já houver data. */
  readonly decendioDaData: number | null
  /** Atalho: escolhe o grupo e põe a data no primeiro dia do decêndio. */
  readonly aoEscolher: (chave: string, decendio: number) => void
}

const DECENDIOS = Array.from({ length: TOTAL_DE_DECENDIOS }, (_, i) => i + 1)

/** Quantas colunas antes do primeiro risco ficam à vista quando a grade abre. */
const COLUNAS_DE_FOLGA = 3

/**
 * O decêndio em que a rolagem para: o da data escolhida; sem data, o primeiro com risco do grupo
 * escolhido (ou de qualquer grupo) menos algumas colunas de folga.
 */
function decendioDeAbertura(
  grupos: readonly GrupoDaGrade[],
  escolhido: string | null,
  decendioDaData: number | null,
): number {
  if (decendioDaData !== null) return decendioDaData
  const considerados = grupos.filter((g) => g.chave === escolhido)
  const alvo = considerados.length > 0 ? considerados : grupos
  const primeiro = DECENDIOS.find((d) => alvo.some((g) => riscoDoCiclo(g.ciclo, d) !== 0))
  return Math.max(1, (primeiro ?? 1) - COLUNAS_DE_FOLGA)
}

/**
 * Grupo de cultivar por decêndio, como a grade de datas de uma busca de passagens: uma linha por
 * grupo, uma coluna por decêndio, o risco escrito em cada célula (a cor só reforça). Clicar numa
 * célula é um atalho para escolher grupo e data. A coluna do grupo fica fixa e só a grade rola
 * para o lado. As células são botões na ordem do DOM, linha por linha, que é a ordem visual.
 */
export function GradeDeDecendios({
  grupos,
  escolhido,
  decendioDaData,
  aoEscolher,
}: GradeDeDecendiosProps) {
  const rolagemRef = useRef<HTMLDivElement | null>(null)
  const ultimo = useRef({ grupos, escolhido, decendioDaData })
  useEffect(() => {
    ultimo.current = { grupos, escolhido, decendioDaData }
  })
  // A grade abre no que importa, não em janeiro: ao montar e quando o grupo escolhido muda.
  useEffect(() => {
    const {
      grupos: todos,
      escolhido: chave,
      decendioDaData: decendioEscolhido,
    } = ultimo.current
    const alvo = decendioDeAbertura(todos, chave, decendioEscolhido)
    const caixa = rolagemRef.current
    const coluna = caixa?.querySelector<HTMLElement>(`th[data-decendio="${alvo}"]`)
    const fixa = caixa?.querySelector<HTMLElement>('thead th[scope="col"]')
    if (!caixa || !coluna || !fixa) return
    const deslocamento =
      coluna.getBoundingClientRect().left -
      caixa.getBoundingClientRect().left +
      caixa.scrollLeft -
      fixa.getBoundingClientRect().width
    caixa.scrollLeft = Math.max(0, deslocamento)
  }, [escolhido])

  return (
    <div className="space-y-3">
      <div
        ref={rolagemRef}
        className="border-border rounded-controle overflow-x-auto border"
      >
        <table className="text-meta border-separate border-spacing-0">
          <caption className="sr-only">
            Risco de perda do plantio por grupo de cultivar e decêndio. Escolher uma
            célula escolhe o grupo e põe a data no primeiro dia do decêndio.
          </caption>
          <thead>
            <tr>
              <th
                rowSpan={2}
                scope="col"
                className="bg-card border-border sticky left-0 z-10 w-36 min-w-36 border-r border-b px-3 text-left font-medium"
              >
                Grupo
              </th>
              {MESES.map((mes) => (
                <th
                  key={mes}
                  colSpan={3}
                  scope="colgroup"
                  className="text-muted-foreground border-border border-b border-l px-1 py-1.5 text-left font-medium"
                >
                  {mes.slice(0, 3)}
                </th>
              ))}
            </tr>
            <tr>
              {DECENDIOS.map((decendio) => {
                const atual = decendio === decendioDaData
                return (
                  <th
                    key={decendio}
                    scope="col"
                    data-decendio={decendio}
                    aria-label={nomeDoDecendio(decendio)}
                    aria-current={atual || undefined}
                    className={cn(
                      'border-border border-b px-0.5 py-1 text-center font-normal tabular-nums',
                      decendio % 3 === 1 && 'border-l',
                      atual
                        ? 'bg-primary-subtle text-accent-foreground font-semibold'
                        : 'text-muted-foreground',
                    )}
                  >
                    {((decendio - 1) % 3) + 1}º
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {grupos.map((grupo) => {
              const linhaEscolhida = grupo.chave === escolhido
              return (
                <tr key={grupo.chave}>
                  <th
                    scope="row"
                    aria-current={linhaEscolhida || undefined}
                    className={cn(
                      'border-border sticky left-0 z-10 w-36 min-w-36 border-r px-3 py-1 text-left font-medium break-words',
                      linhaEscolhida
                        ? 'bg-primary-subtle text-accent-foreground'
                        : 'bg-card',
                    )}
                  >
                    <span className="flex items-center gap-1.5">
                      {linhaEscolhida && (
                        <Check className="size-4 shrink-0" aria-hidden />
                      )}
                      {grupo.nome}
                    </span>
                  </th>
                  {DECENDIOS.map((decendio) => (
                    <Celula
                      key={decendio}
                      grupo={grupo}
                      decendio={decendio}
                      linhaEscolhida={linhaEscolhida}
                      colunaEscolhida={decendio === decendioDaData}
                      aoEscolher={aoEscolher}
                    />
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <Legenda />
    </div>
  )
}

interface CelulaProps {
  readonly grupo: GrupoDaGrade
  readonly decendio: number
  readonly linhaEscolhida: boolean
  readonly colunaEscolhida: boolean
  readonly aoEscolher: (chave: string, decendio: number) => void
}

function Celula({
  grupo,
  decendio,
  linhaEscolhida,
  colunaEscolhida,
  aoEscolher,
}: CelulaProps) {
  const risco = riscoDoCiclo(grupo.ciclo, decendio)
  const nome = `${grupo.nome}, ${nomeDoDecendio(decendio)}`
  const escolhida = linhaEscolhida && colunaEscolhida
  return (
    <td
      className={cn(
        'border-border p-0.5',
        decendio % 3 === 1 && 'border-l',
        (linhaEscolhida || colunaEscolhida) && 'bg-primary-subtle',
      )}
    >
      {risco === 0 ? (
        <span
          role="img"
          aria-label={`${nome}, ${rotuloDoRisco(0)}`}
          className={cn(
            'rounded-controle grid h-11 min-w-11 place-items-center lg:h-10 lg:min-w-9',
            ESTILO_DO_RISCO[0],
          )}
        >
          –
        </span>
      ) : (
        <button
          type="button"
          aria-label={`${nome}, ${rotuloDoRisco(risco)}`}
          aria-pressed={escolhida}
          onClick={() => aoEscolher(grupo.chave, decendio)}
          className={cn(
            'rounded-controle grid h-11 min-w-11 place-items-center border-2 font-medium tabular-nums transition-colors duration-150 ease-out lg:h-10 lg:min-w-9',
            ESTILO_DO_RISCO[risco],
            escolhida ? 'border-primary' : 'hover:border-input border-transparent',
          )}
        >
          {risco}
        </button>
      )}
    </td>
  )
}

function Legenda() {
  return (
    <ul
      className="text-meta text-muted-foreground flex flex-wrap gap-x-5 gap-y-2"
      aria-label="Legenda"
    >
      {LEGENDA_DO_RISCO.map(({ risco, texto }) => (
        <li key={risco} className="flex items-center gap-2">
          <span
            aria-hidden
            className={cn('size-4 rounded-sm', AMOSTRA_DO_RISCO[risco])}
          />
          {texto}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span aria-hidden className="border-primary size-4 rounded-sm border-2" />
        Grupo e decêndio escolhidos
      </li>
    </ul>
  )
}
