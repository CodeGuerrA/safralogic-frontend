import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { OperacaoFormDialog } from './OperacaoFormDialog'
import type { Operacao } from '@/api/tipos'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const operacaoExistente: Operacao = {
  id: 500,
  fieldId: 100,
  cycleId: '900',
  type: 'SPRAYING',
  status: 'PENDING',
  date: '2026-08-20',
  hora: '06:00',
  produto: 'Herbicida X',
  dosagem: '2 L/ha',
  area: 50,
  equipamento: 'Uniport 3030',
  operador: 'João Silva',
  variedadeCultura: null,
  estimativaProdutividade: null,
  umidadeGraos: null,
  destino: null,
  completionNotes: null,
}

describe('OperacaoFormDialog', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('cria operação de pulverização com produto/dosagem, sem campos de colheita', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        json({ id: 1, fieldId: 100, type: 'SPRAYING', date: '2026-08-20' }),
      )
    const usuario = userEvent.setup()

    renderComProviders(
      <OperacaoFormDialog
        aberto
        aoMudarAberto={() => {}}
        fieldId={100}
        cicloAtivoId={900}
        aoSalvar={vi.fn()}
      />,
    )

    expect(screen.queryByLabelText('Variedade da cultura')).not.toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Data'), '2026-08-20')
    await usuario.type(screen.getByLabelText('Horário'), '06:00')
    await usuario.type(screen.getByLabelText('Área (ha)'), '50')
    await usuario.click(screen.getByRole('button', { name: 'Salvar operação' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) => String(url).endsWith('/operations') && init?.method === 'POST',
      )
      expect(chamada).toBeDefined()
    })

    const chamada = fetchMock.mock.calls.find(
      ([url, init]) => String(url).endsWith('/operations') && init?.method === 'POST',
    )!
    const corpo = JSON.parse(String(chamada[1]?.body))
    expect(corpo).toMatchObject({
      fieldId: 100,
      cycleId: 900,
      type: 'PLANTING',
      date: '2026-08-20',
      time: '06:00:00',
      area: 50,
    })
  })

  it('no tipo Colheita, mostra os campos de colheita e não os de produto/dosagem', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({}))

    renderComProviders(
      <OperacaoFormDialog
        aberto
        aoMudarAberto={() => {}}
        operacao={{ ...operacaoExistente, type: 'HARVESTING' }}
        fieldId={100}
        cicloAtivoId={null}
        aoSalvar={vi.fn()}
      />,
    )

    expect(screen.getByLabelText(/Variedade da cultura/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Estimativa \(sc\/ha\)/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Produto')).not.toBeInTheDocument()
  })

  it('em edição, preenche o form e envia PUT com o payload completo', async () => {
    // A lista de insumos da operação (GET /inputs) vem vazia; o PUT da operação devolve ela mesma.
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (url) =>
        String(url).endsWith('/inputs') ? json([]) : json(operacaoExistente),
      )
    const usuario = userEvent.setup()

    renderComProviders(
      <OperacaoFormDialog
        aberto
        aoMudarAberto={() => {}}
        operacao={operacaoExistente}
        fieldId={100}
        cicloAtivoId={900}
        aoSalvar={vi.fn()}
      />,
    )

    expect(screen.getByDisplayValue('Herbicida X')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Salvar operação' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(([url]) =>
        String(url).endsWith('/operations/500'),
      )
      expect(chamada?.[1]?.method).toBe('PUT')
    })

    const chamada = fetchMock.mock.calls.find(([url]) =>
      String(url).endsWith('/operations/500'),
    )!
    const corpo = JSON.parse(String(chamada[1]?.body))
    expect(corpo.productDescription).toBe('Herbicida X')
    expect(corpo.dosage).toBe('2 L/ha')
  })

  it('o custo digitado vai no PUT, aparece no resumo, e quem não mexe nele não manda o campo', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (url) =>
        String(url).endsWith('/inputs') ? json([]) : json(operacaoExistente),
      )
    const usuario = userEvent.setup()
    renderComProviders(
      <OperacaoFormDialog
        aberto
        aoMudarAberto={() => {}}
        operacao={operacaoExistente}
        fieldId={100}
        cicloAtivoId={900}
        aoSalvar={vi.fn()}
      />,
    )
    const corpoDoPut = () => {
      const chamada = fetchMock.mock.calls.find(([url]) =>
        String(url).endsWith('/operations/500'),
      )
      return chamada ? JSON.parse(String(chamada[1]?.body)) : undefined
    }

    const resumo = screen.getByRole('complementary', { name: 'Resumo da operação' })
    expect(resumo).toHaveTextContent('Sem custo informado')
    await usuario.type(screen.getByLabelText('Custo da operação (R$)'), '1.234,50')
    expect(resumo).toHaveTextContent('R$ 1.234,50')
    await usuario.click(screen.getByRole('button', { name: 'Salvar operação' }))

    await waitFor(() => expect(corpoDoPut()).toBeDefined())
    expect(corpoDoPut().cost).toBe(1234.5)
  })

  it('com insumo do estoque na operação, o resumo separa o custo informado do previsto dos insumos', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) =>
      String(url).endsWith('/inputs')
        ? json([
            {
              itemId: 1,
              itemName: 'Teste - Ureia',
              unit: 'KG',
              quantity: 50,
              balance: 500,
              shortage: 0,
              unitCost: 3.2,
              cost: 160,
              consumed: false,
            },
          ])
        : json(operacaoExistente),
    )
    renderComProviders(
      <OperacaoFormDialog
        aberto
        aoMudarAberto={() => {}}
        operacao={operacaoExistente}
        fieldId={100}
        cicloAtivoId={900}
        aoSalvar={vi.fn()}
      />,
    )

    const resumo = screen.getByRole('complementary', { name: 'Resumo da operação' })
    await waitFor(() => expect(resumo).toHaveTextContent('Insumos do estoque (previsto)'))
    expect(resumo).toHaveTextContent('Sem custo informado')
    expect(resumo).toHaveTextContent('Custo total previsto')
    expect(resumo).toHaveTextContent('R$ 160,00')
  })

  it('sem mexer no custo, o PUT não leva o campo (o servidor mantém o que tem)', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (url) =>
        String(url).endsWith('/inputs') ? json([]) : json(operacaoExistente),
      )
    const usuario = userEvent.setup()
    renderComProviders(
      <OperacaoFormDialog
        aberto
        aoMudarAberto={() => {}}
        operacao={operacaoExistente}
        fieldId={100}
        cicloAtivoId={900}
        aoSalvar={vi.fn()}
      />,
    )
    await usuario.click(screen.getByRole('button', { name: 'Salvar operação' }))
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).endsWith('/operations/500')),
      ).toBe(true),
    )
    const chamada = fetchMock.mock.calls.find(([url]) =>
      String(url).endsWith('/operations/500'),
    )!
    expect('cost' in JSON.parse(String(chamada[1]?.body))).toBe(false)
  })

  it('recusa área zero ou negativa', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({}))
    const usuario = userEvent.setup()

    renderComProviders(
      <OperacaoFormDialog
        aberto
        aoMudarAberto={() => {}}
        fieldId={100}
        cicloAtivoId={null}
        aoSalvar={vi.fn()}
      />,
    )

    await usuario.type(screen.getByLabelText('Data'), '2026-08-20')
    await usuario.type(screen.getByLabelText('Horário'), '06:00')
    await usuario.type(screen.getByLabelText('Área (ha)'), '0')
    await usuario.click(screen.getByRole('button', { name: 'Salvar operação' }))

    expect(
      await screen.findByText('A área precisa ser maior que zero.'),
    ).toBeInTheDocument()
  })

  /*
   * Aberto pelo calendário geral, que não pertence a talhão nenhum: ali o
   * diálogo precisa perguntar. Vindo da tela do talhão, continua sem perguntar.
   */
  describe('aberto sem talhão definido', () => {
    const talhoes = [
      {
        id: 100,
        farmId: 1,
        name: 'Talhão Norte',
        area: 50,
        crop: null,
        soilType: 'Argiloso',
      },
      {
        id: 101,
        farmId: 1,
        name: 'Talhão Sul',
        area: 30,
        crop: null,
        soilType: 'Argiloso',
      },
    ]

    it('com o talhao ja definido, nao pergunta de novo', () => {
      // Regressão da tela do talhão: perguntar ali seria pedir algo que a
      // própria página já sabe.
      renderComProviders(
        <OperacaoFormDialog
          aberto
          aoMudarAberto={() => {}}
          fieldId={100}
          cicloAtivoId={900}
          aoSalvar={vi.fn()}
        />,
      )

      expect(screen.queryByLabelText('Talhão')).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Fazenda')).not.toBeInTheDocument()
    })

    it('sem talhao definido, oferece a escolha de fazenda e talhao', () => {
      renderComProviders(
        <OperacaoFormDialog
          aberto
          aoMudarAberto={() => {}}
          talhoes={talhoes}
          aoSalvar={vi.fn()}
        />,
      )

      expect(screen.getByLabelText('Fazenda')).toBeInTheDocument()
      expect(screen.getByLabelText('Talhão')).toBeInTheDocument()
    })

    it('salvar fica bloqueado enquanto nenhum talhao foi escolhido', () => {
      // Sem talhão não há a quem vincular a operação; liberar o salvar mandaria
      // fieldId=0 e o backend responderia um erro que não ajuda ninguém.
      renderComProviders(
        <OperacaoFormDialog
          aberto
          aoMudarAberto={() => {}}
          talhoes={talhoes}
          aoSalvar={vi.fn()}
        />,
      )

      expect(screen.getByRole('button', { name: 'Salvar operação' })).toBeDisabled()
    })

    it('so oferece os talhoes da fazenda escolhida', async () => {
      /*
       * Cascata em vez de lista única: nome de talhão só é único dentro da
       * fazenda ("Talhão 01" existe nas duas abaixo), e escolher a fazenda
       * antes elimina a ambiguidade e encurta a lista. É a mesma ordem que o
       * cadastro de talhão já usa.
       */
      const usuario = userEvent.setup()
      renderComProviders(
        <OperacaoFormDialog
          aberto
          aoMudarAberto={() => {}}
          talhoes={[
            {
              id: 1,
              farmId: 10,
              name: 'Talhão 01',
              area: 50,
              crop: null,
              soilType: 'Argiloso',
            },
            {
              id: 2,
              farmId: 20,
              name: 'Talhão 01',
              area: 30,
              crop: null,
              soilType: 'Argiloso',
            },
            {
              id: 3,
              farmId: 10,
              name: 'Talhão 02',
              area: 20,
              crop: null,
              soilType: 'Argiloso',
            },
          ]}
          fazendas={[
            {
              id: 10,
              producerId: 1,
              name: 'Fazenda Boa Vista',
              city: '',
              state: '',
              fieldCount: 2,
              latitude: null,
              longitude: null,
            },
            {
              id: 20,
              producerId: 1,
              name: 'Fazenda Santa Clara',
              city: '',
              state: '',
              fieldCount: 1,
              latitude: null,
              longitude: null,
            },
          ]}
          aoSalvar={vi.fn()}
        />,
      )

      await usuario.click(screen.getByLabelText('Fazenda'))
      await usuario.click(
        await screen.findByRole('option', { name: 'Fazenda Boa Vista' }),
      )
      await usuario.click(screen.getByLabelText('Talhão'))

      expect(await screen.findByRole('option', { name: /Talhão 01/ })).toBeInTheDocument()
      expect(screen.getByRole('option', { name: /Talhão 02/ })).toBeInTheDocument()
      // O "Talhão 01" da Santa Clara não pode aparecer junto.
      expect(screen.getAllByRole('option', { name: /Talhão 01/ })).toHaveLength(1)
    })

    it('consulta o risco climatico do talhao escolhido', async () => {
      /*
       * Regressão: o painel recebia a prop `fieldId`, que é undefined quando o
       * diálogo abre pelo calendário. Com isso o hook ficava `enabled: false` e
       * a análise climática simplesmente não acontecia — sem erro na tela, o
       * painel só não aparecia.
       */
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({}))
      const usuario = userEvent.setup()

      renderComProviders(
        <OperacaoFormDialog
          aberto
          aoMudarAberto={() => {}}
          talhoes={talhoes}
          fazendas={[
            {
              id: 1,
              producerId: 1,
              name: 'Fazenda Boa Vista',
              city: '',
              state: '',
              fieldCount: 2,
              latitude: null,
              longitude: null,
            },
          ]}
          dataInicial="2026-09-10"
          aoSalvar={vi.fn()}
        />,
      )

      await usuario.click(screen.getByLabelText('Fazenda'))
      await usuario.click(
        await screen.findByRole('option', { name: 'Fazenda Boa Vista' }),
      )
      await usuario.click(screen.getByLabelText('Talhão'))
      await usuario.click(await screen.findByRole('option', { name: /Talhão Norte/ }))

      await waitFor(() => {
        const chamou = fetchMock.mock.calls.some(([url]) =>
          String(url).includes('/weather/operation-risk?fieldId=100'),
        )
        expect(chamou).toBe(true)
      })
    })

    it('talhao so fica disponivel depois da fazenda', () => {
      renderComProviders(
        <OperacaoFormDialog
          aberto
          aoMudarAberto={() => {}}
          talhoes={talhoes}
          fazendas={[
            {
              id: 1,
              producerId: 1,
              name: 'Fazenda Boa Vista',
              city: '',
              state: '',
              fieldCount: 2,
              latitude: null,
              longitude: null,
            },
          ]}
          aoSalvar={vi.fn()}
        />,
      )

      expect(screen.getByLabelText('Talhão')).toBeDisabled()
    })

    it('ja vem com a data do dia clicado no calendario', () => {
      renderComProviders(
        <OperacaoFormDialog
          aberto
          aoMudarAberto={() => {}}
          talhoes={talhoes}
          dataInicial="2026-09-15"
          aoSalvar={vi.fn()}
        />,
      )

      expect(screen.getByLabelText('Data')).toHaveValue('2026-09-15')
    })
  })

  it('título diz a ação e Esc com algo digitado pergunta antes de descartar', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json([]))
    const aoMudarAberto = vi.fn()
    const usuario = userEvent.setup()
    renderComProviders(
      <OperacaoFormDialog
        aberto
        aoMudarAberto={aoMudarAberto}
        fieldId={100}
        cicloAtivoId={900}
        aoSalvar={vi.fn()}
      />,
    )
    expect(screen.getByRole('dialog', { name: 'Agendar operação' })).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Área (ha)'), '12')
    await usuario.keyboard('{Escape}')

    expect(
      await screen.findByRole('alertdialog', { name: 'Descartar a operação?' }),
    ).toBeInTheDocument()
    expect(aoMudarAberto).not.toHaveBeenCalled()
  })
})
