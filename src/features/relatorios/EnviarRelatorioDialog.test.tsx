import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EnviarRelatorioDialog } from './EnviarRelatorioDialog'
import type { Relatorio } from '@/api/tipos'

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

describe('EnviarRelatorioDialog', () => {
  beforeEach(() => {
    vi.stubGlobal('open', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('pré-preenche assunto, mensagem e o WhatsApp do produtor ao abrir', () => {
    render(
      <EnviarRelatorioDialog
        aberto
        aoMudarAberto={() => {}}
        relatorio={relatorio}
        nomeTalhao="Talhão 12"
        nomeProdutor="João Batista"
        whatsappProdutor="5562987654321"
        emailProdutor="joao@fazenda.com"
      />,
    )

    expect(screen.getByLabelText('Destinatário')).toHaveValue('5562987654321')
    expect(screen.getByLabelText('Mensagem')).toHaveValue(
      'Olá, João Batista! Segue o relatório de visita técnica do talhão Talhão 12. Qualquer dúvida, estou à disposição.',
    )
  })

  it('enviar por WhatsApp abre wa.me com o número limpo e a mensagem codificada', async () => {
    const aoMudarAberto = vi.fn()
    const usuario = userEvent.setup()
    render(
      <EnviarRelatorioDialog
        aberto
        aoMudarAberto={aoMudarAberto}
        relatorio={relatorio}
        nomeTalhao="Talhão 12"
        nomeProdutor="João Batista"
        whatsappProdutor="55 (62) 98765-4321"
        emailProdutor="joao@fazenda.com"
      />,
    )

    await usuario.click(screen.getByRole('button', { name: 'Abrir no WhatsApp' }))

    expect(window.open).toHaveBeenCalledTimes(1)
    const [url] = vi.mocked(window.open).mock.calls[0]!
    expect(String(url)).toContain('https://wa.me/5562987654321?text=')
    expect(aoMudarAberto).toHaveBeenCalledWith(false)
  })

  it('trocar pra e-mail troca o destinatário e mostra o campo Assunto', async () => {
    const usuario = userEvent.setup()
    render(
      <EnviarRelatorioDialog
        aberto
        aoMudarAberto={() => {}}
        relatorio={relatorio}
        nomeTalhao="Talhão 12"
        nomeProdutor="João Batista"
        whatsappProdutor="5562987654321"
        emailProdutor="joao@fazenda.com"
      />,
    )

    expect(screen.queryByLabelText('Assunto')).not.toBeInTheDocument()

    await usuario.click(screen.getByLabelText('Canal de envio'))
    await usuario.click(await screen.findByRole('option', { name: 'E-mail' }))

    expect(screen.getByLabelText('Destinatário')).toHaveValue('joao@fazenda.com')
    expect(screen.getByLabelText('Assunto')).toHaveValue(
      'Relatório de Visita Técnica - Talhão 12',
    )
    expect(screen.getByRole('button', { name: 'Abrir no e-mail' })).toBeInTheDocument()
  })

  it('o botão principal fica desabilitado sem destinatário', async () => {
    const usuario = userEvent.setup()
    render(
      <EnviarRelatorioDialog
        aberto
        aoMudarAberto={() => {}}
        relatorio={relatorio}
        nomeTalhao="Talhão 12"
        nomeProdutor="João Batista"
        whatsappProdutor=""
        emailProdutor=""
      />,
    )

    expect(screen.getByRole('button', { name: 'Abrir no WhatsApp' })).toBeDisabled()

    await usuario.type(screen.getByLabelText('Destinatário'), '5562999999999')
    expect(screen.getByRole('button', { name: 'Abrir no WhatsApp' })).not.toBeDisabled()
  })

  it('mexer na mensagem e apertar Esc pergunta antes de descartar', async () => {
    const aoMudarAberto = vi.fn()
    const usuario = userEvent.setup()
    render(
      <EnviarRelatorioDialog
        aberto
        aoMudarAberto={aoMudarAberto}
        relatorio={relatorio}
        nomeTalhao="Talhão 12"
        nomeProdutor="João Batista"
        whatsappProdutor="5562987654321"
        emailProdutor="joao@fazenda.com"
      />,
    )
    expect(
      screen.getByRole('dialog', { name: 'Enviar relatório ao produtor' }),
    ).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Mensagem'), ' Abraço.')
    await usuario.keyboard('{Escape}')

    expect(
      await screen.findByRole('alertdialog', { name: 'Descartar a mensagem?' }),
    ).toBeInTheDocument()
    expect(aoMudarAberto).not.toHaveBeenCalled()
  })

  it('sem mexer em nada, Esc fecha direto', async () => {
    const aoMudarAberto = vi.fn()
    const usuario = userEvent.setup()
    render(
      <EnviarRelatorioDialog
        aberto
        aoMudarAberto={aoMudarAberto}
        relatorio={relatorio}
        nomeTalhao="Talhão 12"
        nomeProdutor="João Batista"
        whatsappProdutor="5562987654321"
        emailProdutor="joao@fazenda.com"
      />,
    )

    await usuario.keyboard('{Escape}')

    expect(aoMudarAberto).toHaveBeenCalledWith(false)
  })
})
