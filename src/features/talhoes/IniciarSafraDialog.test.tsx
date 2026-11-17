import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { AvaliacaoZarc, JanelaPlantio } from '@/api/tipos'
import { renderComProviders } from '@/test/render'
import { avaliacao, janela } from '@/features/zarc/fixtures'
import { IniciarSafraDialog } from './IniciarSafraDialog'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const safraCriada = {
  id: 1,
  fieldId: 100,
  name: 'Safra Soja 2026/27',
  culture: 'Soja',
  startDate: '2026-11-10',
  endDate: null,
  status: 'ACTIVE',
}

interface Simulacao {
  readonly criar?: () => Response
  readonly planejar?: () => Response
  readonly janela?: JanelaPlantio
  readonly veredito?: AvaliacaoZarc
}

/** Responde a criação da safra, a gravação do plano, a janela e a avaliação; guarda o que foi enviado. */
function mockApi({
  criar = () => json(safraCriada, 201),
  planejar = () => json({}),
  janela: resposta = janela({ status: 'CROP_NOT_SET', crops: [] }),
  veredito = avaliacao(),
}: Simulacao = {}) {
  const envios: { metodo: string; url: string; corpo: Record<string, unknown> }[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (init?.method === 'POST' || init?.method === 'PUT') {
      envios.push({
        metodo: init.method,
        url,
        corpo: init.body ? JSON.parse(String(init.body)) : {},
      })
      return init.method === 'POST' ? criar() : planejar()
    }
    if (url.includes('/planting-window/evaluation')) return json(veredito)
    if (url.includes('/planting-window')) return json(resposta)
    return json([])
  })
  return envios
}

function abrir(aoSalvar = vi.fn(), aoMudarAberto = vi.fn()) {
  renderComProviders(
    <IniciarSafraDialog
      aberto
      aoMudarAberto={aoMudarAberto}
      talhaoId={100}
      cultura="Soja"
      aoSalvar={aoSalvar}
    />,
  )
  return { aoSalvar, aoMudarAberto }
}

const usuario = () => userEvent.setup({ advanceTimers: () => {} })

describe('IniciarSafraDialog', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 17, 9, 0))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('passo 1 abre com o início na data de hoje, o limite no mesmo dia e o botão Continuar', () => {
    mockApi()
    abrir()

    const campo = screen.getByLabelText('Início da safra')
    expect(campo).toHaveValue('2026-11-17')
    expect(campo).toHaveAttribute('max', '2026-11-17')
    expect(screen.getByText(/Passo 1 de 2/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument()
  })

  it('sem plano: manda a data em startedOn, não grava plano e avisa quem chamou', async () => {
    const envios = mockApi()
    const { aoSalvar } = abrir()
    const u = usuario()

    fireEvent.change(screen.getByLabelText('Início da safra'), {
      target: { value: '2026-11-10' },
    })
    await u.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(await screen.findByText(/Passo 2 de 2/)).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Iniciar safra' }))

    await waitFor(() => expect(aoSalvar).toHaveBeenCalled())
    expect(envios).toEqual([
      {
        metodo: 'POST',
        url: expect.stringMatching(/\/fields\/100\/cycles$/),
        corpo: { startedOn: '2026-11-10' },
      },
    ])
  })

  it('com plano: cria a safra e depois grava o grupo e a data no plano dela', async () => {
    const envios = mockApi({ janela: janela() })
    const { aoSalvar } = abrir()
    const u = usuario()

    await u.click(screen.getByRole('button', { name: 'Continuar' }))
    await u.click(await screen.findByRole('radio', { name: /^Grupo I(?!I)/ }))
    fireEvent.change(screen.getByLabelText('Data prevista de plantio'), {
      target: { value: '2026-11-16' },
    })
    await screen.findByText('Dentro da janela do ZARC: risco de perda de 20%.')
    await u.click(screen.getByRole('button', { name: 'Iniciar safra' }))

    await waitFor(() => expect(envios).toHaveLength(2))
    expect(envios[0]!.metodo).toBe('POST')
    expect(envios[1]).toEqual({
      metodo: 'PUT',
      url: expect.stringMatching(/\/cycles\/1\/planting-plan$/),
      corpo: { cultivarCycleCode: 20, plannedPlantingDate: '2026-11-16' },
    })
    expect(aoSalvar).toHaveBeenCalled()
  })

  it('data fora da janela sem marcar que entendeu: não cria a safra e diz o que fazer', async () => {
    const envios = mockApi({
      janela: janela(),
      veredito: avaliacao({ status: 'OUT_OF_WINDOW', riskPercent: 0, decendio: 36 }),
    })
    abrir()
    const u = usuario()

    await u.click(screen.getByRole('button', { name: 'Continuar' }))
    await u.click(await screen.findByRole('radio', { name: /^Grupo I(?!I)/ }))
    fireEvent.change(screen.getByLabelText('Data prevista de plantio'), {
      target: { value: '2026-12-28' },
    })
    await screen.findByText(/^Fora da janela do ZARC/)
    await u.click(screen.getByRole('button', { name: 'Iniciar safra' }))

    expect(
      await screen.findByText(/Marque que entendeu a consequência/),
    ).toBeInTheDocument()
    expect(envios).toHaveLength(0)
  })

  it('no passo 2, "Planejar depois" vem marcado e a data e o veredito não aparecem', async () => {
    mockApi({ janela: janela() })
    abrir()
    const u = usuario()

    await u.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(await screen.findByRole('radio', { name: /Planejar depois/ })).toBeChecked()
    expect(screen.queryByLabelText('Data prevista de plantio')).not.toBeInTheDocument()
    expect(screen.queryByText('O que o ZARC diz desta data')).not.toBeInTheDocument()
  })

  it('no passo 2, "Alterar" o manejo e "Salvar manejo" não enviam o formulário nem criam a safra', async () => {
    const envios = mockApi({
      janela: janela({
        managementOptions: ['SEQUEIRO', 'IRRIGADO'],
        managementLevels: [1, 2],
      }),
    })
    abrir()
    const u = usuario()

    await u.click(screen.getByRole('button', { name: 'Continuar' }))
    await u.click(await screen.findByRole('button', { name: 'Alterar' }))
    expect(screen.getByText(/Passo 2 de 2/)).toBeInTheDocument()
    expect(envios.filter((e) => e.metodo === 'POST')).toHaveLength(0)

    await u.click(screen.getByRole('button', { name: 'Salvar manejo' }))

    expect(screen.getByText(/Passo 2 de 2/)).toBeInTheDocument()
    expect(envios.filter((e) => e.url.endsWith('/cycles'))).toHaveLength(0)
  })

  it('no passo 2, clicar numa célula da grade escolhe o grupo e não cria a safra', async () => {
    const envios = mockApi({ janela: janela() })
    abrir()
    const u = usuario()

    await u.click(screen.getByRole('button', { name: 'Continuar' }))
    await u.click(
      await screen.findByRole('button', {
        name: 'Grupo II, 2º decêndio de outubro, risco de perda de 40%',
      }),
    )

    expect(screen.getByRole('radio', { name: /Grupo II/ })).toBeChecked()
    expect(envios).toHaveLength(0)
  })

  it('fora da janela sem marcar leva o foco à caixa Entendi', async () => {
    mockApi({
      janela: janela(),
      veredito: avaliacao({ status: 'OUT_OF_WINDOW', riskPercent: 0, decendio: 36 }),
    })
    abrir()
    const u = usuario()

    await u.click(screen.getByRole('button', { name: 'Continuar' }))
    await u.click(await screen.findByRole('radio', { name: /^Grupo I(?!I)/ }))
    fireEvent.change(screen.getByLabelText('Data prevista de plantio'), {
      target: { value: '2026-12-28' },
    })
    const caixa = await screen.findByRole('checkbox', { name: /Entendi/ })
    await u.click(screen.getByRole('button', { name: 'Iniciar safra' }))

    await screen.findByText(/Marque que entendeu a consequência/)
    expect(caixa).toHaveFocus()
  })

  it('se o plano falha depois de criar a safra, o modal fica e só o plano é tentado de novo', async () => {
    let tentativa = 0
    const envios = mockApi({
      janela: janela(),
      planejar: () =>
        ++tentativa === 1
          ? json({ status: 422, messages: ['x'], code: 'CYCLE_NOT_IN_WINDOW' }, 422)
          : json({}),
    })
    const { aoSalvar, aoMudarAberto } = abrir()
    const u = usuario()

    await u.click(screen.getByRole('button', { name: 'Continuar' }))
    await u.click(await screen.findByRole('radio', { name: /^Grupo I(?!I)/ }))
    fireEvent.change(screen.getByLabelText('Data prevista de plantio'), {
      target: { value: '2026-11-16' },
    })
    await screen.findByText('Dentro da janela do ZARC: risco de perda de 20%.')
    await u.click(screen.getByRole('button', { name: 'Iniciar safra' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A safra foi iniciada, mas o plano de plantio não foi salvo. O ZARC não tem este grupo',
    )
    expect(aoMudarAberto).not.toHaveBeenCalled()
    expect(aoSalvar).not.toHaveBeenCalled()

    await u.click(screen.getByRole('button', { name: 'Salvar plano' }))

    await waitFor(() => expect(aoSalvar).toHaveBeenCalledTimes(1))
    expect(aoMudarAberto).toHaveBeenCalledWith(false)
    expect(envios.map((e) => e.metodo)).toEqual(['POST', 'PUT', 'PUT'])
  })

  it('fechar depois do plano que falhou avisa quem chamou da safra criada', async () => {
    mockApi({
      janela: janela(),
      planejar: () =>
        json({ status: 422, messages: ['x'], code: 'CYCLE_NOT_IN_WINDOW' }, 422),
    })
    const { aoSalvar, aoMudarAberto } = abrir()
    const u = usuario()

    await u.click(screen.getByRole('button', { name: 'Continuar' }))
    await u.click(await screen.findByRole('radio', { name: /^Grupo I(?!I)/ }))
    fireEvent.change(screen.getByLabelText('Data prevista de plantio'), {
      target: { value: '2026-11-16' },
    })
    await screen.findByText('Dentro da janela do ZARC: risco de perda de 20%.')
    await u.click(screen.getByRole('button', { name: 'Iniciar safra' }))
    await screen.findByText(/A safra foi iniciada, mas o plano/)
    await u.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(aoSalvar).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
    expect(aoMudarAberto).toHaveBeenCalledWith(false)
  })

  it('recusa data futura no passo 1, sem chamar o servidor', async () => {
    const envios = mockApi()
    abrir()

    fireEvent.change(screen.getByLabelText('Início da safra'), {
      target: { value: '2026-11-20' },
    })
    await usuario().click(screen.getByRole('button', { name: 'Continuar' }))

    expect(
      await screen.findByText('A safra não pode começar no futuro.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Início da safra')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(envios).toHaveLength(0)
  })

  it('o 422 do servidor volta ao passo 1 com a mesma mensagem no campo', async () => {
    mockApi({
      criar: () => json({ status: 422, error: 'Data inválida', messages: ['x'] }, 422),
    })
    abrir()
    const u = usuario()

    await u.click(screen.getByRole('button', { name: 'Continuar' }))
    await u.click(await screen.findByRole('button', { name: 'Iniciar safra' }))

    expect(
      await screen.findByText('A safra não pode começar no futuro.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Início da safra')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })
})
