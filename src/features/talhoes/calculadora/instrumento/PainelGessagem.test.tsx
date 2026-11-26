import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import * as recursos from '@/api/recursos'
import type {
  CulturaGessoBoletim100,
  MetodoGesso,
  RecomendacaoGessagem,
} from '@/api/tipos'
import { CalculadoraTalhao } from './CalculadoraTalhao'

vi.mock('@/api/recursos')
const api = vi.mocked(recursos)

const CULTURAS: CulturaGessoBoletim100[] = [
  {
    code: 'GENERAL',
    label: 'Demais culturas (critério geral)',
    maxAluminumSaturation: '40',
  },
  { code: 'COFFEE', label: 'Café', maxAluminumSaturation: '50' },
]

/** Café em SP pelo Boletim 100: 6 × 600 g/kg = 3.600 kg/ha; Ca 3 mmolc < 4 indica. */
const RESULTADO_BOLETIM: RecomendacaoGessagem = {
  dosePerHectareKg: '3600',
  totalKg: null,
  recommendation: 'RECOMMENDED',
  recommendationReason:
    'Cálcio de 3 mmolc/dm³ na subsuperfície, abaixo do limite de 4 mmolc/dm³.',
  steps: [],
  method: {
    code: 'GYPSUM_BOLETIM_100',
    name: 'Necessidade de gesso agrícola pelo teor de argila (Boletim 100, São Paulo)',
    formula: 'NG (kg/ha) = 6 x argila (g/kg)',
    source: 'Boletim Técnico, 100',
    assumptions: [],
  },
}

function renderizar(uf: string, gessoDaRegiao: MetodoGesso | null) {
  return renderComProviders(
    <CalculadoraTalhao
      talhaoId={7}
      areaTalhao={null}
      uf={uf}
      metodosDaRegiao={['calagem']}
      gessoDaRegiao={gessoDaRegiao}
    />,
  )
}

describe('gesso pela CT 32 ou pelo Boletim 100', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    api.listarAnalisesSolo.mockResolvedValue([])
    api.listarFaixasPlausiveis.mockResolvedValue([])
    api.listarCalculosAgronomicos.mockResolvedValue({
      itens: [],
      pagina: 0,
      totalPaginas: 0,
      totalItens: 0,
    })
    api.listarCulturasGessoBoletim100.mockResolvedValue(CULTURAS)
    api.calcularGessagemBoletim100.mockResolvedValue(RESULTADO_BOLETIM)
  })

  /* Em SP o manual do gesso é o Boletim 100: abre nele e diz que é o da região, em texto. */
  it('em SP abre no Boletim 100, marcado como método da região, sem o ciclo da CT 32', async () => {
    const usuario = userEvent.setup()
    renderizar('SP', 'GYPSUM_BOLETIM_100')
    await usuario.click(screen.getByRole('radio', { name: /^Gesso/ }))

    const boletim = screen.getByRole('radio', { name: /Boletim 100/ })
    expect(boletim).toBeChecked()
    expect(boletim.closest('label')).toHaveTextContent('método da região')
    expect(screen.getByRole('radio', { name: /Circular Técnica 32/ })).not.toBeChecked()
    expect(screen.queryByLabelText('Ciclo da cultura')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Cultura')).toBeInTheDocument()
  })

  it('a cultura mostra o limite do manual e o cálculo vai pelo Boletim 100', async () => {
    const usuario = userEvent.setup()
    renderizar('SP', 'GYPSUM_BOLETIM_100')
    await usuario.click(screen.getByRole('radio', { name: /^Gesso/ }))

    await usuario.type(screen.getByRole('textbox', { name: /^Teor de argila/ }), '600')
    await usuario.selectOptions(screen.getByLabelText('Unidade da argila'), 'G_KG')
    await waitFor(() => expect(screen.getByLabelText('Cultura')).toBeEnabled())
    await usuario.selectOptions(screen.getByLabelText('Cultura'), 'COFFEE')
    expect(
      screen.getByText(
        /Café: o gesso é indicado com saturação por alumínio acima de 50%/,
      ),
    ).toBeInTheDocument()
    await usuario.type(
      screen.getByRole('textbox', { name: /^Saturação por alumínio/ }),
      '45',
    )
    await usuario.selectOptions(screen.getByLabelText('Unidade do cálcio'), 'MMOLC_DM3')
    await usuario.type(screen.getByRole('textbox', { name: /^Cálcio/ }), '3')

    await waitFor(() =>
      expect(api.calcularGessagemBoletim100).toHaveBeenLastCalledWith({
        clayContent: 600,
        clayUnit: 'G_KG',
        crop: 'COFFEE',
        subsurfaceAluminumSaturation: 45,
        subsurfaceCalcium: 3,
        calciumUnit: 'MMOLC_DM3',
        areaHectares: null,
        stateUf: 'SP',
      }),
    )
    expect(api.calcularGessagem).not.toHaveBeenCalled()
    const visor = screen.getByRole('region', { name: RESULTADO_BOLETIM.method.name })
    await waitFor(() =>
      expect(visor.querySelector('[aria-live="polite"]')).toHaveTextContent(
        'Dose de gesso: 3.600 kg/ha',
      ),
    )
  })

  /* Trocar de manual mantém a argila e a subsuperfície; só o ciclo e a cultura mudam. */
  it('trocar para a CT 32 mostra o ciclo e calcula pela CT 32 com a mesma argila', async () => {
    const usuario = userEvent.setup()
    renderizar('SP', 'GYPSUM_BOLETIM_100')
    await usuario.click(screen.getByRole('radio', { name: /^Gesso/ }))
    await usuario.type(screen.getByRole('textbox', { name: /^Teor de argila/ }), '35')

    await usuario.click(screen.getByRole('radio', { name: /Circular Técnica 32/ }))

    expect(screen.getByLabelText('Ciclo da cultura')).toBeInTheDocument()
    await usuario.selectOptions(screen.getByLabelText('Ciclo da cultura'), 'ANNUAL')
    expect(screen.queryByLabelText('Cultura')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /^Teor de argila/ })).toHaveValue('35')
    await waitFor(() =>
      expect(api.calcularGessagem).toHaveBeenLastCalledWith(
        expect.objectContaining({ clayContent: 35, cropCycleType: 'ANNUAL' }),
      ),
    )
  })

  it('fora de SP abre na CT 32 como método da região', async () => {
    const usuario = userEvent.setup()
    renderizar('MG', 'GYPSUM_CLAY_CONTENT')
    await usuario.click(screen.getByRole('radio', { name: /^Gesso/ }))

    const ct32 = screen.getByRole('radio', { name: /Circular Técnica 32/ })
    expect(ct32).toBeChecked()
    expect(ct32.closest('label')).toHaveTextContent('método da região')
    expect(
      screen.getByRole('radio', { name: /Boletim 100/ }).closest('label'),
    ).not.toHaveTextContent('método da região')
  })

  it('o Boletim 100 grava no histórico pelo endpoint dele', async () => {
    const usuario = userEvent.setup()
    api.salvarGessagemBoletim100.mockResolvedValue({} as never)
    renderizar('SP', 'GYPSUM_BOLETIM_100')
    await usuario.click(screen.getByRole('radio', { name: /^Gesso/ }))
    await usuario.type(screen.getByRole('textbox', { name: /^Teor de argila/ }), '60')

    const salvar = await screen.findByRole('button', { name: 'Salvar no histórico' })
    await waitFor(() => expect(salvar).toBeEnabled())
    await usuario.click(salvar)

    await waitFor(() =>
      expect(api.salvarGessagemBoletim100).toHaveBeenCalledWith(
        7,
        expect.objectContaining({ clayContent: 60, clayUnit: 'PERCENT', crop: null }),
        null,
      ),
    )
    expect(api.salvarGessagem).not.toHaveBeenCalled()
  })

  /* Sem a lista de culturas o cálculo não trava: vai sem cultura, que é o critério geral. */
  it('lista de culturas indisponível: avisa e calcula pelo critério geral', async () => {
    const usuario = userEvent.setup()
    api.listarCulturasGessoBoletim100.mockRejectedValue(new Error('fora do ar'))
    renderizar('SP', 'GYPSUM_BOLETIM_100')
    await usuario.click(screen.getByRole('radio', { name: /^Gesso/ }))
    await usuario.type(screen.getByRole('textbox', { name: /^Teor de argila/ }), '60')

    expect(
      await screen.findByRole('option', {
        name: 'Lista indisponível: vale o critério geral',
      }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Cultura')).toBeDisabled()
    await waitFor(() =>
      expect(api.calcularGessagemBoletim100).toHaveBeenLastCalledWith(
        expect.objectContaining({ clayContent: 60, crop: null }),
      ),
    )
  })
})
