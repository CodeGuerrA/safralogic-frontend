import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import {
  buscarPreviaEmailRelatorio,
  buscarRascunhoEmailRelatorio,
  enviarEmailRelatorio,
} from '@/api/recursos'
import type { Relatorio } from '@/api/tipos'
import { renderComProviders } from '@/test/render'
import { EnviarRelatorioDialog } from './EnviarRelatorioDialog'

vi.mock('@/api/recursos', () => ({
  buscarRascunhoEmailRelatorio: vi.fn(),
  buscarPreviaEmailRelatorio: vi.fn(),
  enviarEmailRelatorio: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const relatorio: Relatorio = {
  id: 5,
  farmId: 10,
  fieldId: 100,
  cycleId: null,
  type: 'visit',
  observation: null,
  useAi: false,
  fileName: 'relatorio-5.pdf',
  generatedByName: 'Guilherme Rubatto',
  createdAt: '2026-08-18T09:00:00',
  status: 'READY',
}

const rascunho = {
  recipientName: 'João Batista',
  recipientEmail: 'joao@fazenda.com',
  attachmentFileName: 'relatorio-5.pdf',
  attachmentSizeBytes: 245_760,
  farmName: 'Fazenda Boa Vista',
  fieldName: 'Talhão 12',
}

const HTML_DO_SERVIDOR = '<html><body><p>Olá, João Batista.</p></body></html>'

function abrir(aoMudarAberto = vi.fn()) {
  renderComProviders(
    <EnviarRelatorioDialog
      aberto
      aoMudarAberto={aoMudarAberto}
      relatorio={relatorio}
      nomeTalhao="Talhão 12"
      produtorId={7}
    />,
  )
  return aoMudarAberto
}

describe('EnviarRelatorioDialog', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(buscarRascunhoEmailRelatorio).mockResolvedValue(rascunho)
    vi.mocked(buscarPreviaEmailRelatorio).mockResolvedValue({
      subject: 'Assunto',
      html: HTML_DO_SERVIDOR,
      text: 'Olá',
    })
  })

  it('etapa 1: mostra o relatório, o anexo e o produtor só para leitura', async () => {
    abrir()

    expect(await screen.findByText('joao@fazenda.com')).toBeInTheDocument()
    expect(screen.getByText('Etapa 1 de 3')).toBeInTheDocument()
    expect(screen.getAllByText('Fazenda Boa Vista').length).toBeGreaterThan(0)
    expect(screen.getAllByText(/PDF, 240 KB/).length).toBeGreaterThan(0)
    // O endereço não é campo: não há como mandar para outra pessoa.
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Avançar' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Voltar' })).not.toBeInTheDocument()
  })

  it('produtor sem e-mail: a etapa para e leva à ficha dele', async () => {
    vi.mocked(buscarRascunhoEmailRelatorio).mockRejectedValue(
      new ApiError('Produtor sem e-mail', 400, { code: 'PRODUCER_EMAIL_MISSING' }),
    )
    abrir()

    expect(await screen.findByText(/não tem e-mail cadastrado/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cadastrar o e-mail do produtor' })).toHaveAttribute(
      'href',
      '/produtores/7',
    )
    expect(screen.getByRole('button', { name: 'Avançar' })).toBeDisabled()
  })

  it('etapa 2: assunto e mensagem já personalizados; sem mensagem não avança', async () => {
    const usuario = userEvent.setup()
    abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Avançar' }))

    expect(screen.getByText('Etapa 2 de 3')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Assunto' })).toHaveValue('Relatório de Visita Técnica - Talhão 12')
    expect((screen.getByRole('textbox', { name: 'Mensagem' }) as HTMLTextAreaElement).value).toContain('(Talhão 12)')

    await usuario.clear(screen.getByRole('textbox', { name: 'Mensagem' }))
    expect(screen.getByRole('button', { name: 'Avançar' })).toBeDisabled()
    expect(screen.getByText('Falta 1 item para avançar.')).toBeInTheDocument()
  })

  it('etapa 2: trocar o modelo refaz o texto', async () => {
    const usuario = userEvent.setup()
    abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Avançar' }))

    await usuario.click(screen.getByRole('radio', { name: 'Fechamento de safra' }))

    expect((screen.getByRole('textbox', { name: 'Mensagem' }) as HTMLTextAreaElement).value).toContain('fechamento da safra')
  })

  it('etapa 3: prévia é o HTML do servidor num iframe sem permissões, com celular e computador', async () => {
    const usuario = userEvent.setup()
    abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Avançar' }))
    await usuario.click(screen.getByRole('button', { name: 'Avançar' }))

    const quadro = await screen.findByTitle('Prévia do e-mail como o produtor vai ver')
    expect(quadro).toHaveAttribute('sandbox', '')
    expect(quadro).toHaveAttribute('srcdoc', HTML_DO_SERVIDOR)
    expect(quadro.className).toContain('max-w-[600px]')

    await usuario.click(screen.getByRole('radio', { name: 'Celular' }))
    expect(quadro.className).toContain('max-w-[375px]')
    expect(screen.getByRole('button', { name: 'Enviar e-mail' })).toBeEnabled()
  })

  it('enviar chama o servidor só com assunto e mensagem, avisa e fecha', async () => {
    vi.mocked(enviarEmailRelatorio).mockResolvedValue({
      recipientName: 'João Batista',
      recipientEmail: 'joao@fazenda.com',
    })
    const usuario = userEvent.setup()
    const aoMudarAberto = abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Avançar' }))
    await usuario.click(screen.getByRole('button', { name: 'Avançar' }))
    await usuario.click(await screen.findByRole('button', { name: 'Enviar e-mail' }))

    await waitFor(() => expect(enviarEmailRelatorio).toHaveBeenCalledTimes(1))
    const [id, corpo, chave] = vi.mocked(enviarEmailRelatorio).mock.calls[0]!
    expect(id).toBe(5)
    expect(Object.keys(corpo).sort()).toEqual(['message', 'subject'])
    expect(chave).toMatch(/^[A-Za-z0-9_-]{8,64}$/)
    expect(toast.success).toHaveBeenCalledWith('E-mail enviado para João Batista', {
      description: 'joao@fazenda.com',
    })
    expect(aoMudarAberto).toHaveBeenCalledWith(false)
  })

  it('erro do servidor aparece no modal, com o próximo passo, e o modal continua aberto', async () => {
    vi.mocked(enviarEmailRelatorio).mockRejectedValue(new ApiError('Too many', 429, {}))
    const usuario = userEvent.setup()
    const aoMudarAberto = abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Avançar' }))
    await usuario.click(screen.getByRole('button', { name: 'Avançar' }))
    await usuario.click(await screen.findByRole('button', { name: 'Enviar e-mail' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/Muitos envios em pouco tempo/)
    expect(aoMudarAberto).not.toHaveBeenCalledWith(false)
  })

  it('a repetição depois de um erro usa a mesma chave de idempotência', async () => {
    vi.mocked(enviarEmailRelatorio).mockRejectedValueOnce(new ApiError('Erro', 500, {}))
    const usuario = userEvent.setup()
    abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Avançar' }))
    await usuario.click(screen.getByRole('button', { name: 'Avançar' }))
    await usuario.click(await screen.findByRole('button', { name: 'Enviar e-mail' }))
    await screen.findByRole('alert')
    vi.mocked(enviarEmailRelatorio).mockResolvedValue({ recipientName: 'João', recipientEmail: 'j@f.com' })

    await usuario.click(screen.getByRole('button', { name: 'Enviar e-mail' }))

    await waitFor(() => expect(enviarEmailRelatorio).toHaveBeenCalledTimes(2))
    const chaves = vi.mocked(enviarEmailRelatorio).mock.calls.map((chamada) => chamada[2])
    expect(chaves[0]).toBe(chaves[1])
  })

  it('editar o texto depois de um erro gera uma chave nova, para o texto corrigido não ser tratado como repetição', async () => {
    vi.mocked(enviarEmailRelatorio).mockRejectedValueOnce(new ApiError('Erro', 500, {}))
    const usuario = userEvent.setup()
    abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Avançar' }))
    await usuario.click(screen.getByRole('button', { name: 'Avançar' }))
    await usuario.click(await screen.findByRole('button', { name: 'Enviar e-mail' }))
    await screen.findByRole('alert')
    await usuario.click(screen.getByRole('button', { name: 'Voltar' }))
    await usuario.type(screen.getByRole('textbox', { name: 'Mensagem' }), ' Corrigido.')
    await usuario.click(screen.getByRole('button', { name: 'Avançar' }))
    vi.mocked(enviarEmailRelatorio).mockResolvedValue({ recipientName: 'João', recipientEmail: 'j@f.com' })

    await usuario.click(await screen.findByRole('button', { name: 'Enviar e-mail' }))

    await waitFor(() => expect(enviarEmailRelatorio).toHaveBeenCalledTimes(2))
    const chaves = vi.mocked(enviarEmailRelatorio).mock.calls.map((chamada) => chamada[2])
    expect(chaves[0]).not.toBe(chaves[1])
  })

  it('fechar durante o envio pergunta antes', async () => {
    vi.mocked(enviarEmailRelatorio).mockReturnValue(new Promise(() => {}))
    const usuario = userEvent.setup()
    const aoMudarAberto = abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Avançar' }))
    await usuario.click(screen.getByRole('button', { name: 'Avançar' }))
    await usuario.click(await screen.findByRole('button', { name: 'Enviar e-mail' }))

    await usuario.click(screen.getByRole('button', { name: 'Fechar' }))

    expect(await screen.findByText('Fechar durante o envio?')).toBeInTheDocument()
    expect(aoMudarAberto).not.toHaveBeenCalledWith(false)
    await usuario.click(screen.getByRole('button', { name: 'Continuar aqui' }))
    expect(aoMudarAberto).not.toHaveBeenCalledWith(false)
  })

  it('relatório sem talhão: sem linha de talhão e sem palavra repetida no texto', async () => {
    vi.mocked(buscarRascunhoEmailRelatorio).mockResolvedValue({ ...rascunho, fieldName: null })
    const usuario = userEvent.setup()
    renderComProviders(
      <EnviarRelatorioDialog aberto aoMudarAberto={vi.fn()} relatorio={relatorio} nomeTalhao="" produtorId={7} />,
    )
    expect(await screen.findByText('joao@fazenda.com')).toBeInTheDocument()
    expect(screen.queryByText('Talhão')).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Avançar' }))

    expect(screen.getByRole('textbox', { name: 'Assunto' })).toHaveValue('Relatório de Visita Técnica')
    expect((screen.getByRole('textbox', { name: 'Mensagem' }) as HTMLTextAreaElement).value).not.toMatch(/\(\)|Talhão/)
  })

  it('Voltar retorna à etapa anterior', async () => {
    const usuario = userEvent.setup()
    abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Avançar' }))
    await usuario.click(screen.getByRole('button', { name: 'Voltar' }))

    expect(screen.getByText('Etapa 1 de 3')).toBeInTheDocument()
  })
})
