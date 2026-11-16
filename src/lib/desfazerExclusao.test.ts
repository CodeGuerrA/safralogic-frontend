import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'sonner'
import { restaurarOperacao, restaurarTalhao } from '@/api/recursos'
import {
  avisarExclusaoComDesfazer,
  DESCRICAO_TALHAO_RESTAURADO,
  DURACAO_DESFAZER_MS,
} from './desfazerExclusao'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** A ação "Desfazer" que o aviso de exclusão entregou ao sonner. */
function acaoDesfazer() {
  const opcoes = vi.mocked(toast.success).mock.calls[0]?.[1] as {
    duration: number
    action: { label: string; onClick: () => void }
  }
  return opcoes
}

describe('avisarExclusaoComDesfazer', () => {
  beforeEach(() => {
    vi.mocked(toast.success).mockClear()
    vi.mocked(toast.error).mockClear()
  })
  afterEach(() => vi.restoreAllMocks())

  it('operação: "Desfazer" chama POST /operations/{id}/restore e atualiza a lista', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json({ id: 500, fieldId: 100, type: 'SPRAYING', status: 'PENDING', date: '2026-08-20', time: '06:00:00' }),
    )
    const aoRestaurar = vi.fn().mockResolvedValue(undefined)

    avisarExclusaoComDesfazer({
      titulo: 'Operação excluída',
      restaurar: () => restaurarOperacao(500),
      aoRestaurar,
      tituloRestaurado: 'Operação restaurada',
    })

    const { duration, action } = acaoDesfazer()
    expect(duration).toBe(DURACAO_DESFAZER_MS)
    expect(DURACAO_DESFAZER_MS).toBe(8000)
    expect(action.label).toBe('Desfazer')
    action.onClick()

    await vi.waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('Operação restaurada', {
        description: undefined,
      }),
    )
    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toMatch(/\/operations\/500\/restore$/)
    expect(init?.method).toBe('POST')
    expect(init?.body).toBeUndefined()
    expect(aoRestaurar).toHaveBeenCalledOnce()
  })

  it('talhão: avisa que as operações excluídas junto não voltam', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(json({ id: 100, farmId: 10, identification: 'Talhão 12', area: 10 }))

    avisarExclusaoComDesfazer({
      titulo: 'Talhão excluído',
      descricao: 'Talhão 12',
      restaurar: () => restaurarTalhao(100),
      aoRestaurar: () => Promise.resolve(),
      tituloRestaurado: 'Talhão restaurado',
      descricaoRestaurado: DESCRICAO_TALHAO_RESTAURADO,
    })
    acaoDesfazer().action.onClick()

    await vi.waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('Talhão restaurado', {
        description: 'As operações excluídas junto não voltam.',
      }),
    )
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/fields\/100\/restore$/)
  })

  it('erro na restauração mostra a mensagem do servidor e não confirma', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json({ messages: ['Operação não encontrada.'] }, 404),
    )
    const aoRestaurar = vi.fn()

    avisarExclusaoComDesfazer({
      titulo: 'Operação excluída',
      restaurar: () => restaurarOperacao(9),
      aoRestaurar,
      tituloRestaurado: 'Operação restaurada',
    })
    acaoDesfazer().action.onClick()

    await vi.waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Operação não encontrada.'),
    )
    expect(aoRestaurar).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledTimes(1) // só o "excluída" original
  })
})
