import type { ImagemVigor, PeriodoVigor } from '@/api/tipos'

export type IndiceVigor = 'ndvi' | 'evi'

/** Mais perto que isso (em dias) é "a mesma época" na safra anterior; satélite passa a cada ~5 dias. */
const TOLERANCIA_DIAS = 8
/** Variação menor que isso é ruído de uma imagem para outra, não tendência. */
const LIMITE_ESTAVEL = 0.05

const numero = (valor: number) =>
  valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * Uma observação por data, preferindo a sem nuvem: duas passagens no mesmo dia (cenas vizinhas)
 * desenhariam dois pontos na mesma coluna e contariam a mesma data duas vezes.
 */
export function umaPorData(periodo: PeriodoVigor): PeriodoVigor {
  const porData = new Map<string, ImagemVigor>()
  for (const o of periodo.observations) {
    const existente = porData.get(o.date)
    if (!existente || (existente.quality !== 'CLEAR' && o.quality === 'CLEAR')) porData.set(o.date, o)
  }
  const observations = [...porData.values()].sort((a, b) => a.date.localeCompare(b.date))
  return { ...periodo, observations }
}

/** Só a imagem sem nuvem mede a lavoura; a com nuvem mede a nuvem. */
export function imagensSemNuvem(periodo: PeriodoVigor): ImagemVigor[] {
  return periodo.observations.filter((o) => o.quality === 'CLEAR')
}

/** Dias entre duas datas ISO (YYYY-MM-DD), em UTC para o horário de verão não contar. */
export function diasDesdeOInicio(inicio: string, data: string): number {
  return Math.round((Date.parse(data) - Date.parse(inicio)) / 86_400_000)
}

const POUCAS_IMAGENS = 'Poucas imagens sem nuvem para dizer se o vigor subiu ou caiu'

const media = (valores: number[]) => valores.reduce((a, b) => a + b, 0) / valores.length

export interface FraseDoVigor {
  /** O que o gráfico responde: o vigor subiu, caiu ou está estável. */
  readonly titulo: string
  /** Contra a safra anterior na mesma época; nulo sem imagem comparável. */
  readonly comparacao: string | null
}

/**
 * A pergunta que o gráfico responde ("a lavoura caiu?"): compara a média das últimas
 * imagens sem nuvem com a das imagens anteriores (2 contra 2 quando há 4, senão 1
 * contra 1) e, à parte, o último valor com a safra anterior na mesma época.
 */
export function frase(
  atual: PeriodoVigor,
  anterior: PeriodoVigor | null,
  indice: IndiceVigor,
): FraseDoVigor {
  const claras = imagensSemNuvem(atual)
  const ultima = claras[claras.length - 1]
  if (claras.length < 2 || !ultima) {
    return { titulo: POUCAS_IMAGENS, comparacao: null }
  }

  const n = claras.length >= 4 ? 2 : 1
  const recentes = claras.slice(-n).map((o) => o[indice])
  const anteriores = claras.slice(-2 * n, -n).map((o) => o[indice])
  const depois = media(recentes)
  const antes = media(anteriores)
  const variacao = antes === 0 ? 0 : (depois - antes) / antes
  const onde = n === 2 ? 'nas últimas 2 imagens' : 'na última imagem'

  let titulo: string
  if (Math.abs(variacao) < LIMITE_ESTAVEL) {
    titulo = `Vigor estável ${onde}, em ${numero(depois)}`
  } else {
    const palavra = variacao < 0 ? 'Queda' : 'Alta'
    titulo = `${palavra} de ${Math.round(Math.abs(variacao) * 100)}% ${onde}, de ${numero(antes)} para ${numero(depois)}`
  }

  return { titulo, comparacao: comparar(ultima, atual, anterior, indice) }
}

function comparar(
  ultima: ImagemVigor,
  atual: PeriodoVigor,
  anterior: PeriodoVigor | null,
  indice: IndiceVigor,
): string | null {
  if (!anterior) return null
  const dia = diasDesdeOInicio(atual.start, ultima.date)
  const candidatas = imagensSemNuvem(anterior)
    .map((o) => ({ o, distancia: Math.abs(diasDesdeOInicio(anterior.start, o.date) - dia) }))
    .filter((c) => c.distancia <= TOLERANCIA_DIAS)
    .sort((a, b) => a.distancia - b.distancia)
  const maisPerto = candidatas[0]
  if (!maisPerto) return null

  const valorAnterior = maisPerto.o[indice]
  const valorAtual = ultima[indice]
  const base = `No período anterior, nesta mesma época, estava em ${numero(valorAnterior)}`
  if (valorAnterior === 0) return base
  const diferenca = Math.round(((valorAtual - valorAnterior) / valorAnterior) * 100)
  if (diferenca === 0) return `${base} (igual)`
  return `${base} (${Math.abs(diferenca)}% ${diferenca < 0 ? 'abaixo' : 'acima'})`
}
