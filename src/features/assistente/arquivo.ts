/** Mesmo limite do legado — 10 MB vira ~13,4 MB em base64, testado contra o limite de request do Spring. */
export const TAMANHO_MAXIMO_ANEXO = 10 * 1024 * 1024
export const TIPOS_ACEITOS_ANEXO = '.pdf,.png,.jpg,.jpeg,.txt,.csv'

export class ArquivoInvalidoError extends Error {}

interface ArquivoConvertido {
  base64: string
  mimeType: string
}

/** Base64 puro, sem o prefixo `data:...;base64,` — é o que o backend espera em `fileBase64`. */
export function converterArquivoParaBase64(arquivo: File): Promise<ArquivoConvertido> {
  if (arquivo.size > TAMANHO_MAXIMO_ANEXO) {
    return Promise.reject(new ArquivoInvalidoError('O limite é 10 MB.'))
  }

  return new Promise((resolve, reject) => {
    const leitor = new FileReader()
    leitor.onload = () => {
      const resultado = leitor.result
      if (typeof resultado !== 'string') {
        reject(new ArquivoInvalidoError('Não foi possível ler o arquivo.'))
        return
      }
      const indiceVirgula = resultado.indexOf(',')
      resolve({ base64: resultado.slice(indiceVirgula + 1), mimeType: arquivo.type })
    }
    leitor.onerror = () => reject(new ArquivoInvalidoError('Não foi possível ler o arquivo.'))
    leitor.readAsDataURL(arquivo)
  })
}
