import { describe, expect, it } from 'vitest'
import { QueryClient } from '@tanstack/react-query'
import { invalidarOperacoes, invalidarResultadosDaSafra } from './invalidarOperacoes'

function clienteComChaves() {
  const queryClient = new QueryClient()
  queryClient.setQueryData(['operacoes'], [])
  queryClient.setQueryData(['operacoes-da-safra', 2], [])
  queryClient.setQueryData(['resultado-da-safra', 2], {})
  queryClient.setQueryData(['resultados-do-talhao', 100], [])
  queryClient.setQueryData(['visitas', 100], [])
  return queryClient
}

const invalidada = (queryClient: QueryClient, chave: readonly unknown[]) =>
  queryClient.getQueryState(chave)?.isInvalidated

describe('invalidarOperacoes', () => {
  it('mexer numa operação atualiza a lista, a lista da safra e o resultado (custo, data, colheita)', async () => {
    const queryClient = clienteComChaves()

    await invalidarOperacoes(queryClient)

    expect(invalidada(queryClient, ['operacoes'])).toBe(true)
    expect(invalidada(queryClient, ['operacoes-da-safra', 2])).toBe(true)
    expect(invalidada(queryClient, ['resultado-da-safra', 2])).toBe(true)
    expect(invalidada(queryClient, ['resultados-do-talhao', 100])).toBe(true)
    expect(invalidada(queryClient, ['visitas', 100])).toBe(false)
  })

  it('encerrar a safra atualiza só o resultado e o comparativo, não a lista de operações', async () => {
    const queryClient = clienteComChaves()

    await invalidarResultadosDaSafra(queryClient)

    expect(invalidada(queryClient, ['resultado-da-safra', 2])).toBe(true)
    expect(invalidada(queryClient, ['resultados-do-talhao', 100])).toBe(true)
    expect(invalidada(queryClient, ['operacoes'])).toBe(false)
  })
})
