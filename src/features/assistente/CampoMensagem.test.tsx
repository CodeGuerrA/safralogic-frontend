import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AssistenteAcoesContext, AssistenteEstadoContext } from './assistente-context'
import { CampoMensagem } from './CampoMensagem'
import { ESTADO_INICIAL_CONVERSA } from './conversaReducer'
import { TAMANHO_MAXIMO_ANEXO } from './arquivo'

function renderCampo({ enviando = false } = {}) {
  const enviar = vi.fn()
  const cancelar = vi.fn()
  render(
    <AssistenteEstadoContext.Provider value={{ ...ESTADO_INICIAL_CONVERSA, enviando }}>
      <AssistenteAcoesContext.Provider
        value={{
          enviar,
          gerarDeNovo: vi.fn(),
          retomarTarefa: vi.fn(),
          descartarTarefa: vi.fn(),
          cancelar,
          decidir: vi.fn(),
          abrir: vi.fn(),
          fechar: vi.fn(),
          limpar: vi.fn(),
        }}
      >
        <CampoMensagem />
      </AssistenteAcoesContext.Provider>
    </AssistenteEstadoContext.Provider>,
  )
  return { enviar, cancelar }
}

function inputArquivo() {
  return document.querySelector('input[type="file"]') as HTMLInputElement
}

describe('CampoMensagem — anexo com modo laudo', () => {
  it('anexa um arquivo, mostra o chip e entra em modo laudo (textarea desabilitado)', async () => {
    const user = userEvent.setup()
    renderCampo()

    const arquivo = new File(['conteudo'], 'laudo.pdf', { type: 'application/pdf' })
    await user.upload(inputArquivo(), arquivo)

    expect(await screen.findByText('laudo.pdf')).toBeInTheDocument()
    expect(screen.getByLabelText('Mensagem para o assistente')).toBeDisabled()
    expect(
      screen.getByText(/o texto digitado não é enviado/i),
    ).toBeInTheDocument()
  })

  it('envia o anexo convertido em base64 ao submeter, e ignora o texto digitado antes', async () => {
    const user = userEvent.setup()
    const { enviar } = renderCampo()

    const campo = screen.getByLabelText('Mensagem para o assistente')
    await user.type(campo, 'pergunta que some')

    const arquivo = new File(['ola'], 'imagem.png', { type: 'image/png' })
    await user.upload(inputArquivo(), arquivo)
    await screen.findByText('imagem.png')

    await user.click(screen.getByLabelText('Enviar'))

    expect(enviar).toHaveBeenCalledTimes(1)
    const [textoEnviado, anexoEnviado] = enviar.mock.calls[0]!
    expect(textoEnviado).toBe('pergunta que some')
    expect(anexoEnviado).toMatchObject({ nome: 'imagem.png', mimeType: 'image/png' })
    expect(anexoEnviado.base64).not.toContain('data:')
  })

  it('remover o anexo volta o campo ao estado normal', async () => {
    const user = userEvent.setup()
    renderCampo()

    await user.upload(inputArquivo(), new File(['x'], 'a.txt', { type: 'text/plain' }))
    await screen.findByText('a.txt')

    await user.click(screen.getByLabelText('Remover anexo'))

    expect(screen.queryByText('a.txt')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Mensagem para o assistente')).not.toBeDisabled()
  })

  it('rejeita arquivo acima do limite com uma mensagem de erro, sem travar o campo', async () => {
    const user = userEvent.setup()
    renderCampo()

    const grande = new File([new Uint8Array(TAMANHO_MAXIMO_ANEXO + 1)], 'grande.pdf', {
      type: 'application/pdf',
    })
    await user.upload(inputArquivo(), grande)

    expect(await screen.findByText('O limite é 10 MB.')).toBeInTheDocument()
    expect(screen.getByLabelText('Mensagem para o assistente')).not.toBeDisabled()
  })

  it('botão de anexar some/vira Parar quando já está enviando', () => {
    renderCampo({ enviando: true })
    expect(screen.getByLabelText('Parar')).toBeInTheDocument()
    expect(screen.getByLabelText('Anexar arquivo')).toBeDisabled()
  })
})
