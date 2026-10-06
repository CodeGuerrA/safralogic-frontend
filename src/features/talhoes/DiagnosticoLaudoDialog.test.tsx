import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { renderComProviders } from '@/test/render'
import * as recursos from '@/api/recursos'
import type { AnaliseSolo } from '@/api/tipos'
import { DiagnosticoLaudoDialog } from './DiagnosticoLaudoDialog'

vi.mock('@/api/recursos')
const api = vi.mocked(recursos)

const LAUDO: AnaliseSolo = {
  id: 14,
  fieldId: 1,
  fileName: 'laudo-cerrado.pdf',
  objectKey: 'k',
  extractionStatus: 'EXTRACTED',
  createdAt: '2026-09-30T10:00:00',
}

describe('DiagnosticoLaudoDialog', () => {
  beforeEach(() => vi.resetAllMocks())

  /* INT-02: abrir gera uma vez e mostra o que entrou no histórico e o que ficou pendente. */
  it('gera ao abrir, uma vez só, e lista gerados e pendências', async () => {
    api.gerarDiagnosticoLaudo.mockResolvedValue({
      generated: [
        {
          method: 'LIMING_BASE_SATURATION',
          calculationId: 31,
          layer: 'camada de 0 a 20 cm',
        },
      ],
      pending: ['Gesso: a camada de 20 a 40 cm não tem argila lida.'],
    })

    renderComProviders(
      <DiagnosticoLaudoDialog talhaoId={1} analise={LAUDO} aoFechar={() => {}} />,
    )

    expect(await screen.findByText('1 cálculos no histórico')).toBeInTheDocument()
    expect(screen.getByText(/camada de 0 a 20 cm/)).toBeInTheDocument()
    expect(
      screen.getByText('Gesso: a camada de 20 a 40 cm não tem argila lida.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver no histórico' })).toHaveAttribute(
      'href',
      '/talhoes/1/calculadora/historico',
    )
    expect(api.gerarDiagnosticoLaudo).toHaveBeenCalledTimes(1)
    expect(api.gerarDiagnosticoLaudo).toHaveBeenCalledWith(14, expect.anything())
  })

  it('falha avisa com a mensagem do servidor', async () => {
    const { ApiError } = await import('@/api/client')
    api.gerarDiagnosticoLaudo.mockRejectedValue(
      new ApiError('Análise de solo não encontrada', 404),
    )

    renderComProviders(
      <DiagnosticoLaudoDialog talhaoId={1} analise={LAUDO} aoFechar={() => {}} />,
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Análise de solo não encontrada',
    )
  })

  it('é só leitura: o rodapé tem "Fechar" e fecha sem perguntar', async () => {
    const aoFechar = vi.fn()
    renderComProviders(
      <DiagnosticoLaudoDialog talhaoId={1} analise={LAUDO} aoFechar={aoFechar} />,
    )

    expect(screen.queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument()
    const fechar = screen.getAllByRole('button', { name: 'Fechar' }).at(-1)!
    fechar.click()

    await waitFor(() => expect(aoFechar).toHaveBeenCalled())
  })
})
