import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { ComoECalculado } from './ComoECalculado'

const METODOS = [
  {
    code: 'LIMING_BASE_SATURATION',
    name: 'Calagem pela saturação por bases',
    formula: 'NC = T × (V2 − V1) / PRNT',
    source: 'Embrapa Cerrados, Circular Técnica 33',
    assumptions: ['Camada de 0 a 20 cm', 'Área total'],
  },
  {
    code: 'GYPSUM_CLAY_CONTENT',
    name: 'Gessagem pelo teor de argila',
    formula: 'NG = 50 × argila',
    source: 'Embrapa Cerrados, Circular Técnica 32',
    assumptions: [],
  },
]

function mockApi(resposta: Response) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta)
}

describe('ComoECalculado', () => {
  afterEach(() => vi.restoreAllMocks())

  it('lista cada método com fórmula, fonte e premissas', async () => {
    const fetchMock = mockApi(Response.json(METODOS))
    renderComProviders(<ComoECalculado />)
    // Fechado, não consulta o servidor.
    expect(fetchMock).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Como é calculado' }))

    const dialogo = await screen.findByRole('dialog')
    const calagem = await within(dialogo).findByRole('region', {
      name: 'Calagem pela saturação por bases',
    })
    expect(within(calagem).getByText('NC = T × (V2 − V1) / PRNT')).toBeInTheDocument()
    expect(
      within(calagem).getByText('Embrapa Cerrados, Circular Técnica 33'),
    ).toBeInTheDocument()
    const premissas = within(calagem).getAllByRole('listitem')
    expect(premissas.map((li) => li.textContent)).toEqual(['Camada de 0 a 20 cm', 'Área total'])

    const gesso = within(dialogo).getByRole('region', { name: 'Gessagem pelo teor de argila' })
    expect(within(gesso).getByText('NG = 50 × argila')).toBeInTheDocument()
    expect(within(gesso).queryByText('Premissas')).not.toBeInTheDocument()
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/agro-calculations\/methods$/)
  })

  it('erro do servidor aparece escrito, com nova tentativa', async () => {
    mockApi(Response.json({ messages: ['Serviço indisponível.'] }, { status: 503 }))
    renderComProviders(<ComoECalculado />)

    await userEvent.click(screen.getByRole('button', { name: 'Como é calculado' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os métodos.',
    )
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
  })
})
