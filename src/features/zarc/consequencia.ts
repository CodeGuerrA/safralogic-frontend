import type { AvaliacaoZarc, EstadoJanelaPlantio, ManejoZarc } from '@/api/tipos'

/** O que significa cada motivo de indisponibilidade, em uma frase para a tela do plano. */
const MOTIVOS: Readonly<Record<EstadoJanelaPlantio, string>> = {
  AVAILABLE: 'O ZARC não conseguiu avaliar esta data.',
  SOURCE_NOT_LOADED: 'A tabela do ZARC ainda não está carregada no sistema.',
  CROP_NOT_SET: 'Informe a cultura do talhão para conferir a data.',
  CROP_NOT_ZONED: 'O ZARC não tem janela para a cultura deste talhão.',
  MUNICIPALITY_NOT_FOUND: 'Não achamos o município da fazenda no ZARC.',
  SOIL_DATA_MISSING: 'Falta o grupo de solo do talhão para conferir a data.',
  SOIL_NOT_ZONABLE: 'O solo deste talhão não tem indicação no ZARC.',
  NO_WINDOW: 'O ZARC não indica plantio para este solo neste município.',
  CYCLE_NOT_IN_WINDOW: 'O ZARC não tem este grupo de cultivar para este talhão.',
}

/** O que a pessoa pode fazer quando a janela não está disponível, uma frase por motivo. */
const PROXIMO_PASSO: Readonly<Record<EstadoJanelaPlantio, string>> = {
  AVAILABLE: '',
  SOURCE_NOT_LOADED: 'Peça ao administrador do sistema para ativar a importação do ZARC.',
  CROP_NOT_SET: 'Informe a cultura na edição do talhão.',
  CROP_NOT_ZONED:
    'Confira como a cultura está escrita no talhão: o ZARC cobre soja, milho, feijão, trigo, algodão, arroz e café.',
  MUNICIPALITY_NOT_FOUND: 'Cadastre o município da fazenda, com o nome da cidade e a UF.',
  SOIL_DATA_MISSING:
    'Envie o laudo de solo do talhão ou escolha o grupo de solo na janela de plantio.',
  SOIL_NOT_ZONABLE:
    'Se a textura do laudo parece errada, confira o laudo de solo do talhão.',
  NO_WINDOW: 'Escolha outro grupo de solo na janela de plantio do talhão.',
  CYCLE_NOT_IN_WINDOW: 'Escolha um dos grupos que a janela do talhão mostra.',
}

/** Verdadeiro quando o texto é um motivo de indisponibilidade que a tela sabe explicar. */
export function ehMotivoDeIndisponibilidade(
  texto: unknown,
): texto is EstadoJanelaPlantio {
  return (
    typeof texto === 'string' && texto !== 'AVAILABLE' && Object.hasOwn(MOTIVOS, texto)
  )
}

/** O motivo da indisponibilidade e o que fazer, para a tela que não tem janela para mostrar. */
export function indisponibilidadeDaJanela(estado: EstadoJanelaPlantio): {
  readonly motivo: string
  readonly proximoPasso: string
} {
  return { motivo: MOTIVOS[estado], proximoPasso: PROXIMO_PASSO[estado] }
}

/** A frase curta que a tela mostra sob a data de plantio, uma por estado do veredito. */
export function consequenciaDaAvaliacao(avaliacao: AvaliacaoZarc): string {
  switch (avaliacao.status) {
    case 'IN_WINDOW':
      return avaliacao.riskPercent
        ? `Dentro da janela do ZARC: risco de perda de ${avaliacao.riskPercent}%.`
        : 'Dentro da janela do ZARC.'
    case 'OUT_OF_WINDOW':
      return 'Fora da janela do ZARC: o plantio fica sem cobertura do Proagro e sem seguro com subvenção, e o banco pode recusar o crédito de custeio.'
    case 'UNAVAILABLE':
      return MOTIVOS[avaliacao.reason ?? 'AVAILABLE']
    case 'PLAN_MISSING':
      return 'Escolha o grupo da cultivar para conferir a data.'
  }
}

/** O nível de manejo escrito; avisa quando o servidor assumiu o nível 1 por falta de dado. */
export function textoDoNivel(nivel: number | null, assumido: boolean): string {
  const valor = nivel ?? 1
  return assumido
    ? `Nível ${valor} (assumido: o talhão ainda não tem nível informado)`
    : `Nível ${valor}`
}

export function textoDoNivelDeManejo(avaliacao: AvaliacaoZarc): string {
  return textoDoNivel(avaliacao.managementLevel, avaliacao.managementLevelAssumed)
}

/** O manejo escrito: "Sequeiro" ou "Irrigado". */
export function textoDoManejo(manejo: ManejoZarc): string {
  return manejo === 'IRRIGADO' ? 'Irrigado' : 'Sequeiro'
}
