import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { UploadAnaliseSoloDialog } from './UploadAnaliseSoloDialog'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function arquivoPdf(nome = 'laudo.pdf', tamanho = 1024) {
  const arquivo = new File([new Uint8Array(tamanho)], nome, { type: 'application/pdf' })
  return arquivo
}

describe('UploadAnaliseSoloDialog', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('recusa arquivo que não é PDF', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({}))

    renderComProviders(
      <UploadAnaliseSoloDialog
        aberto
        aoMudarAberto={() => {}}
        fieldId={100}
        aoSalvar={vi.fn()}
      />,
    )

    const input = document.getElementById('analise-solo-arquivo') as HTMLInputElement
    const arquivoInvalido = new File(['x'], 'foto.png', { type: 'image/png' })
    // fireEvent, não userEvent.upload: o `accept="application/pdf"` do input já
    // faz o próprio seletor de arquivo do navegador filtrar isso — userEvent
    // simula esse filtro e nunca deixaria o evento disparar. A validação no
    // código é defesa em profundidade (ex.: arrastar-e-soltar não filtra por
    // accept), e é isso que este teste exercita.
    fireEvent.change(input, { target: { files: [arquivoInvalido] } })

    expect(
      await screen.findByText(
        'Esse arquivo não é PDF. Escolha o PDF do laudo que o laboratório enviou.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar laudo' })).toBeDisabled()
  })

  it('recusa PDF maior que 10 MB', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({}))
    const usuario = userEvent.setup()

    renderComProviders(
      <UploadAnaliseSoloDialog
        aberto
        aoMudarAberto={() => {}}
        fieldId={100}
        aoSalvar={vi.fn()}
      />,
    )

    const input = document.getElementById('analise-solo-arquivo') as HTMLInputElement
    await usuario.upload(input, arquivoPdf('grande.pdf', 11 * 1024 * 1024))

    expect(
      await screen.findByText(
        'O arquivo passa de 10 MB. Envie o PDF do laboratório sem imagens extras.',
      ),
    ).toBeInTheDocument()
  })

  it('envia PDF válido como multipart', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json({
        id: 1,
        fieldId: 100,
        fileName: 'laudo.pdf',
        objectKey: 'x',
        createdAt: '2026-08-17',
      }),
    )
    const aoSalvar = vi.fn()
    const usuario = userEvent.setup()

    renderComProviders(
      <UploadAnaliseSoloDialog
        aberto
        aoMudarAberto={() => {}}
        fieldId={100}
        aoSalvar={aoSalvar}
      />,
    )

    const input = document.getElementById('analise-solo-arquivo') as HTMLInputElement
    await usuario.upload(input, arquivoPdf())
    await usuario.click(screen.getByRole('button', { name: 'Enviar laudo' }))

    await waitFor(() => expect(aoSalvar).toHaveBeenCalled())

    const chamada = fetchMock.mock.calls.find(([url]) =>
      String(url).endsWith('/fields/100/soil-analyses'),
    )!
    expect(chamada[1]?.method).toBe('POST')
    expect(chamada[1]?.body).toBeInstanceOf(FormData)
  })

  it('com um laudo escolhido, Esc pergunta antes de descartar', async () => {
    const aoMudarAberto = vi.fn()
    const usuario = userEvent.setup()
    renderComProviders(
      <UploadAnaliseSoloDialog
        aberto
        aoMudarAberto={aoMudarAberto}
        fieldId={100}
        aoSalvar={vi.fn()}
      />,
    )
    const input = document.getElementById('analise-solo-arquivo') as HTMLInputElement
    fireEvent.change(input, {
      target: { files: [new File(['%PDF'], 'laudo.pdf', { type: 'application/pdf' })] },
    })
    expect(await screen.findByText('laudo.pdf')).toBeInTheDocument()

    await usuario.keyboard('{Escape}')

    expect(
      await screen.findByRole('alertdialog', { name: 'Descartar o laudo escolhido?' }),
    ).toBeInTheDocument()
    expect(aoMudarAberto).not.toHaveBeenCalled()
  })

  it('o rodapé diz que falta o laudo e o resumo mostra o arquivo escolhido', async () => {
    renderComProviders(
      <UploadAnaliseSoloDialog
        aberto
        aoMudarAberto={() => {}}
        fieldId={100}
        aoSalvar={vi.fn()}
      />,
    )
    expect(screen.getByRole('region', { name: 'Laudo em PDF' })).toBeInTheDocument()
    expect(screen.getByText('Falta 1 item para enviar o laudo.')).toBeInTheDocument()

    const input = document.getElementById('analise-solo-arquivo') as HTMLInputElement
    fireEvent.change(input, {
      target: { files: [new File(['%PDF'], 'laudo.pdf', { type: 'application/pdf' })] },
    })

    const resumo = screen.getByRole('complementary', { name: 'Resumo do envio' })
    expect(await within(resumo).findByText('laudo.pdf (1 KB)')).toBeInTheDocument()
    expect(screen.getByText('Tudo pronto para enviar o laudo.')).toBeInTheDocument()
  })
})
