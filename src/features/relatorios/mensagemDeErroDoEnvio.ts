import { ApiError } from '@/api/client'

/** O texto do erro do envio, em português e com o próximo passo, a partir do status e do código. */
export function mensagemDeErroDoEnvio(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Não foi possível enviar o e-mail. Tente de novo.'
  const codigo = (error.details as { code?: string } | undefined)?.code
  if (codigo === 'PRODUCER_EMAIL_MISSING') {
    return 'O produtor não tem e-mail cadastrado. Cadastre o e-mail na ficha dele e envie de novo.'
  }
  if (codigo === 'REPORT_EMAIL_RATE_LIMIT') {
    return 'Você atingiu o limite de envios por e-mail. Espere um pouco e envie de novo.'
  }
  if (codigo === 'REPORT_EMAIL_IN_PROGRESS') {
    return 'Este envio já está sendo feito. Espere a confirmação antes de tentar de novo.'
  }
  if (codigo === 'REPORT_EMAIL_KEY_REUSED') {
    return 'Este envio já foi feito com outro texto. Confira o assunto e a mensagem e envie de novo.'
  }
  if (codigo === 'REPORT_EMAIL_ATTACHMENT_TOO_LARGE') {
    return 'O PDF é grande demais para ir por e-mail. Baixe o relatório e envie por outro meio.'
  }
  if (error.status === 429) {
    return 'Muitos envios em pouco tempo. Espere um minuto e envie de novo.'
  }
  if (error.status === 404) {
    return 'Este relatório, o talhão ou o produtor não foi encontrado. Atualize a página e tente de novo.'
  }
  if (error.status >= 500) {
    return 'O servidor de e-mail não aceitou o envio agora. Tente de novo em instantes; se continuar, avise o suporte.'
  }
  return error.message
}

export function faltaEmailDoProdutor(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 400 &&
    (error.details as { code?: string } | undefined)?.code === 'PRODUCER_EMAIL_MISSING'
  )
}
