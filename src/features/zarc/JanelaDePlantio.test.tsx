import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import type { JanelaPlantio, Operacao } from '@/api/tipos'
import { avaliacao, janela } from './fixtures'
import { JanelaDePlantio } from './JanelaDePlantio'

const toastSucesso = vi.hoisted(() => vi.fn())
const toastErro = vi.hoisted(() => vi.fn())
vi.mock('sonner', async () => {
  const real = await vi.importActual<typeof import('sonner')>('sonner')
  return { ...real, toast: { ...real.toast, success: toastSucesso, error: toastErro } }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function operacaoDePlantio(data: string): Partial<Operacao> {
  return {
    id: 1,
    fieldId: 7,
    type: 'PLANTING',
    status: 'PENDING',
    date: data,
    hora: '08:00',
  }
}

/** Responde a janela e a lista de operações; guarda as URLs pedidas. */
function simular(
  resposta: JanelaPlantio | (() => Response),
  operacoes: Partial<Operacao>[] = [],
) {
  const urls: string[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation((entrada) => {
    const url = String(entrada)
    urls.push(url)
    if (url.includes('/planting-window')) {
      return Promise.resolve(typeof resposta === 'function' ? resposta() : json(resposta))
    }
    return Promise.resolve(json(operacoes))
  })
  return urls
}

interface Gravacao {
  readonly url: string
  readonly corpo: unknown
}

/** Intercepta o PUT do perfil (por cima do `simular`) e guarda o que foi gravado. */
function capturarGravacoes(resposta: () => Response = () => json({})): Gravacao[] {
  const gravacoes: Gravacao[] = []
  const leitura = vi.mocked(globalThis.fetch).getMockImplementation()!
  vi.mocked(globalThis.fetch).mockImplementation((entrada, init) => {
    if (init?.method === 'PUT') {
      gravacoes.push({ url: String(entrada), corpo: JSON.parse(String(init.body)) })
      return Promise.resolve(resposta())
    }
    return leitura(entrada, init)
  })
  return gravacoes
}

function renderizar(props: Partial<React.ComponentProps<typeof JanelaDePlantio>> = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <JanelaDePlantio talhaoId={7} hoje="2026-11-16" {...props} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('JanelaDePlantio', () => {
  afterEach(() => {
    toastSucesso.mockClear()
    toastErro.mockClear()
    vi.restoreAllMocks()
  })

  describe('fonte do grupo de solo', () => {
    it('mostra a classe AD e a argila em linhas próprias quando vêm de laudos diferentes', async () => {
      simular(
        janela({
          availableWaterSource: {
            soilAnalysisId: 1,
            fileName: 'granulometria-2023.pdf',
            reportDate: '2023-03-12',
          },
          claySource: { soilAnalysisId: 2, fileName: null, reportDate: '2026-08-30' },
        }),
      )
      renderizar()

      expect(await screen.findByText('Classe AD')).toBeInTheDocument()
      const classe = screen.getByText('Granulometria de 12/03/2023')
      expect(classe).toHaveAttribute('title', 'granulometria-2023.pdf')
      expect(screen.getByText('Argila')).toBeInTheDocument()
      expect(screen.getByText('Análise de 30/08/2026')).toBeInTheDocument()
      expect(screen.queryByText('Laudo')).not.toBeInTheDocument()
    })

    it('junta numa linha só quando as duas fontes são o mesmo laudo', async () => {
      const fonte = { soilAnalysisId: 5, fileName: null, reportDate: '2026-08-30' }
      simular(janela({ availableWaterSource: fonte, claySource: fonte }))
      renderizar()

      expect(await screen.findByText('Laudo')).toBeInTheDocument()
      expect(screen.getByText('Análise de 30/08/2026')).toBeInTheDocument()
      expect(screen.queryByText('Classe AD')).not.toBeInTheDocument()
      expect(screen.queryByText('Argila')).not.toBeInTheDocument()
    })

    it('escreve que a granulometria não tem data quando o laudo não traz', async () => {
      simular(
        janela({
          availableWaterSource: { soilAnalysisId: 1, fileName: null, reportDate: null },
          claySource: null,
        }),
      )
      renderizar()

      expect(
        await screen.findByText('Granulometria sem data no laudo'),
      ).toBeInTheDocument()
      expect(screen.queryByText('Argila')).not.toBeInTheDocument()
    })

    it('não mostra nada novo sem fontes', async () => {
      simular(janela({ availableWaterSource: null, claySource: null }))
      renderizar()

      expect(await screen.findByText('Uberlândia (MG)')).toBeInTheDocument()
      expect(screen.queryByText('Classe AD')).not.toBeInTheDocument()
      expect(screen.queryByText('Laudo')).not.toBeInTheDocument()
      expect(screen.queryByText('Argila')).not.toBeInTheDocument()
    })
  })

  it('mostra cultura, município, solo, ciclo e a fonte com o nome da portaria', async () => {
    simular(janela())
    renderizar()

    expect(await screen.findByText('Uberlândia (MG)')).toBeInTheDocument()
    expect(screen.getByText('Soja')).toBeInTheDocument()
    expect(
      screen.getByText('Calculado do laudo de solo, camada de 0 a 40 cm.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Portaria 398, de 11\/11\/2026, safra 2026\/2027/),
    ).toBeInTheDocument()
    expect(screen.getByText('Sequeiro')).toBeInTheDocument()
  })

  it('a régua tem 36 decêndios, cada um com o risco escrito', async () => {
    simular(janela())
    renderizar()

    const regua = await screen.findByRole('list', {
      name: 'Risco de perda do plantio em cada decêndio do ano',
    })
    expect(within(regua).getAllByRole('img')).toHaveLength(36)
    // Grupo I: decêndio 28 (outubro, de 1 a 10) tem 20%; o 1 está fora.
    expect(
      within(regua).getByRole('img', {
        name: 'Outubro, de 1 a 10: risco de perda de 20%',
      }),
    ).toBeInTheDocument()
    expect(
      within(regua).getByRole('img', {
        name: 'Janeiro, de 1 a 10: sem indicação de plantio',
      }),
    ).toBeInTheDocument()
  })

  it('marca hoje e o plantio agendado, em texto e na régua', async () => {
    simular(janela(), [operacaoDePlantio('2026-12-05')])
    renderizar()

    // hoje é 16/11: novembro, de 11 a 20 (decêndio 32), risco de 30% no grupo I
    const dados = within(
      await screen.findByText('Risco hoje').then((rotulo) => rotulo.closest('dl')!),
    )
    expect(dados.getByText('Novembro, de 11 a 20')).toBeInTheDocument()
    expect(dados.getByText('Risco de perda de 30%')).toBeInTheDocument()
    expect(await screen.findByText('05/12/2026')).toBeInTheDocument()
    expect(dados.getByText('Dezembro, de 1 a 10')).toBeInTheDocument()
    expect(dados.getByText('Sem indicação de plantio')).toBeInTheDocument()
    expect(
      screen.getByRole('img', {
        name: 'Novembro, de 11 a 20: risco de perda de 30%, hoje',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', {
        name: 'Dezembro, de 1 a 10: sem indicação de plantio, plantio agendado',
      }),
    ).toBeInTheDocument()
  })

  it('trocar o ciclo troca a régua', async () => {
    simular(janela())
    renderizar()
    const usuario = userEvent.setup()

    await usuario.click(
      await screen.findByRole('combobox', { name: 'Grupo da cultivar' }),
    )
    await usuario.click(await screen.findByRole('option', { name: 'Grupo II' }))

    // Grupo II tem 40% no decêndio 29 (outubro, de 11 a 20)
    expect(
      screen.getByRole('img', { name: 'Outubro, de 11 a 20: risco de perda de 40%' }),
    ).toBeInTheDocument()
  })

  it('sem cultura pede a cultura, com a ação de informar', async () => {
    simular(
      janela({ status: 'CROP_NOT_SET', cropText: null, crops: [], municipality: null }),
    )
    const definir = vi.fn()
    renderizar({ aoDefinirCultura: definir })

    expect(await screen.findByText('Este talhão está sem cultura')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Informar a cultura' }))
    expect(definir).toHaveBeenCalled()
  })

  it('laudo só com argila não pede outro laudo: diz que faltam o silte e a areia', async () => {
    simular(
      janela({
        status: 'SOIL_DATA_MISSING',
        soilSource: null,
        crops: [],
        soilDataGap: 'MISSING_FRACTIONS',
      }),
    )
    renderizar()

    expect(
      await screen.findByText(/traz a argila, mas não o silte e a areia/),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Envie o laudo/)).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Grupo de solo' })).toBeInTheDocument()
  })

  it('sem laudo que resolva, escolher o grupo salva no talhão com o manejo e o NM atuais', async () => {
    const urls = simular(
      janela({
        status: 'SOIL_DATA_MISSING',
        soilSource: null,
        crops: [],
        profile: { management: 'IRRIGADO', managementLevel: 2, saved: true },
      }),
    )
    const gravacoes = capturarGravacoes()
    renderizar()
    const usuario = userEvent.setup()

    expect(await screen.findByText(/Falta o grupo de solo do talhão/)).toBeInTheDocument()
    await usuario.click(screen.getByRole('combobox', { name: 'Grupo de solo' }))
    await usuario.click(await screen.findByRole('option', { name: 'AD3' }))

    await waitFor(() => expect(gravacoes).toHaveLength(1))
    expect(gravacoes[0]).toEqual({
      url: expect.stringContaining('/fields/7/zarc-profile'),
      corpo: { management: 'IRRIGADO', managementLevel: 2, soilCode: 13 },
    })
    expect(urls.some((u) => u.includes('soilCode='))).toBe(false)
    await waitFor(() => expect(toastSucesso).toHaveBeenCalledWith('Grupo de solo salvo no talhão'))
  })

  it('cada grupo de solo mostra o que quer dizer, lido junto da opção', async () => {
    simular(
      janela({
        soilSource: null,
        soilOptions: [
          { code: 11, label: 'AD1' },
          { code: 13, label: 'AD3' },
        ],
      }),
    )
    renderizar()
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('combobox', { name: 'Grupo de solo' }))

    const opcao = await screen.findByRole('option', { name: 'AD1' })
    expect(
      within(opcao).getByText('Guarda menos água: de 0,34 a 0,46 mm por cm de solo'),
    ).toBeInTheDocument()
    expect(opcao).toHaveAccessibleDescription(
      'Guarda menos água: de 0,34 a 0,46 mm por cm de solo',
    )
    expect(screen.getByRole('option', { name: 'AD3' })).toHaveAccessibleDescription(
      'De 0,61 a 0,80 mm de água por cm de solo',
    )
  })

  it('com o solo vindo do laudo, escolher outro grupo só consulta e não grava', async () => {
    const urls = simular(janela())
    const gravacoes = capturarGravacoes()
    renderizar()
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('combobox', { name: 'Grupo de solo' }))
    await usuario.click(await screen.findByRole('option', { name: 'AD3' }))

    await waitFor(() =>
      expect(urls.some((u) => u.includes('/fields/7/planting-window?soilCode=13'))).toBe(true),
    )
    expect(gravacoes).toHaveLength(0)
  })

  it('com o solo salvo, o seletor escreve o grupo e trocar salva de novo', async () => {
    simular(
      janela({
        soilSource: 'SAVED',
        profile: { management: 'SEQUEIRO', managementLevel: null, soilCode: 15, saved: true },
      }),
    )
    const gravacoes = capturarGravacoes()
    renderizar()
    const usuario = userEvent.setup()

    const seletor = await screen.findByRole('combobox', { name: 'Grupo de solo' })
    expect(seletor).toHaveTextContent('AD5, salvo no talhão')
    await usuario.click(seletor)
    await usuario.click(await screen.findByRole('option', { name: 'AD3' }))

    await waitFor(() => expect(gravacoes).toHaveLength(1))
    expect(gravacoes[0]?.corpo).toEqual({
      management: 'SEQUEIRO',
      managementLevel: null,
      soilCode: 13,
    })
  })

  it('salvar o manejo manda o solo salvo junto, para o PUT não apagar o grupo', async () => {
    simular(
      janela({
        soilSource: 'SAVED',
        managementOptions: ['SEQUEIRO', 'IRRIGADO'],
        profile: { management: 'SEQUEIRO', managementLevel: null, soilCode: 15, saved: true },
      }),
    )
    const gravacoes = capturarGravacoes()
    renderizar()
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('button', { name: 'Alterar' }))
    await usuario.click(screen.getByRole('button', { name: 'Salvar manejo' }))

    await waitFor(() => expect(gravacoes).toHaveLength(1))
    expect(gravacoes[0]?.corpo).toMatchObject({ soilCode: 15 })
  })

  it('erro ao salvar o solo: o seletor volta ao valor anterior e o aviso oferece tentar de novo', async () => {
    simular(
      janela({
        soilSource: 'SAVED',
        profile: { management: 'SEQUEIRO', managementLevel: null, soilCode: 15, saved: true },
      }),
    )
    capturarGravacoes(() => json({ message: 'Falha' }, 500))
    renderizar()
    const usuario = userEvent.setup()

    const seletor = await screen.findByRole('combobox', { name: 'Grupo de solo' })
    await usuario.click(seletor)
    await usuario.click(await screen.findByRole('option', { name: 'AD3' }))

    await waitFor(() => expect(toastErro).toHaveBeenCalled())
    expect(toastErro.mock.calls[0]?.[1]).toMatchObject({
      action: { label: 'Tentar de novo' },
    })
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Grupo de solo' })).toHaveTextContent(
        'AD5, salvo no talhão',
      ),
    )
  })

  it('solo arenoso demais avisa que não há indicação no ZARC e não oferece escolher grupo', async () => {
    simular(
      janela({
        status: 'SOIL_NOT_ZONABLE',
        soilSource: null,
        crops: [],
        soilOptions: [],
      }),
    )
    renderizar()

    expect(
      await screen.findByText('O solo deste talhão não tem indicação no ZARC'),
    ).toBeInTheDocument()
    expect(screen.getByText(/menos de 10% de argila/)).toBeInTheDocument()
    expect(
      screen.queryByRole('combobox', { name: 'Grupo de solo' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/Falta o grupo de solo/)).not.toBeInTheDocument()
  })

  it('município fora da tabela leva à fazenda', async () => {
    simular(janela({ status: 'MUNICIPALITY_NOT_FOUND', crops: [], municipality: null }))
    renderizar({ fazendaId: 3 })

    expect(
      await screen.findByText(/Não achamos o município da fazenda/),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Conferir a fazenda' })).toHaveAttribute(
      'href',
      '/fazendas/3',
    )
  })

  it('tabela ainda não carregada diz isso, sem inventar janela', async () => {
    simular(janela({ status: 'SOURCE_NOT_LOADED', crops: [] }))
    renderizar()

    expect(
      await screen.findByText('A tabela do ZARC ainda não está disponível'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: /decêndio/ })).not.toBeInTheDocument()
  })

  it('erro do servidor mostra o estado de erro com tentar de novo', async () => {
    simular(() => json({ message: 'falhou' }, 500))
    renderizar()

    expect(
      await screen.findByText('Não deu para carregar a janela de plantio'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
  })

  it('com safra em andamento e plano: mostra o grupo, a data e o veredito, e oferece mudar o plano', async () => {
    simular(
      janela({
        plan: {
          cycleId: 3,
          cultivarCycleCode: 21,
          plannedPlantingDate: '2026-11-25',
          evaluation: avaliacao({
            status: 'OUT_OF_WINDOW',
            riskPercent: 0,
            cultivarCycleCode: 21,
          }),
        },
      }),
    )
    renderizar({ safraAtivaId: 3 })

    expect(await screen.findByText('Plano da safra')).toBeInTheDocument()
    expect(screen.getByText('25/11/2026')).toBeInTheDocument()
    expect(screen.getByText('Plantio previsto')).toBeInTheDocument()
    expect(screen.getByText(/^Fora da janela do ZARC/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mudar o plano' })).toBeInTheDocument()
  })

  it('com safra em andamento e sem plano: oferece planejar o plantio', async () => {
    simular(janela())
    renderizar({ safraAtivaId: 3 })

    expect(await screen.findByText('Sem plano de plantio')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Planejar o plantio' })).toBeInTheDocument()
  })

  it('sem safra em andamento não mostra o plano', async () => {
    simular(janela())
    renderizar()

    expect(await screen.findByText('Uberlândia (MG)')).toBeInTheDocument()
    expect(screen.queryByText('Plano da safra')).not.toBeInTheDocument()
  })
})
