import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/client'
import { atualizarLocalizacaoTalhao } from '@/api/recursos'
import type { Talhao } from '@/api/tipos'
import { chavesDoVigor } from './data/vigor'

/**
 * Estado e envio do ponto do talhão. Mesmo desenho de useLocalizacaoForm (a fonte do
 * valor é o mapa; digitar mexe em um campo por vez), mas grava o talhão e invalida a
 * série de vigor, que depende do ponto.
 */
export function usePontoDoTalhaoForm(
  talhao: Talhao,
  aberto: boolean,
  aoSucesso: (t: Talhao) => void,
) {
  const queryClient = useQueryClient()
  const [latitude, setLatitude] = useState<number | null>(talhao.latitude ?? null)
  const [longitude, setLongitude] = useState<number | null>(talhao.longitude ?? null)
  const [salvando, setSalvando] = useState(false)
  const [erroApi, setErroApi] = useState<string | null>(null)

  // O diálogo não desmonta, só o conteúdo do Radix: reabrir resincroniza com o talhão.
  useEffect(() => {
    setLatitude(talhao.latitude ?? null)
    setLongitude(talhao.longitude ?? null)
    setErroApi(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [talhao, aberto])

  function definirCoordenada(lat: number, lon: number) {
    setLatitude(lat)
    setLongitude(lon)
  }

  async function salvar() {
    if (latitude === null || longitude === null) {
      setErroApi('Marque um ponto no mapa ou informe latitude e longitude.')
      return
    }
    setSalvando(true)
    setErroApi(null)
    try {
      const resultado = await atualizarLocalizacaoTalhao(talhao.id, { latitude, longitude })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['talhoes'] }),
        queryClient.invalidateQueries({ queryKey: chavesDoVigor.doTalhao(talhao.id) }),
      ])
      aoSucesso(resultado)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível salvar o ponto.',
      )
    } finally {
      setSalvando(false)
    }
  }

  return {
    latitude,
    longitude,
    definirCoordenada,
    definirLatitude: setLatitude,
    definirLongitude: setLongitude,
    salvar,
    salvando,
    erroApi,
    alterado: latitude !== (talhao.latitude ?? null) || longitude !== (talhao.longitude ?? null),
  }
}
