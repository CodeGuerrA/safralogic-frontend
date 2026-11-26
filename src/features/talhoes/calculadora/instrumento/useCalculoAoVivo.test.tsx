import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ApiError } from '@/api/client'
import { MENSAGEM_DE_FALHA_DO_CALCULO, useCalculoAoVivo } from './useCalculoAoVivo'

function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return function Wrapper({ children }: { readonly children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

describe('useCalculoAoVivo', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => vi.useRealTimers())

  it('entradaIncompleta_naoChamaOBackend', async () => {
    const calcular = vi.fn()
    const { result } = renderHook(
      () => useCalculoAoVivo({ chave: 'calagem', entrada: null, calcular }),
      { wrapper: wrapper() },
    )

    await act(() => vi.advanceTimersByTimeAsync(1000))

    expect(calcular).not.toHaveBeenCalled()
    expect(result.current.resultado).toBeNull()
  })

  /* Digitação: só a última entrada, 300 ms depois de parar, vira chamada. */
  it('digitacao_esperaParardeDigitarEChamaUmaVezSo', async () => {
    // Relógio só anda quando o teste manda. Com shouldAdvanceTime (modo 'interval') ele
    // também andava com o tempo real, e numa máquina carregada os 300 ms venciam antes
    // da asserção de "ainda não chamou": o teste falhava de vez em quando.
    vi.setTimerTickMode('manual')
    const calcular = vi.fn().mockResolvedValue({ dose: 3 })
    const { rerender } = renderHook(
      ({ entrada }) => useCalculoAoVivo({ chave: 'calagem', entrada, calcular }),
      { wrapper: wrapper(), initialProps: { entrada: null as { prnt: number } | null } },
    )
    rerender({ entrada: { prnt: 8 } })
    await act(() => vi.advanceTimersByTimeAsync(100))
    rerender({ entrada: { prnt: 80 } })
    await act(() => vi.advanceTimersByTimeAsync(100))
    rerender({ entrada: { prnt: 85 } })

    await act(() => vi.advanceTimersByTimeAsync(299))
    expect(calcular).not.toHaveBeenCalled()

    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(calcular).toHaveBeenCalledTimes(1)
    expect(calcular).toHaveBeenCalledWith({ prnt: 85 })
  })

  /* Enquanto o novo cálculo não chega, o visor mantém o anterior, marcado como desatualizado. */
  it('recalculando_mantemOResultadoAnteriorMarcadoComoDesatualizado', async () => {
    let resolverSegundo: (valor: { dose: number }) => void = () => {}
    const calcular = vi
      .fn()
      .mockResolvedValueOnce({ dose: 3 })
      .mockImplementationOnce(() => new Promise((resolve) => (resolverSegundo = resolve)))
    const { result, rerender } = renderHook(
      ({ entrada }) => useCalculoAoVivo({ chave: 'calagem', entrada, calcular }),
      { wrapper: wrapper(), initialProps: { entrada: { prnt: 80 } } },
    )
    await act(() => vi.advanceTimersByTimeAsync(300))
    await waitFor(() => expect(result.current.resultado).toEqual({ dose: 3 }))
    expect(result.current.desatualizado).toBe(false)

    rerender({ entrada: { prnt: 60 } })
    expect(result.current.desatualizado).toBe(true)
    await act(() => vi.advanceTimersByTimeAsync(300))
    expect(result.current.resultado).toEqual({ dose: 3 })

    await act(async () => resolverSegundo({ dose: 4 }))
    await waitFor(() => expect(result.current.resultado).toEqual({ dose: 4 }))
    expect(result.current.desatualizado).toBe(false)
  })

  /*
   * Trocar de método não pode mostrar o resultado do método anterior: o visor da
   * calagem exibiria por um instante um objeto dos índices.
   */
  it('trocaDeMetodo_naoReaproveitaOResultadoDeOutroMetodo', async () => {
    const calcular = vi.fn().mockResolvedValue({ baseSaturation: 40 })
    const { result, rerender } = renderHook(
      ({ chave }) => useCalculoAoVivo({ chave, entrada: { ca: 2 }, calcular }),
      { wrapper: wrapper(), initialProps: { chave: 'indices' } },
    )
    await act(() => vi.advanceTimersByTimeAsync(300))
    await waitFor(() => expect(result.current.resultado).not.toBeNull())

    rerender({ chave: 'gessagem' })

    expect(result.current.resultado).toBeNull()
  })

  it('erroDaRegra4xx_expoeAMensagemDaApi', async () => {
    const calcular = vi.fn().mockRejectedValue(new ApiError('PRNT fora da faixa', 422))
    const { result } = renderHook(
      () => useCalculoAoVivo({ chave: 'calagem', entrada: { prnt: 0 }, calcular }),
      { wrapper: wrapper() },
    )

    await act(() => vi.advanceTimersByTimeAsync(300))

    await waitFor(() => expect(result.current.erro).toBe('PRNT fora da faixa'))
  })

  /* B1: falha de rede ou 5xx nunca mostra o texto cru ("Failed to fetch"). */
  it.each([
    ['redeCaiu', new TypeError('Failed to fetch')],
    ['servidor500', new ApiError('Internal Server Error', 500)],
  ])('falhaTecnica_%s_viraFraseSemTextoCru', async (_nome, falha) => {
    const calcular = vi.fn().mockRejectedValue(falha)
    const { result } = renderHook(
      () => useCalculoAoVivo({ chave: 'calagem', entrada: { prnt: 85 }, calcular }),
      { wrapper: wrapper() },
    )

    await act(() => vi.advanceTimersByTimeAsync(300))

    await waitFor(() => expect(result.current.erro).toBe(MENSAGEM_DE_FALHA_DO_CALCULO))
    expect(result.current.erro).not.toMatch(/fetch|Internal/i)
  })

  it('tentarDeNovo_chamaOCalculoOutraVezComAMesmaEntrada', async () => {
    const calcular = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce({ dose: 3 })
    const { result } = renderHook(
      () => useCalculoAoVivo({ chave: 'calagem', entrada: { prnt: 85 }, calcular }),
      { wrapper: wrapper() },
    )
    await act(() => vi.advanceTimersByTimeAsync(300))
    await waitFor(() => expect(result.current.erro).not.toBeNull())

    await act(async () => result.current.tentarDeNovo())

    await waitFor(() => expect(result.current.resultado).toEqual({ dose: 3 }))
    expect(result.current.erro).toBeNull()
    expect(calcular).toHaveBeenCalledTimes(2)
  })
})
