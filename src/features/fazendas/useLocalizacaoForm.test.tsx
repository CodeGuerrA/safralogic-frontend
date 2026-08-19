import { describe, expect, it, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useLocalizacaoForm } from './useLocalizacaoForm'
import * as recursos from '@/api/recursos'
import { ApiError } from '@/api/client'
import type { Fazenda } from '@/api/tipos'

const fazendaBase: Fazenda = {
  id: 1,
  producerId: 1,
  name: 'Fazenda Boa Vista',
  city: 'Uberlândia',
  state: 'MG',
  fieldCount: 0,
  latitude: null,
  longitude: null,
}

function wrapper({ children }: { readonly children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

describe('useLocalizacaoForm', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('define a coordenada e reflete no estado', () => {
    const { result } = renderHook(
      () => useLocalizacaoForm(fazendaBase, true, () => {}),
      { wrapper },
    )

    act(() => {
      result.current.definirCoordenada(-13.452134, -56.089201)
    })

    expect(result.current.latitude).toBe(-13.452134)
    expect(result.current.longitude).toBe(-56.089201)
  })

  it('definirLatitude nao contamina longitude, e vice-versa', () => {
    // Regressao: definirCoordenada(valor, longitude ?? 0) usado nos inputs
    // manuais gravava um 0 real no campo ainda vazio assim que o outro era
    // editado -- setters independentes evitam essa contaminacao cruzada.
    const { result } = renderHook(
      () => useLocalizacaoForm(fazendaBase, true, () => {}),
      { wrapper },
    )

    act(() => {
      result.current.definirLatitude(-13.452134)
    })

    expect(result.current.latitude).toBe(-13.452134)
    expect(result.current.longitude).toBeNull()

    act(() => {
      result.current.definirLongitude(-56.089201)
    })

    expect(result.current.latitude).toBe(-13.452134)
    expect(result.current.longitude).toBe(-56.089201)
  })

  it('salva a localizacao e chama aoSucesso com o resultado', async () => {
    const fazendaAtualizada: Fazenda = { ...fazendaBase, latitude: -13.452134, longitude: -56.089201 }
    vi.spyOn(recursos, 'atualizarLocalizacaoFazenda').mockResolvedValue(fazendaAtualizada)
    const aoSucesso = vi.fn()

    const { result } = renderHook(
      () => useLocalizacaoForm(fazendaBase, true, aoSucesso),
      { wrapper },
    )

    act(() => {
      result.current.definirCoordenada(-13.452134, -56.089201)
    })

    await act(async () => {
      await result.current.salvar()
    })

    expect(recursos.atualizarLocalizacaoFazenda).toHaveBeenCalledWith(1, {
      latitude: -13.452134,
      longitude: -56.089201,
    })
    await waitFor(() => expect(aoSucesso).toHaveBeenCalledWith(fazendaAtualizada))
  })

  it('sem coordenada definida, salvar nao chama a API e marca erro', async () => {
    vi.spyOn(recursos, 'atualizarLocalizacaoFazenda')
    const { result } = renderHook(
      () => useLocalizacaoForm(fazendaBase, true, () => {}),
      { wrapper },
    )

    await act(async () => {
      await result.current.salvar()
    })

    expect(recursos.atualizarLocalizacaoFazenda).not.toHaveBeenCalled()
    expect(result.current.erroApi).toBe('Marque um ponto no mapa ou informe latitude e longitude.')
  })

  it('erro da API vira mensagem legivel', async () => {
    vi.spyOn(recursos, 'atualizarLocalizacaoFazenda').mockRejectedValue(
      new ApiError('Latitude deve estar entre -90 e 90 graus.', 400),
    )
    const { result } = renderHook(
      () => useLocalizacaoForm(fazendaBase, true, () => {}),
      { wrapper },
    )

    act(() => {
      result.current.definirCoordenada(999, -56.089201)
    })

    await act(async () => {
      await result.current.salvar()
    })

    expect(result.current.erroApi).toBe('Latitude deve estar entre -90 e 90 graus.')
  })
})
