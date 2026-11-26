import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import * as recursos from '@/api/recursos'
import type { CalagemMg, CulturaCalagem } from '@/api/tipos'
import { CalculadoraTalhao } from './CalculadoraTalhao'

vi.mock('@/api/recursos')
const api = vi.mocked(recursos)

const CAFE: CulturaCalagem = {
  code: 'COFFEE',
  label: 'Café',
  group: 'Plantas industriais',
  maxAluminumSaturation: 25,
  requiredCalciumMagnesium: '3.5',
  targetBaseSaturation: 60,
  maxDosePerApplicationTons: null,
  note: null,
}
const MANDIOCA: CulturaCalagem = {
  code: 'CASSAVA',
  label: 'Mandioca',
  group: 'Raízes e tubérculos',
  maxAluminumSaturation: 30,
  requiredCalciumMagnesium: '1.0',
  targetBaseSaturation: 40,
  maxDosePerApplicationTons: '2',
  note: null,
}

/** Exemplo resolvido da 5ª Aproximação (p. 51), pela argila: NC 4,94 t/ha. */
const RESULTADO: CalagemMg = {
  bufferCapacity: '3.00',
  bufferCapacitySource: 'CLAY',
  effectiveCec: '1.01',
  maxAluminumSaturation: '25',
  requiredCalciumMagnesium: '3.5',
  acidityCorrectionTons: '1.64',
  deficiencyCorrectionTons: '3.30',
  requirementTons: '4.94',
  limestonePrnt: '100',
  correctionFactor: '1.00',
  referenceDosePerHectareTons: '4.94',
  dosePerHectareTons: '4.94',
  totalTons: null,
  crop: CAFE,
  cropWarnings: [],
  steps: [],
  method: {
    code: 'LIMING_ALUMINUM_CALCIUM_MAGNESIUM',
    name: 'Necessidade de calagem pela neutralização do Al³⁺ e elevação dos teores de Ca²⁺ + Mg²⁺',
    formula: 'NC = CA + CD',
    source: '5ª Aproximação',
    assumptions: [],
  },
}

function renderizarEmMinas() {
  return renderComProviders(
    <CalculadoraTalhao
      talhaoId={7}
      areaTalhao={null}
      uf="MG"
      metodosDaRegiao={['calagem', 'calagem-mg']}
    />,
  )
}

/** O solo do exemplo do manual: Ca 0,1, Mg 0,1, K 0,01, Al 0,8, H+Al 7,8. */
async function digitarAmostraDoManual(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.type(screen.getByRole('textbox', { name: /^Cálcio/ }), '0,1')
  await usuario.type(screen.getByRole('textbox', { name: /^Magnésio/ }), '0,1')
  await usuario.type(screen.getByRole('textbox', { name: /^Potássio/ }), '0,01')
  await usuario.type(screen.getByRole('textbox', { name: /^Acidez potencial/ }), '7,8')
}

async function abrirAlECaMg(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.click(screen.getByRole('radio', { name: /^Calagem/ }))
  await usuario.click(screen.getByRole('radio', { name: /Al e Ca\+Mg/ }))
}

describe('calagem pelo método do Al e do Ca+Mg (MG)', () => {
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
    api.listarCulturasCalagem.mockResolvedValue([CAFE, MANDIOCA])
    api.calcularCalagemMg.mockResolvedValue(RESULTADO)
  })

  /* Em MG o manual indica os dois métodos: as duas teclas dizem isso, e abre no padrão (V%). */
  it('em MG as duas teclas de calagem são da região', async () => {
    const usuario = userEvent.setup()
    renderizarEmMinas()
    await usuario.click(screen.getByRole('radio', { name: /^Calagem/ }))

    expect(screen.getByRole('radio', { name: /Saturação V%/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /Saturação V%/ })).toHaveTextContent(
      'método da sua região',
    )
    expect(screen.getByRole('radio', { name: /Al e Ca\+Mg/ })).toHaveTextContent(
      'método da sua região',
    )
  })

  it('a cultura preenche mt e X e o cálculo vai com a argila na unidade do laudo', async () => {
    const usuario = userEvent.setup()
    renderizarEmMinas()
    await abrirAlECaMg(usuario)

    await digitarAmostraDoManual(usuario)
    await usuario.type(screen.getByRole('textbox', { name: /^Alumínio/ }), '0,8')
    await usuario.type(screen.getByRole('textbox', { name: /^Argila \(0–20 cm\)/ }), '60')
    await waitFor(() => expect(screen.getByLabelText('Cultura')).toBeEnabled())
    await usuario.selectOptions(screen.getByLabelText('Cultura'), 'COFFEE')
    expect(
      screen.getByRole('textbox', { name: /^Saturação por Al tolerada/ }),
    ).toHaveValue('25')
    expect(screen.getByRole('textbox', { name: /^Ca\+Mg exigido/ })).toHaveValue('3,5')
    await usuario.type(screen.getByRole('textbox', { name: /^PRNT do calcário/ }), '100')

    await waitFor(() =>
      expect(api.calcularCalagemMg).toHaveBeenLastCalledWith({
        sample: {
          calcium: 0.1,
          magnesium: 0.1,
          potassium: 0.01,
          sodium: null,
          aluminum: 0.8,
          potentialAcidity: 7.8,
          unit: 'CMOLC_DM3',
        },
        remainingPhosphorus: null,
        clayContent: 60,
        clayUnit: 'PERCENT',
        maxAluminumSaturation: 25,
        requiredCalciumMagnesium: 3.5,
        limestonePrnt: 100,
        areaHectares: null,
        application: { incorporationDepthCm: 20, coveredSurfacePercent: 100 },
        crop: 'COFFEE',
        stateUf: 'MG',
      }),
    )
    const visor = screen.getByRole('region', { name: RESULTADO.method.name })
    await waitFor(() =>
      expect(visor.querySelector('[aria-live="polite"]')).toHaveTextContent(
        'Dose a aplicar: 4,94 t/ha',
      ),
    )
  })

  /* O método exige o Al separado e o P-rem ou a argila para o Y: o visor diz o que falta. */
  it('sem Al e sem P-rem nem argila não calcula e diz o que falta', async () => {
    const usuario = userEvent.setup()
    renderizarEmMinas()
    await abrirAlECaMg(usuario)

    await digitarAmostraDoManual(usuario)

    expect(
      await screen.findByRole('list', { name: 'O que falta informar' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/P-remanescente \(ou a argila de 0–20 cm\)/),
    ).toBeInTheDocument()
    expect(api.calcularCalagemMg).not.toHaveBeenCalled()
    // Aqui o Al entra na CA: o campo não pode se apresentar como opcional
    expect(screen.getByRole('textbox', { name: /^Alumínio/ })).not.toHaveAttribute(
      'placeholder',
      'opcional',
    )
    expect(screen.queryByText(/Sem ele não há CTC efetiva/)).not.toBeInTheDocument()
  })

  it('a cultura com limite por aplicação avisa na ajuda', async () => {
    const usuario = userEvent.setup()
    renderizarEmMinas()
    await abrirAlECaMg(usuario)
    await waitFor(() => expect(screen.getByLabelText('Cultura')).toBeEnabled())

    await usuario.selectOptions(screen.getByLabelText('Cultura'), 'CASSAVA')

    expect(
      screen.getByText(/O manual limita a 2 t\/ha de calcário por aplicação/),
    ).toBeInTheDocument()
  })
})
