import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Operacao, Talhao } from '@/api/tipos'

const { avisoMock } = vi.hoisted(() => {
  const aviso = Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() })
  return { avisoMock: aviso }
})
vi.mock('sonner', () => ({ toast: avisoMock }))

import { remarcarComAviso } from './avisoRemarcacao'

const operacao = {
  id: 7,
  fieldId: 3,
  type: 'PLANTING',
  date: '2026-10-10',
  hora: '08:30',
} as Operacao
const talhao = { id: 3, name: 'Talhão Norte' } as Talhao
const novo = { date: '2026-10-12', time: '08:30:00' }

describe('remarcarComAviso', () => {
  beforeEach(() => vi.clearAllMocks())

  it('avisa com título e descrição depois que a API confirma', async () => {
    const reagendar = vi.fn().mockResolvedValue({})
    const atualizar = vi.fn().mockResolvedValue(undefined)

    await remarcarComAviso({ operacao, talhao, novo, reagendar, atualizar })

    expect(reagendar).toHaveBeenCalledWith(7, novo)
    expect(avisoMock.success).toHaveBeenCalledWith(
      'Operação remarcada',
      expect.objectContaining({
        description: 'Plantio, Talhão Norte: de 10/10/2026 para 12/10/2026',
      }),
    )
  })

  it('não avisa sucesso quando a API falha', async () => {
    const reagendar = vi.fn().mockRejectedValue(new Error('recusado'))
    const atualizar = vi.fn()

    await expect(
      remarcarComAviso({ operacao, talhao, novo, reagendar, atualizar }),
    ).rejects.toThrow('recusado')
    expect(avisoMock.success).not.toHaveBeenCalled()
  })

  it('Desfazer devolve a data e a hora originais e avisa', async () => {
    const reagendar = vi.fn().mockResolvedValue({})
    const atualizar = vi.fn().mockResolvedValue(undefined)
    await remarcarComAviso({ operacao, talhao, novo, reagendar, atualizar })

    const { action } = avisoMock.success.mock.calls[0]![1]
    expect(action.label).toBe('Desfazer')
    await action.onClick()

    expect(reagendar).toHaveBeenLastCalledWith(7, {
      date: '2026-10-10',
      time: '08:30:00',
    })
    expect(avisoMock).toHaveBeenCalledWith('Remarcação desfeita')
  })
})
