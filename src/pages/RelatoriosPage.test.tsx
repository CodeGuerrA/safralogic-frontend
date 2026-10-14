import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { RelatoriosPage } from './RelatoriosPage'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const relatorioExistente = {
  id: 1,
  farmId: 10,
  fieldId: 100,
  cycleId: null,
  type: 'visit',
  observation: null,
  useAi: false,
  fileName: 'relatorio-1.pdf',
  generatedByName: 'Guilherme Rubatto',
  createdAt: '2026-08-10T09:00:00',
}

function mockApi() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes('/reports')) return json([relatorioExistente])
    if (url.includes('/farms')) return json([{ id: 10, producerId: 1, name: 'Fazenda Boa Vista', city: 'Rio Verde', state: 'GO' }])
    if (url.includes('/fields')) return json([{ id: 100, farmId: 10, name: 'Talhão 12', area: 148.5, crop: 'Soja', soilType: 'Argiloso' }])
    return json([])
  })
}

/** Mantém a lista em memória pro fluxo gerar → lista atualiza. */
function mockApiComGeracao() {
  const relatorios = [relatorioExistente]
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (url.includes('/reports/generate') && init?.method === 'POST') {
      const corpo = JSON.parse(String(init.body)) as { farmId: number; fieldIds: number[]; type: string }
      const novo = {
        id: 2,
        farmId: corpo.farmId,
        fieldId: corpo.fieldIds[0]!,
        cycleId: null,
        type: corpo.type,
        observation: null,
        useAi: false,
        fileName: 'relatorio-2.pdf',
        generatedByName: 'Guilherme Rubatto',
        createdAt: '2026-08-18T10:00:00',
      }
      relatorios.push(novo)
      return json(novo, 201)
    }
    if (url.includes('/reports')) return json(relatorios)
    if (url.includes('/farms')) return json([{ id: 10, producerId: 1, name: 'Fazenda Boa Vista', city: 'Rio Verde', state: 'GO' }])
    if (url.includes('/fields')) return json([{ id: 100, farmId: 10, name: 'Talhão 12', area: 148.5, crop: 'Soja', soilType: 'Argiloso' }])
    return json([])
  })
}

describe('RelatoriosPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('mostra erro com ação de recarregar quando a API falha', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderComProviders(<RelatoriosPage />)

    expect(
      await screen.findByText('Não deu para carregar os relatórios', undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument()
  })

  it('lista os relatórios com o nome do talhão resolvido', async () => {
    mockApi()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Talhão 12')
    expect(screen.getAllByText('Relatório de Visita Técnica').length).toBeGreaterThan(0)
    expect(screen.getByText('Guilherme Rubatto')).toBeInTheDocument()
  })

  it('mostra o nome da safra, que só é buscada depois da lista', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/cycles')) {
        // Chega depois que a tabela já desenhou, como no app (rede de verdade).
        await new Promise((resolve) => setTimeout(resolve, 300))
        return json([{ id: 900, name: 'Safra Soja 2025/26', status: 'ACTIVE' }])
      }
      if (url.includes('/reports')) return json([{ ...relatorioExistente, cycleId: 900 }])
      if (url.includes('/fields')) return json([{ id: 100, farmId: 10, name: 'Talhão 12', area: 148.5, crop: 'Soja', soilType: 'Argiloso' }])
      return json([])
    })
    renderComProviders(<RelatoriosPage />)

    expect(await screen.findByText('Safra Soja 2025/26')).toBeInTheDocument()
  })

  it('a busca acha pelo nome da safra', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/cycles')) return json([{ id: 900, name: 'Safra Soja 2025/26', status: 'ACTIVE' }])
      if (url.includes('/reports')) return json([{ ...relatorioExistente, cycleId: 900 }])
      if (url.includes('/fields')) return json([{ id: 100, farmId: 10, name: 'Talhão 12', area: 148.5, crop: 'Soja', soilType: 'Argiloso' }])
      return json([])
    })
    const usuario = userEvent.setup()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Safra Soja 2025/26')
    await usuario.type(screen.getByRole('searchbox'), '2025/26')

    expect(screen.getByText('Safra Soja 2025/26')).toBeInTheDocument()
  })

  it('talhão começa desabilitado até escolher a fazenda', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Talhão 12')
    await usuario.click(screen.getByRole('button', { name: 'Gerar relatório' }))
    expect(screen.getByLabelText('Talhão')).toBeDisabled()
  })

  it('as ações da linha dizem de qual relatório são e o nome abre a prévia', async () => {
    mockApi()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Talhão 12')
    expect(
      screen.getAllByRole('button', { name: /^Ações de Relatório de Visita Técnica de / })
        .length,
    ).toBeGreaterThan(0)
    expect(
      screen.getAllByRole('button', { name: 'Relatório de Visita Técnica' }).length,
    ).toBeGreaterThan(0)
  })

  it('gerar relatório envia farmId, fieldIds e type, e atualiza a lista', async () => {
    mockApiComGeracao()
    const usuario = userEvent.setup()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Talhão 12')
    await usuario.click(screen.getByRole('button', { name: 'Gerar relatório' }))

    await usuario.click(screen.getByLabelText('Fazenda'))
    await usuario.click(await screen.findByRole('option', { name: 'Fazenda Boa Vista' }))

    await waitFor(() => expect(screen.getByLabelText('Talhão')).not.toBeDisabled())
    await usuario.click(screen.getByLabelText('Talhão'))
    await usuario.click(await screen.findByRole('option', { name: 'Talhão 12' }))

    await usuario.click(screen.getByRole('button', { name: 'Gerar PDF' }))

    await waitFor(() => {
      expect(screen.getAllByText('Talhão 12')).toHaveLength(2)
    })
  })
})
