import type {
  AtributoComFaixa,
  CamadaAnalise,
  CampoRevisavel,
  IndiceConferido,
  UnidadeDoLaudo,
  UnidadeSuspeita,
  ValorForaDaFaixa,
} from '@/api/tipos'
import { formatarDecimal } from '@/lib/formatadores'

/**
 * O que o agrônomo relê no laudo quando um índice não bate. SB sai de Ca, Mg e
 * K; T soma o H+Al; V% depende dos dois; o m% é o único que usa o Al — com SB
 * conferida, m% divergente aponta para o alumínio lido errado.
 */
export const INDICE: Record<
  IndiceConferido,
  { rotulo: string; sigla: string; unidade: string; releia: string }
> = {
  SUM_OF_BASES: {
    rotulo: 'soma de bases (SB)',
    sigla: 'SB',
    unidade: ' cmolc/dm³',
    releia: 'Releia Ca, Mg e K.',
  },
  TOTAL_CEC: {
    rotulo: 'CTC a pH 7 (T)',
    sigla: 'T',
    unidade: ' cmolc/dm³',
    releia: 'Releia o H+Al e as bases.',
  },
  BASE_SATURATION: {
    rotulo: 'saturação por bases (V%)',
    sigla: 'V%',
    unidade: '%',
    releia: 'Releia as bases e o H+Al.',
  },
  ALUMINUM_SATURATION: {
    rotulo: 'saturação por alumínio (m%)',
    sigla: 'm%',
    unidade: '%',
    releia: 'Releia o alumínio trocável.',
  },
}

/**
 * Como cada atributo com faixa plausível aparece no aviso. A unidade é a
 * canônica, a mesma em que o backend grava o valor e a faixa.
 */
const ATRIBUTO: Record<
  AtributoComFaixa,
  { rotulo: string; lido: 'lido' | 'lida'; unidade: string }
> = {
  PH_WATER: { rotulo: 'pH em água', lido: 'lido', unidade: '' },
  SMP_INDEX: { rotulo: 'índice SMP', lido: 'lido', unidade: '' },
  CALCIUM: { rotulo: 'cálcio (Ca)', lido: 'lido', unidade: ' cmolc/dm³' },
  MAGNESIUM: { rotulo: 'magnésio (Mg)', lido: 'lido', unidade: ' cmolc/dm³' },
  POTASSIUM: { rotulo: 'potássio (K)', lido: 'lido', unidade: ' cmolc/dm³' },
  SODIUM: { rotulo: 'sódio (Na)', lido: 'lido', unidade: ' cmolc/dm³' },
  ALUMINUM: { rotulo: 'alumínio (Al)', lido: 'lido', unidade: ' cmolc/dm³' },
  POTENTIAL_ACIDITY: {
    rotulo: 'acidez potencial (H+Al)',
    lido: 'lida',
    unidade: ' cmolc/dm³',
  },
  CLAY: { rotulo: 'argila', lido: 'lida', unidade: '%' },
  TEXTURE_SUM: { rotulo: 'soma de areia, silte e argila', lido: 'lida', unidade: '%' },
  ORGANIC_MATTER: { rotulo: 'matéria orgânica', lido: 'lida', unidade: ' g/dm³' },
  BASE_SATURATION: {
    rotulo: 'saturação por bases (V%) impressa',
    lido: 'lida',
    unidade: '%',
  },
  ALUMINUM_SATURATION: {
    rotulo: 'saturação por alumínio (m%) impressa',
    lido: 'lida',
    unidade: '%',
  },
}

const UNIDADE_SUSPEITA: Record<UnidadeSuspeita, string> = {
  MMOLC_DM3: 'mmolc/dm³',
  MG_DM3: 'mg/dm³',
  G_KG: 'g/kg',
}

const ou = new Intl.ListFormat('pt-BR', { type: 'disjunction' })

/**
 * "potássio (K) lido como 117 cmolc/dm³, acima do máximo plausível de 3
 * cmolc/dm³. O laudo pode estar em mg/dm³." Sem unidade que explique o número
 * (vírgula perdida, coluna vizinha), o conselho é reler o valor.
 */
export function descreverForaDaFaixa(valor: ValorForaDaFaixa): string {
  const { rotulo, lido, unidade } = ATRIBUTO[valor.attribute]
  const acima = valor.value > valor.maximum
  const limite = acima
    ? `acima do máximo plausível de ${formatarDecimal(valor.maximum)}${unidade}`
    : `abaixo do mínimo plausível de ${formatarDecimal(valor.minimum)}${unidade}`
  const conselho =
    valor.suspectedUnits.length > 0
      ? `O laudo pode estar em ${ou.format(valor.suspectedUnits.map((u) => UNIDADE_SUSPEITA[u]))}.`
      : 'Releia o valor no laudo.'
  return `${rotulo} ${lido} como ${formatarDecimal(valor.value)}${unidade}, ${limite}. ${conselho}`
}

/**
 * Onde, no PDF, está a linha (EXT-05): "Página 1, linha \"0-20 cm\"". Nulo nas camadas lidas
 * antes de a leitura guardar a origem.
 */
export function origemDaLinha(camada: CamadaAnalise): string | null {
  if (camada.pageNumber == null && !camada.sourceRowLabel) return null
  const pagina = camada.pageNumber != null ? `Página ${camada.pageNumber}` : null
  const linha = camada.sourceRowLabel ? `linha "${camada.sourceRowLabel}"` : null
  const texto = [pagina, linha].filter(Boolean).join(', ')
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/**
 * O laudo pode organizar os resultados por profundidade (padrão do Cerrado) ou
 * por amostra numerada (padrão do Sul). Só a ordem da linha existe sempre.
 */
export function rotuloLinha(camada: CamadaAnalise): string {
  const profundidade =
    camada.depthFromCm != null && camada.depthToCm != null
      ? `${camada.depthFromCm}–${camada.depthToCm} cm`
      : null
  // Amostra ligada com a camada informada: o número da amostra continua sendo o nome dela.
  if (camada.depthFromLink && camada.sampleLabel)
    return `${camada.sampleLabel}, ${profundidade}`
  return profundidade ?? camada.sampleLabel ?? `Linha ${camada.rowIndex + 1}`
}

/** Título da linha na revisão: "Camada 0–20 cm" ou "Amostra 122913/19". */
export function tituloDaLinha(camada: CamadaAnalise): string {
  if (camada.depthFromLink && camada.sampleLabel) return `Amostra ${rotuloLinha(camada)}`
  if (camada.depthFromCm != null && camada.depthToCm != null) {
    return `Camada ${rotuloLinha(camada)}`
  }
  return camada.sampleLabel ? `Amostra ${camada.sampleLabel}` : rotuloLinha(camada)
}

/** Rótulo do campo muda com o que o laudo traz, para não pedir "profundidade" de uma amostra. */
export function rotuloDoSeletor(camadas: readonly CamadaAnalise[]): string {
  return camadas.some((c) => c.depthFromCm != null && !c.depthFromLink)
    ? 'Profundidade'
    : 'Amostra'
}

/**
 * Laudo com várias amostras sem profundidade (o do Sul): cada amostra pode ser de um
 * talhão e precisa ser ligada ao dela (EXT-09).
 */
export function ehLaudoDeVariasAmostras(camadas: readonly CamadaAnalise[]): boolean {
  return (
    camadas.length > 1 && camadas.some((c) => c.depthFromCm == null || c.depthFromLink)
  )
}

export const ROTULO_UNIDADE: Record<UnidadeDoLaudo, string> = {
  CMOLC_DM3: 'cmolc/dm³',
  MMOLC_DM3: 'mmolc/dm³',
  MG_DM3: 'mg/dm³',
  PERCENT: '%',
  G_KG: 'g/kg',
}

type ChaveDoTeor = Extract<
  keyof CamadaAnalise,
  | 'calcium'
  | 'magnesium'
  | 'potassium'
  | 'sodium'
  | 'aluminum'
  | 'potentialAcidity'
  | 'clayPercent'
  | 'phWater'
  | 'smpIndex'
  | 'organicMatter'
  | 'phosphorus'
>

export interface DescricaoCampo {
  readonly rotulo: string
  readonly sigla: string
  readonly chave: ChaveDoTeor
  /** Unidade em que o backend grava; null para pH e SMP. */
  readonly canonica: UnidadeDoLaudo | null
  /** Rótulo da unidade canônica quando ela não é uma UnidadeDoLaudo (MO, P). */
  readonly rotuloCanonica: string
  /**
   * Unidades em que o laudo pode trazer o teor e o backend converte. Espelha o
   * LayerReadingConverter só para oferecer as opções; quem valida é o backend.
   */
  readonly unidades: readonly UnidadeDoLaudo[]
  readonly faixa?: AtributoComFaixa
  readonly grupo: 'troca' | 'outros'
}

const CARGA_OU_MASSA: readonly UnidadeDoLaudo[] = ['CMOLC_DM3', 'MMOLC_DM3', 'MG_DM3']

/** Os campos na ordem em que o laudo os imprime: complexo de troca, depois o resto. */
export const CAMPO: Record<CampoRevisavel, DescricaoCampo> = {
  CALCIUM: {
    rotulo: 'Cálcio',
    sigla: 'Ca',
    chave: 'calcium',
    canonica: 'CMOLC_DM3',
    rotuloCanonica: 'cmolc/dm³',
    unidades: CARGA_OU_MASSA,
    faixa: 'CALCIUM',
    grupo: 'troca',
  },
  MAGNESIUM: {
    rotulo: 'Magnésio',
    sigla: 'Mg',
    chave: 'magnesium',
    canonica: 'CMOLC_DM3',
    rotuloCanonica: 'cmolc/dm³',
    unidades: CARGA_OU_MASSA,
    faixa: 'MAGNESIUM',
    grupo: 'troca',
  },
  POTASSIUM: {
    rotulo: 'Potássio',
    sigla: 'K',
    chave: 'potassium',
    canonica: 'CMOLC_DM3',
    rotuloCanonica: 'cmolc/dm³',
    unidades: CARGA_OU_MASSA,
    faixa: 'POTASSIUM',
    grupo: 'troca',
  },
  SODIUM: {
    rotulo: 'Sódio',
    sigla: 'Na',
    chave: 'sodium',
    canonica: 'CMOLC_DM3',
    rotuloCanonica: 'cmolc/dm³',
    unidades: CARGA_OU_MASSA,
    faixa: 'SODIUM',
    grupo: 'troca',
  },
  ALUMINUM: {
    rotulo: 'Alumínio',
    sigla: 'Al',
    chave: 'aluminum',
    canonica: 'CMOLC_DM3',
    rotuloCanonica: 'cmolc/dm³',
    unidades: CARGA_OU_MASSA,
    faixa: 'ALUMINUM',
    grupo: 'troca',
  },
  POTENTIAL_ACIDITY: {
    rotulo: 'Acidez potencial',
    sigla: 'H+Al',
    chave: 'potentialAcidity',
    canonica: 'CMOLC_DM3',
    rotuloCanonica: 'cmolc/dm³',
    // Titulação: não há peso equivalente para mg/dm³.
    unidades: ['CMOLC_DM3', 'MMOLC_DM3'],
    faixa: 'POTENTIAL_ACIDITY',
    grupo: 'troca',
  },
  PH_WATER: {
    rotulo: 'pH em água',
    sigla: 'pH',
    chave: 'phWater',
    canonica: null,
    rotuloCanonica: '',
    unidades: [],
    faixa: 'PH_WATER',
    grupo: 'outros',
  },
  SMP_INDEX: {
    rotulo: 'Índice SMP',
    sigla: 'SMP',
    chave: 'smpIndex',
    canonica: null,
    rotuloCanonica: '',
    unidades: [],
    faixa: 'SMP_INDEX',
    grupo: 'outros',
  },
  CLAY_PERCENT: {
    rotulo: 'Argila',
    sigla: 'Argila',
    chave: 'clayPercent',
    canonica: 'PERCENT',
    rotuloCanonica: '%',
    unidades: ['PERCENT', 'G_KG'],
    faixa: 'CLAY',
    grupo: 'outros',
  },
  ORGANIC_MATTER: {
    rotulo: 'Matéria orgânica',
    sigla: 'MO',
    chave: 'organicMatter',
    canonica: null,
    // A unidade é a que o laudo imprime (EXT-07), posta por camada em camposDaCamada.
    rotuloCanonica: '',
    unidades: [],
    faixa: 'ORGANIC_MATTER',
    grupo: 'outros',
  },
  PHOSPHORUS: {
    rotulo: 'Fósforo',
    sigla: 'P',
    chave: 'phosphorus',
    canonica: null,
    // mg/dm³ só nas camadas lidas com o extrator (EXT-07), posto em camposDaCamada.
    rotuloCanonica: '',
    unidades: [],
    grupo: 'outros',
  },
}

export const CAMPOS_EM_ORDEM = Object.keys(CAMPO) as CampoRevisavel[]
