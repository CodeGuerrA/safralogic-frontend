import type {
  CicloDaJanela,
  CulturaDaJanela,
  FonteDoSolo,
  JanelaPlantio,
  RiscoZarc,
} from '@/api/tipos'
import { formatarData } from '@/lib/formatadores'
import { MESES, TOTAL_DE_DECENDIOS, decendioDaData, mesDoDecendio } from './decendios'

/** Itens da legenda, na ordem do menor para o maior risco. */
export const LEGENDA_DO_RISCO: readonly { risco: RiscoZarc; texto: string }[] = [
  { risco: 20, texto: 'Risco de perda de 20%' },
  { risco: 30, texto: 'Risco de perda de 30%' },
  { risco: 40, texto: 'Risco de perda de 40%' },
  { risco: 0, texto: 'Sem indicação de plantio' },
]

/** Como o risco aparece escrito: sempre em texto, nunca só em cor. */
export function rotuloDoRisco(risco: RiscoZarc): string {
  return risco === 0 ? 'sem indicação de plantio' : `risco de perda de ${risco}%`
}

/** O município como a tela o escreve em todo lugar: "Uberlândia (MG)". */
export function municipioEscrito(janela: JanelaPlantio): string {
  return janela.municipality
    ? `${janela.municipality.name} (${janela.municipality.uf})`
    : 'Sem município'
}

/** De onde veio o grupo de solo da janela, na mesma frase em todo lugar. */
export function origemDoSolo(janela: JanelaPlantio): string {
  if (janela.soilSource === 'LAB_REPORT') return 'Calculado do laudo de solo, camada de 0 a 40 cm.'
  return janela.soilSource === 'SAVED' ? 'Escolhido por você e salvo no talhão.' : 'Escolhido por você.'
}

/** Uma linha da fonte do solo: o dado, o laudo escrito e, se houver, o nome do arquivo. */
export interface FonteEscrita {
  readonly rotulo: string
  readonly texto: string
  readonly arquivo: string | null
}

function laudoEscrito(tipo: string, fonte: FonteDoSolo): string {
  return fonte.reportDate
    ? `${tipo} de ${formatarData(fonte.reportDate)}`
    : `${tipo} sem data no laudo`
}

/**
 * De qual laudo veio cada dado do grupo de solo, uma linha por dado. Se a classe AD e a argila vêm do mesmo
 * laudo, uma linha só. Sem fonte (solo informado ou salvo, ou servidor antigo), nenhuma linha.
 */
export function fontesDoSolo(janela: JanelaPlantio): FonteEscrita[] {
  const classe = janela.availableWaterSource
  const argila = janela.claySource
  if (classe && argila && classe.soilAnalysisId === argila.soilAnalysisId) {
    return [
      { rotulo: 'Laudo', texto: laudoEscrito('Análise', argila), arquivo: argila.fileName },
    ]
  }
  const linhas: FonteEscrita[] = []
  if (classe) {
    linhas.push({
      rotulo: 'Classe AD',
      texto: laudoEscrito('Granulometria', classe),
      arquivo: classe.fileName,
    })
  }
  if (argila) {
    linhas.push({
      rotulo: 'Argila',
      texto: laudoEscrito('Análise', argila),
      arquivo: argila.fileName,
    })
  }
  return linhas
}

/**
 * "Port.398_de_11-11-2026" vira "Portaria 398, de 11/11/2026". Formato que o MAPA usa na
 * tábua; se vier de outro jeito, mostra como veio.
 */
export function portariaEscrita(portaria: string): string {
  const achado = /^Port\.(\d+)_de_(\d{2})-(\d{2})-(\d{4})$/.exec(portaria)
  if (!achado) return portaria
  const [, numero, dia, mes, ano] = achado
  return `Portaria ${Number(numero)}, de ${dia}/${mes}/${ano}`
}

/** "2026/2027" vira "safra 2026/2027"; o arquivo de perenes não tem safra. */
export function safraEscrita(safra: string): string {
  return safra === 'PERENE' ? 'cultura perene' : `safra ${safra}`
}

/** O risco de um ciclo num decêndio (1 a 36). */
export function riscoDoCiclo(ciclo: CicloDaJanela, decendio: number): RiscoZarc {
  return ciclo.decendios[decendio - 1] ?? 0
}

/**
 * Entre todos os ciclos de todas as culturas da janela, o menor risco indicado para a data.
 * 0 quando nenhum ciclo indica plantio ali: a data está fora da janela.
 */
export function melhorRiscoNaData(
  culturas: readonly CulturaDaJanela[],
  iso: string,
): RiscoZarc {
  const decendio = decendioDaData(iso)
  const riscos = culturas
    .flatMap((cultura) => cultura.cycles)
    .map((ciclo) => riscoDoCiclo(ciclo, decendio))
    .filter((risco) => risco !== 0)
  return riscos.length === 0 ? 0 : (Math.min(...riscos) as RiscoZarc)
}

/** A data está fora da janela do ZARC: só com janela disponível e nenhum ciclo indicando plantio ali. */
export function foraDaJanela(janela: JanelaPlantio | undefined, iso: string): boolean {
  if (!janela || janela.status !== 'AVAILABLE' || !iso) return false
  return melhorRiscoNaData(janela.crops, iso) === 0
}

/**
 * Os meses em que algum ciclo indica plantio, em faixas seguidas: "outubro a dezembro".
 * Vazio se nenhum mês tem indicação.
 */
export function mesesIndicados(culturas: readonly CulturaDaJanela[]): string {
  const meses = new Set<number>()
  for (const ciclo of culturas.flatMap((c) => c.cycles)) {
    ciclo.decendios.forEach((risco, indice) => {
      if (risco !== 0) meses.add(mesDoDecendio(indice + 1))
    })
  }
  const ordenados = [...meses].sort((a, b) => a - b)
  const faixas: [number, number][] = []
  for (const mes of ordenados) {
    const ultima = faixas[faixas.length - 1]
    if (ultima && ultima[1] === mes - 1) ultima[1] = mes
    else faixas.push([mes, mes])
  }
  return faixas
    .map(([de, ate]) =>
      de === ate
        ? MESES[de]!.toLowerCase()
        : `${MESES[de]!.toLowerCase()} a ${MESES[ate]!.toLowerCase()}`,
    )
    .join(' e ')
}

const DIAS_DO_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

function abreviacaoDoMes(indiceDoMes: number): string {
  return MESES[indiceDoMes]!.slice(0, 3).toLowerCase()
}

/** "11/out": o primeiro dia do decêndio. */
function inicioEscrito(decendio: number): string {
  const indice = decendio - 1
  const dia = [1, 11, 21][indice % 3]!
  return `${dia}/${abreviacaoDoMes(Math.floor(indice / 3))}`
}

/** "20/nov": o último dia do decêndio; o de fevereiro é "fim de fev", porque o ano bissexto muda o dia. */
function fimEscrito(decendio: number): string {
  const indice = decendio - 1
  const mes = Math.floor(indice / 3)
  if (indice % 3 < 2) return `${[10, 20][indice % 3]}/${abreviacaoDoMes(mes)}`
  return mes === 1 ? 'fim de fev' : `${DIAS_DO_MES[mes]}/${abreviacaoDoMes(mes)}`
}

/**
 * As faixas de risco de um grupo de cultivar, em texto: "20% de 11/out a 20/nov; 30% até 30/nov".
 * Cada faixa é uma sequência de decêndios com o mesmo risco; a que começa logo depois da anterior
 * só diz até quando vai. Vazio de indicação vira "Sem indicação de plantio".
 */
export function faixasDoGrupo(ciclo: CicloDaJanela): string {
  const faixas: string[] = []
  let fimAnterior = 0
  let decendio = 1
  while (decendio <= TOTAL_DE_DECENDIOS) {
    const risco = riscoDoCiclo(ciclo, decendio)
    if (risco === 0) {
      decendio++
      continue
    }
    const inicio = decendio
    while (
      decendio + 1 <= TOTAL_DE_DECENDIOS &&
      riscoDoCiclo(ciclo, decendio + 1) === risco
    ) {
      decendio++
    }
    faixas.push(
      inicio === fimAnterior + 1 && fimAnterior > 0
        ? `${risco}% até ${fimEscrito(decendio)}`
        : `${risco}% de ${inicioEscrito(inicio)} a ${fimEscrito(decendio)}`,
    )
    fimAnterior = decendio
    decendio++
  }
  return faixas.length === 0 ? 'Sem indicação de plantio' : faixas.join('; ')
}
