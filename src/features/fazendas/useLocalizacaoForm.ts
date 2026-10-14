import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/client'
import { atualizarLocalizacaoFazenda } from '@/api/recursos'
import type { Fazenda } from '@/api/tipos'

/**
 * Estado e submissão do seletor de localização. Ao contrário de
 * useFazendaForm, a fonte primária do valor é a interação com o mapa
 * (drag/click), não digitação — por isso um useState simples em vez de
 * react-hook-form, mas o mesmo padrão manual de submit/erro do resto do
 * codebase (sem useMutation, que não é usado em nenhum outro lugar aqui).
 */
export function useLocalizacaoForm(
  fazenda: Fazenda,
  aberto: boolean,
  aoSucesso: (f: Fazenda) => void,
) {
  const queryClient = useQueryClient()
  const [latitude, setLatitude] = useState<number | null>(fazenda.latitude)
  const [longitude, setLongitude] = useState<number | null>(fazenda.longitude)
  const [salvando, setSalvando] = useState(false)
  const [erroApi, setErroApi] = useState<string | null>(null)

  // Mesmo motivo de useFazendaForm: o diálogo não desmonta, só o conteúdo do
  // Radix — reabrir precisa resincronizar com o valor atual da fazenda.
  useEffect(() => {
    setLatitude(fazenda.latitude)
    setLongitude(fazenda.longitude)
    setErroApi(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fazenda, aberto])

  /** Usado pela interação com o mapa: clique/arraste sempre dá o par completo. */
  function definirCoordenada(lat: number, lon: number) {
    setLatitude(lat)
    setLongitude(lon)
  }

  /*
   * definirLatitude/definirLongitude são para os inputs numéricos manuais:
   * ao contrário do mapa, digitar mexe em UM campo por vez. Usar
   * definirCoordenada(valor, longitude ?? 0) aqui gravaria um "0" real no
   * outro campo assim que o primeiro fosse editado — colar depois no campo
   * que sobrou não substitui esse "0" (clique não seleciona o texto
   * existente), o valor final fica corrompido/NaN e é descartado
   * silenciosamente, travando o outro campo em 0. Setters independentes que
   * aceitam null evitam essa contaminação cruzada.
   */
  function definirLatitude(lat: number | null) {
    setLatitude(lat)
  }

  function definirLongitude(lon: number | null) {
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
      const resultado = await atualizarLocalizacaoFazenda(fazenda.id, { latitude, longitude })
      await queryClient.invalidateQueries({ queryKey: ['fazendas'] })
      aoSucesso(resultado)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível salvar a localização.',
      )
    } finally {
      setSalvando(false)
    }
  }

  return {
    latitude,
    longitude,
    definirCoordenada,
    definirLatitude,
    definirLongitude,
    salvar,
    salvando,
    erroApi,
    alterado: latitude !== fazenda.latitude || longitude !== fazenda.longitude,
  }
}
