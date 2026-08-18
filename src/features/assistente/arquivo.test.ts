import { describe, expect, it } from 'vitest'
import { ArquivoInvalidoError, TAMANHO_MAXIMO_ANEXO, converterArquivoParaBase64 } from './arquivo'

describe('converterArquivoParaBase64', () => {
  it('converte um arquivo pro base64 puro, sem o prefixo data:', async () => {
    const arquivo = new File(['conteudo de teste'], 'nota.txt', { type: 'text/plain' })

    const { base64, mimeType } = await converterArquivoParaBase64(arquivo)

    expect(mimeType).toBe('text/plain')
    expect(base64).not.toContain('data:')
    expect(base64).not.toContain(',')
    expect(atob(base64)).toBe('conteudo de teste')
  })

  it('rejeita arquivo maior que o limite antes de tentar ler', async () => {
    const arquivoGrande = new File([new Uint8Array(TAMANHO_MAXIMO_ANEXO + 1)], 'grande.pdf', {
      type: 'application/pdf',
    })

    await expect(converterArquivoParaBase64(arquivoGrande)).rejects.toBeInstanceOf(ArquivoInvalidoError)
  })
})
