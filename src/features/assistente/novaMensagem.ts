import type { AnexoPendente } from './assistente-context'
import type { MensagemChat } from './tipos'

export function gerarId() {
  return `msg-${crypto.randomUUID()}`
}

export function mensagemVazia(
  id: string,
  papel: MensagemChat['papel'],
  texto: string,
  anexo: AnexoPendente | null = null,
): MensagemChat {
  return {
    id,
    papel,
    texto,
    ferramentas: [],
    anexo: anexo ? { nome: anexo.nome } : null,
    interrompida: false,
    erro: null,
    criadaEm: Date.now(),
  }
}
