import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { PainelAnaliseSolo } from './PainelAnaliseSolo'

const aviso = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: aviso }))

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function laudo(id: number, extractionStatus: string) {
  return {
    id,
    fieldId: 100,
    fileName: `laudo-${id}.pdf`,
    objectKey: `talhoes/100/laudo-${id}.pdf`,
    createdAt: '2026-08-10T14:00:00',
    extractionStatus,
  }
}

/** Lista que muda para "lendo" depois que o servidor aceita a nova leitura. */
function mockApi(opcoes: {
  laudos: ReturnType<typeof laudo>[]
  extrair?: () => Response
}) {
  const laudos = [...opcoes.laudos]
  const extracoes: string[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (url.includes('/extract') && init?.method === 'POST') {
      extracoes.push(url)
      const resposta = opcoes.extrair?.() ?? new Response(null, { status: 202 })
      if (resposta.status === 202) {
        const id = Number(/soil-analyses\/(\d+)\/extract/.exec(url)![1])
        const indice = laudos.findIndex((l) => l.id === id)
        laudos[indice] = { ...laudos[indice]!, extractionStatus: 'PENDING' }
      }
      return resposta
    }
    if (url.includes('/soil-analyses')) return json(laudos)
    return json([])
  })
  return extracoes
}

const erro409 = (code?: string) => () =>
  json(
    {
      status: 409,
      error: 'Conflito',
      messages: ['Mensagem do servidor para o conflito.'],
      ...(code ? { code } : {}),
    },
    409,
  )

describe('PainelAnaliseSolo: ler de novo', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    Object.values(aviso).forEach((fn) => fn.mockClear())
  })

  it('oferece "Ler de novo" na linha do laudo lido, com o nome do laudo', async () => {
    mockApi({ laudos: [laudo(1, 'EXTRACTED')] })
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    expect(
      await screen.findByRole('button', { name: 'Ler de novo: laudo-1.pdf' }),
    ).toBeInTheDocument()
  })

  it('laudo não revisado manda force=false, sem confirmação, e a linha passa a "Lendo"', async () => {
    const extracoes = mockApi({ laudos: [laudo(1, 'EXTRACTED')] })
    const usuario = userEvent.setup()
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    await usuario.click(
      await screen.findByRole('button', { name: 'Ler de novo: laudo-1.pdf' }),
    )

    await waitFor(() => expect(extracoes).toHaveLength(1))
    expect(extracoes[0]).toMatch(/\/soil-analyses\/1\/extract\?force=false$/)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(await screen.findByText('Lendo')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Ler de novo: laudo-1.pdf' }),
    ).not.toBeInTheDocument()
  })

  it('laudo revisado pergunta antes e, ao confirmar, manda force=true', async () => {
    const extracoes = mockApi({ laudos: [laudo(1, 'REVIEWED')] })
    const usuario = userEvent.setup()
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    await usuario.click(
      await screen.findByRole('button', { name: 'Ler de novo: laudo-1.pdf' }),
    )

    const dialogo = await screen.findByRole('alertdialog', {
      name: 'Ler o laudo de novo?',
    })
    expect(
      within(dialogo).getByText(
        'Ler de novo apaga as correções que você fez neste laudo.',
      ),
    ).toBeInTheDocument()
    expect(extracoes).toHaveLength(0)

    await usuario.click(within(dialogo).getByRole('button', { name: 'Ler de novo' }))

    await waitFor(() => expect(extracoes).toHaveLength(1))
    expect(extracoes[0]).toMatch(/\/soil-analyses\/1\/extract\?force=true$/)
    expect(await screen.findByText('Lendo')).toBeInTheDocument()
  })

  it('"Cancelar" na pergunta não manda nada', async () => {
    const extracoes = mockApi({ laudos: [laudo(1, 'REVIEWED')] })
    const usuario = userEvent.setup()
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    await usuario.click(
      await screen.findByRole('button', { name: 'Ler de novo: laudo-1.pdf' }),
    )
    const dialogo = await screen.findByRole('alertdialog')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(extracoes).toHaveLength(0)
  })

  it('laudo já em leitura não oferece a ação', async () => {
    mockApi({ laudos: [laudo(1, 'PENDING')] })
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    expect(await screen.findByText('Lendo')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Ler de novo/ })).not.toBeInTheDocument()
  })

  it('safra encerrada (somente leitura) não oferece a ação', async () => {
    mockApi({ laudos: [laudo(1, 'EXTRACTED')] })
    renderComProviders(<PainelAnaliseSolo talhaoId={100} somenteLeitura />)

    await screen.findByText('laudo-1.pdf')
    expect(screen.queryByRole('button', { name: /^Ler de novo/ })).not.toBeInTheDocument()
  })

  it('409 de leitura já em andamento vira aviso em português, sem erro cru', async () => {
    mockApi({
      laudos: [laudo(1, 'EXTRACTED')],
      extrair: erro409('SOIL_ANALYSIS_EXTRACTION_IN_PROGRESS'),
    })
    const usuario = userEvent.setup()
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    await usuario.click(
      await screen.findByRole('button', { name: 'Ler de novo: laudo-1.pdf' }),
    )

    await waitFor(() =>
      expect(aviso.warning).toHaveBeenCalledWith('Este laudo já está sendo lido.'),
    )
    expect(aviso.error).not.toHaveBeenCalled()
  })

  it('409 com laudo revisado na confirmação também mostra o aviso e fecha a pergunta', async () => {
    mockApi({
      laudos: [laudo(1, 'REVIEWED')],
      extrair: erro409('SOIL_ANALYSIS_EXTRACTION_IN_PROGRESS'),
    })
    const usuario = userEvent.setup()
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    await usuario.click(
      await screen.findByRole('button', { name: 'Ler de novo: laudo-1.pdf' }),
    )
    const dialogo = await screen.findByRole('alertdialog')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Ler de novo' }))

    await waitFor(() =>
      expect(aviso.warning).toHaveBeenCalledWith('Este laudo já está sendo lido.'),
    )
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('409 de laudo já revisado (lista velha) avisa em português e atualiza a lista', async () => {
    mockApi({
      laudos: [laudo(1, 'EXTRACTED')],
      extrair: erro409('SOIL_ANALYSIS_ALREADY_REVIEWED'),
    })
    const usuario = userEvent.setup()
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    await usuario.click(
      await screen.findByRole('button', { name: 'Ler de novo: laudo-1.pdf' }),
    )

    await waitFor(() =>
      expect(aviso.warning).toHaveBeenCalledWith(
        'Este laudo foi revisado. Confira a lista e tente de novo.',
      ),
    )
  })

  it('409 sem código (servidor antigo) é erro genérico, com a mensagem do servidor', async () => {
    mockApi({ laudos: [laudo(1, 'EXTRACTED')], extrair: erro409() })
    const usuario = userEvent.setup()
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    await usuario.click(
      await screen.findByRole('button', { name: 'Ler de novo: laudo-1.pdf' }),
    )

    await waitFor(() =>
      expect(aviso.error).toHaveBeenCalledWith('Mensagem do servidor para o conflito.'),
    )
    expect(aviso.warning).not.toHaveBeenCalled()
  })
})
