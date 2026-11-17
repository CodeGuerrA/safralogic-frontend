import type { CamadaAnalise } from '@/api/tipos'

/** As camadas de amostragem dos manuais; 0–20 cm é a da calagem. */
export const CAMADAS = [
  { valor: '0-20', rotulo: '0 a 20 cm', de: 0, ate: 20 },
  { valor: '0-10', rotulo: '0 a 10 cm (plantio direto)', de: 0, ate: 10 },
  { valor: '20-40', rotulo: '20 a 40 cm', de: 20, ate: 40 },
] as const

/** O que está marcado nos dois campos: o id do talhão ('' é sem ligação) e a camada ('' é não informada). */
export interface LigacaoEscolhida {
  readonly talhao: string
  readonly profundidade: string
}

/** O que a confirmação da leitura grava na ligação da amostra. */
export interface LigacaoAGravar {
  readonly fieldId: number | null
  readonly camada: { de: number; ate: number } | null
}

export function profundidadeDoLaudo(camada: CamadaAnalise): boolean {
  return camada.depthFromCm != null && !camada.depthFromLink
}

function profundidadeGravada(camada: CamadaAnalise): string {
  return camada.depthFromLink ? `${camada.depthFromCm}-${camada.depthToCm}` : ''
}

/**
 * Amostra ainda sem talhão já vem com o talhão de onde o laudo foi enviado: na maioria dos laudos a amostra é
 * dele, e o técnico só troca quando ela é de outro talhão. Amostra já ligada mostra a ligação gravada.
 */
export function ligacaoInicial(
  camada: CamadaAnalise,
  talhaoDoEnvio: number,
): LigacaoEscolhida {
  return {
    talhao: String(camada.fieldId ?? talhaoDoEnvio),
    profundidade: profundidadeGravada(camada),
  }
}

/** A ligação a gravar ao confirmar a leitura; nula quando o marcado já é o que está gravado. */
export function ligacaoAGravar(
  camada: CamadaAnalise,
  escolha: LigacaoEscolhida,
): LigacaoAGravar | null {
  const fieldId = escolha.talhao ? Number(escolha.talhao) : null
  const doLaudo = profundidadeDoLaudo(camada)
  const mesmaProfundidade =
    doLaudo || escolha.profundidade === profundidadeGravada(camada)
  if (fieldId === (camada.fieldId ?? null) && mesmaProfundidade) return null
  const escolhida = doLaudo
    ? undefined
    : CAMADAS.find((c) => c.valor === escolha.profundidade)
  return { fieldId, camada: escolhida ? { de: escolhida.de, ate: escolhida.ate } : null }
}
