import { describe, expect, it, vi } from 'vitest'
import { CHAVE_CONTAGEM } from '@/features/alertas/useAlertas'
import { criarQueryClient } from './queryClient'

describe('criarQueryClient', () => {
  it('pede a contagem do sino de novo depois de uma gravação que deu certo', async () => {
    const client = criarQueryClient()
    const contar = vi.fn().mockResolvedValue(0)
    await client.fetchQuery({ queryKey: CHAVE_CONTAGEM, queryFn: contar })
    expect(client.getQueryState(CHAVE_CONTAGEM)?.isInvalidated).toBe(false)

    await client.getMutationCache().build(client, { mutationFn: async () => 'ok' }).execute(undefined)

    expect(client.getQueryState(CHAVE_CONTAGEM)?.isInvalidated).toBe(true)
  })

  it('não invalida a contagem quando a gravação falha', async () => {
    const client = criarQueryClient()
    await client.fetchQuery({ queryKey: CHAVE_CONTAGEM, queryFn: async () => 0 })

    await expect(
      client.getMutationCache().build(client, { mutationFn: async () => { throw new Error('falhou') } }).execute(undefined),
    ).rejects.toThrow('falhou')

    expect(client.getQueryState(CHAVE_CONTAGEM)?.isInvalidated).toBe(false)
  })
})
