import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { ProdutorFormDialog } from './ProdutorFormDialog'
import type { Produtor } from '@/api/tipos'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const produtorExistente: Produtor = {
  id: 1,
  name: 'João Batista Moreira',
  document: '123.456.789-01',
  whatsapp: '5562987654321',
  email: 'joao@fazenda.com.br',
}

describe('ProdutorFormDialog', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('cria produtor com CPF quando o documento tem 11 dígitos', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(json({ id: 9, name: 'Novo Produtor' }))
    const aoSalvar = vi.fn()
    const usuario = userEvent.setup()

    renderComProviders(
      <ProdutorFormDialog aberto aoMudarAberto={() => {}} aoSalvar={aoSalvar} />,
    )

    await usuario.type(screen.getByLabelText('Nome'), 'Novo Produtor')
    await usuario.type(screen.getByLabelText('CPF ou CNPJ'), '12345678901')
    await usuario.type(screen.getByLabelText('E-mail'), 'novo@produtor.com')
    await usuario.click(screen.getByRole('button', { name: 'Salvar produtor' }))

    await waitFor(() => expect(aoSalvar).toHaveBeenCalled())

    const chamada = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/producers'),
    )!
    const corpo = JSON.parse(String(chamada[1]?.body))
    expect(corpo.cpf).toBe('123.456.789-01')
    expect(corpo.cnpj).toBeUndefined()
    expect(corpo.name).toBe('Novo Produtor')
  })

  it('cria produtor com CNPJ quando o documento tem 14 dígitos', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(json({ id: 9, name: 'Empresa X' }))
    const usuario = userEvent.setup()

    renderComProviders(
      <ProdutorFormDialog aberto aoMudarAberto={() => {}} aoSalvar={vi.fn()} />,
    )

    await usuario.type(screen.getByLabelText('Nome'), 'Empresa X')
    await usuario.type(screen.getByLabelText('CPF ou CNPJ'), '12345678000199')
    await usuario.type(screen.getByLabelText('E-mail'), 'contato@empresax.com')
    await usuario.click(screen.getByRole('button', { name: 'Salvar produtor' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(([url]) =>
        String(url).includes('/producers'),
      )
      expect(chamada).toBeDefined()
    })

    const chamada = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/producers'),
    )!
    const corpo = JSON.parse(String(chamada[1]?.body))
    expect(corpo.cnpj).toBe('12.345.678/0001-99')
    expect(corpo.cpf).toBeUndefined()
  })

  it('recusa documento com contagem de dígitos inválida', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
    const usuario = userEvent.setup()

    renderComProviders(
      <ProdutorFormDialog aberto aoMudarAberto={() => {}} aoSalvar={vi.fn()} />,
    )

    await usuario.type(screen.getByLabelText('Nome'), 'Alguém')
    await usuario.type(screen.getByLabelText('CPF ou CNPJ'), '123')
    await usuario.type(screen.getByLabelText('E-mail'), 'a@a.com')
    await usuario.click(screen.getByRole('button', { name: 'Salvar produtor' }))

    expect(
      await screen.findByText('Você digitou 3 números. O CPF tem 11 e o CNPJ tem 14.'),
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('preenche o form com os dados do produtor em modo edição e envia PUT', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(json(produtorExistente))
    const usuario = userEvent.setup()

    renderComProviders(
      <ProdutorFormDialog
        aberto
        aoMudarAberto={() => {}}
        produtor={produtorExistente}
        aoSalvar={vi.fn()}
      />,
    )

    expect(screen.getByDisplayValue('João Batista Moreira')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Editar produtor' })).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Salvar produtor' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(([url]) =>
        String(url).includes('/producers/1'),
      )
      expect(chamada?.[1]?.method).toBe('PUT')
    })
  })

  it('mostra o erro da API sem fechar o modal', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json({ messages: ['E-mail já cadastrado.'] }, 409),
    )
    const aoSalvar = vi.fn()
    const usuario = userEvent.setup()

    renderComProviders(
      <ProdutorFormDialog aberto aoMudarAberto={() => {}} aoSalvar={aoSalvar} />,
    )

    await usuario.type(screen.getByLabelText('Nome'), 'Alguém')
    await usuario.type(screen.getByLabelText('CPF ou CNPJ'), '12345678901')
    await usuario.type(screen.getByLabelText('E-mail'), 'a@a.com')
    await usuario.click(screen.getByRole('button', { name: 'Salvar produtor' }))

    expect(await screen.findByText('E-mail já cadastrado.')).toBeInTheDocument()
    expect(aoSalvar).not.toHaveBeenCalled()
  })

  /*
   * O documento é guardado como hash irreversível (HMAC com pepper, por LGPD),
   * então a tela não tem como exibi-lo para conferência. Antes o campo vinha
   * preenchido com a máscara "***.***.***-**", que tem zero dígitos: qualquer
   * tentativa de salvar era recusada com "Informe um CPF (11 dígitos)...", e
   * corrigir só o e-mail exigia redigitar o CPF de cor.
   */
  it('na edicao, nao pede o documento', () => {
    renderComProviders(
      <ProdutorFormDialog
        aberto
        aoMudarAberto={() => {}}
        produtor={produtorExistente}
        aoSalvar={vi.fn()}
      />,
    )

    expect(screen.queryByLabelText('CPF ou CNPJ')).not.toBeInTheDocument()
  })

  it('na criacao, continua pedindo o documento', () => {
    renderComProviders(
      <ProdutorFormDialog aberto aoMudarAberto={() => {}} aoSalvar={vi.fn()} />,
    )

    expect(screen.getByLabelText('CPF ou CNPJ')).toBeInTheDocument()
  })

  it('editar so o e-mail salva sem exigir o documento', async () => {
    // O caso que estava quebrado: mexer em qualquer campo travava no documento.
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(json(produtorExistente))
    const usuario = userEvent.setup()

    renderComProviders(
      <ProdutorFormDialog
        aberto
        aoMudarAberto={() => {}}
        produtor={produtorExistente}
        aoSalvar={vi.fn()}
      />,
    )

    await usuario.clear(screen.getByLabelText('E-mail'))
    await usuario.type(screen.getByLabelText('E-mail'), 'novo@fazenda.com.br')
    await usuario.click(screen.getByRole('button', { name: 'Salvar produtor' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(([url]) =>
        String(url).includes('/producers/1'),
      )
      expect(chamada?.[1]?.method).toBe('PUT')
    })

    const chamada = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/producers/1'),
    )!
    const corpo = JSON.parse(String(chamada[1]?.body))
    expect(corpo.email).toBe('novo@fazenda.com.br')
    // Nada de documento no corpo: o backend entende isso como "manter".
    expect(corpo.cpf).toBeUndefined()
    expect(corpo.cnpj).toBeUndefined()
  })

  it('título diz a ação e Esc com algo digitado pergunta antes de descartar', async () => {
    const aoMudarAberto = vi.fn()
    const usuario = userEvent.setup()
    renderComProviders(
      <ProdutorFormDialog aberto aoMudarAberto={aoMudarAberto} aoSalvar={vi.fn()} />,
    )
    expect(screen.getByRole('dialog', { name: 'Cadastrar produtor' })).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Nome'), 'Jo')
    await usuario.keyboard('{Escape}')

    expect(
      await screen.findByRole('alertdialog', { name: 'Descartar o cadastro?' }),
    ).toBeInTheDocument()
    expect(aoMudarAberto).not.toHaveBeenCalled()
  })
})
