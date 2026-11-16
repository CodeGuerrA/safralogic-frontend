import { ROTULO_TIPO_RELATORIO, type TipoRelatorio } from '@/api/tipos'

export type IdModelo = 'visita' | 'laudo' | 'safra'

export interface ModeloDeMensagem {
  readonly id: IdModelo
  readonly rotulo: string
  readonly texto: (talhao: string) => string
}

/** " (Talhão 12)" depois de "relatório"; vazio quando não há talhão. O nome já traz a palavra "Talhão". */
function referencia(talhao: string): string {
  return talhao ? ` (${talhao})` : ''
}

/*
 * A saudação ("Olá, João.") e a assinatura vêm do próprio e-mail; aqui só o corpo da mensagem. O
 * talhão entra no texto, entre parênteses e já com a palavra "Talhão" do nome; o nome do produtor e o do técnico o servidor coloca na saudação e na assinatura.
 */
export const MODELOS_DE_MENSAGEM: readonly ModeloDeMensagem[] = [
  {
    id: 'visita',
    rotulo: 'Visita técnica',
    texto: (talhao) =>
      `Segue o relatório${referencia(talhao)}, com o que foi observado e feito e os próximos passos combinados.\n\nQualquer dúvida, é só responder este e-mail.`,
  },
  {
    id: 'laudo',
    rotulo: 'Resultado de laudo',
    texto: (talhao) =>
      `Segue o relatório${referencia(talhao)} com o resultado do laudo de solo e o que recomendo a partir dele.\n\nSe quiser, combinamos uma conversa para passar pelos números.`,
  },
  {
    id: 'safra',
    rotulo: 'Fechamento de safra',
    texto: (talhao) =>
      `Segue o relatório de fechamento da safra${referencia(talhao)}, com tudo o que foi feito e o resultado.\n\nFico à disposição para conversarmos sobre a próxima safra.`,
  },
]

const MODELO_PADRAO: Record<TipoRelatorio, IdModelo> = {
  visit: 'visita',
  management: 'visita',
  'full-season': 'safra',
}

export function modeloPadrao(tipo: TipoRelatorio): IdModelo {
  return MODELO_PADRAO[tipo]
}

export function textoDoModelo(id: IdModelo, talhao: string): string {
  return (MODELOS_DE_MENSAGEM.find((m) => m.id === id) ?? MODELOS_DE_MENSAGEM[0]!).texto(talhao)
}

export function assuntoInicial(tipo: TipoRelatorio, talhao: string): string {
  return talhao ? `${ROTULO_TIPO_RELATORIO[tipo]} - ${talhao}` : ROTULO_TIPO_RELATORIO[tipo]
}

/** "240 KB", "1,2 MB": o mesmo texto que o e-mail diz do anexo. */
export function formatarTamanhoDoArquivo(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`
}
