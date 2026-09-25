import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { AbaCalagem } from './AbaCalagem'
import { AMOSTRA_PADRAO } from './schemas'

/*
 * Uma `Response` só pode ter o corpo lido uma vez, então o mock precisa criar
 * uma nova a cada chamada — `mockResolvedValue` reusaria a mesma instância e a
 * segunda requisição do teste falharia com o corpo já consumido.
 */
function respondeSempre(body: unknown, status = 200) {
  return () =>
    Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
}

const RESPOSTA_CALAGEM = {
  currentBaseSaturation: '40.0',
  targetBaseSaturation: '70.0',
  totalCec: '10.00',
  correctionFactor: '1.18',
  dosePerHectareTons: '3.53',
  // sem area informada o backend OMITE totalTons (default-property-inclusion=non_null)
  method: {
    code: 'LIMING_BASE_SATURATION',
    name: 'Necessidade de calagem pelo método da saturação por bases',
    formula: 'NC (t/ha) = T x (V2 - V1) / 100 x f, onde f = 100 / PRNT',
    source: 'SOUSA, D. M. G. de; LOBATO, E. Planaltina: EMBRAPA-CPAC, 1996. (Circular Técnica, 33).',
    assumptions: ['Calcário incorporado na camada de 0-20 cm, em área total'],
  },
}

async function preencherAmostra(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.type(screen.getByLabelText('Cálcio (Ca²⁺)'), '2.5')
  await usuario.type(screen.getByLabelText('Magnésio (Mg²⁺)'), '1.2')
  await usuario.type(screen.getByLabelText('Potássio (K⁺)'), '0.3')
  await usuario.type(screen.getByLabelText('Acidez potencial (H+Al)'), '6')
  // O PRNT é do calcário comprado, não tem valor padrão: o agrônomo digita.
  await usuario.type(screen.getByLabelText('PRNT do calcário (%)'), '85')
}

describe('AbaCalagem', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('calcula e mostra a dose junto do manual que a sustenta', async () => {
    const usuario = userEvent.setup()
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(respondeSempre(RESPOSTA_CALAGEM))

    renderComProviders(
      <AbaCalagem talhaoId={7} amostraInicial={AMOSTRA_PADRAO} aoMudarAmostra={vi.fn()} />,
    )

    await preencherAmostra(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Calcular' }))

    expect(await screen.findByText('3,53')).toBeInTheDocument()
    expect(screen.getByText(/Circular Técnica, 33/)).toBeInTheDocument()

    // Casa pela URL, não pela ordem: a aba também lista os laudos ao montar,
    // e assumir mock.calls[0] tornava o teste refém dessa ordem.
    const chamouCalagem = fetchMock.mock.calls.some(([url]) =>
      String(url).includes('/agro-calculations/liming'),
    )
    expect(chamouCalagem).toBe(true)
  })

  it('nao chama a api quando o PRNT e zero', async () => {
    const usuario = userEvent.setup()
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(respondeSempre({}))

    renderComProviders(
      <AbaCalagem talhaoId={7} amostraInicial={AMOSTRA_PADRAO} aoMudarAmostra={vi.fn()} />,
    )

    await preencherAmostra(usuario)
    await usuario.clear(screen.getByLabelText('PRNT do calcário (%)'))
    await usuario.type(screen.getByLabelText('PRNT do calcário (%)'), '0')
    await usuario.click(screen.getByRole('button', { name: 'Calcular' }))

    expect(
      await screen.findByText('O PRNT deve ser maior que zero'),
    ).toBeInTheDocument()
    // A intenção é "não chamou o CÁLCULO", não "não chamou fetch nenhum":
    // a aba lista os laudos ao montar, e isso é legítimo.
    const chamouCalagem = fetchMock.mock.calls.some(([url]) =>
      String(url).includes('/agro-calculations/liming'),
    )
    expect(chamouCalagem).toBe(false)
  })

  /*
   * PRNT pré-preenchido com 85 fazia a dose sair errada quando o agrônomo não
   * trocava: com calcário de PRNT 70 a dose ficava ~18% abaixo.
   */
  it('semPrntDigitado_pedeOPrntENaoCalcula', async () => {
    const usuario = userEvent.setup()
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(respondeSempre({}))

    renderComProviders(
      <AbaCalagem talhaoId={7} amostraInicial={AMOSTRA_PADRAO} aoMudarAmostra={vi.fn()} />,
    )

    expect(screen.getByLabelText('PRNT do calcário (%)')).toHaveValue(null)
    await usuario.type(screen.getByLabelText('Cálcio (Ca²⁺)'), '2.5')
    await usuario.click(screen.getByRole('button', { name: 'Calcular' }))

    expect(await screen.findByText('Informe o PRNT do calcário')).toBeInTheDocument()
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).includes('/agro-calculations/liming')),
    ).toBe(false)
  })

  it('dicaDeV2_citaOsValoresDosManuais', () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(respondeSempre({}))

    renderComProviders(
      <AbaCalagem talhaoId={7} amostraInicial={AMOSTRA_PADRAO} aoMudarAmostra={vi.fn()} />,
    )

    expect(screen.getByText(/65, 75 ou 85%/)).toBeInTheDocument()
    expect(screen.queryByText(/70% no Sul\/Sudeste/)).not.toBeInTheDocument()
  })

  it('salvar no talhao grava pelo endpoint do historico do campo', async () => {
    const usuario = userEvent.setup()
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(respondeSempre(RESPOSTA_CALAGEM))

    renderComProviders(
      <AbaCalagem talhaoId={7} amostraInicial={AMOSTRA_PADRAO} aoMudarAmostra={vi.fn()} />,
    )

    await preencherAmostra(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Calcular' }))
    await screen.findByText('3,53')

    await usuario.click(screen.getByRole('button', { name: /Salvar no talhão/ }))

    await waitFor(() => {
      expect(screen.getByText('Salvo no histórico do talhão.')).toBeInTheDocument()
    })
    const urlSalvamento = String(fetchMock.mock.calls.at(-1)![0])
    expect(urlSalvamento).toContain('/fields/7/agro-calculations/liming')
  })
})
