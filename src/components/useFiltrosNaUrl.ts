import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  nomeNaUrl,
  valoresValidos,
  type FiltroDaLista,
  type ValoresDosFiltros,
} from '@/components/filtrosDaLista'

/**
 * Busca, ordem e filtros da lista na URL. Com `chave`, cada parâmetro ganha o prefixo
 * ("op-tipo"): é o que deixa duas listas da mesma página (as abas do talhão) filtrarem
 * sem pisar uma na outra. Sem `chave`, os nomes são os de sempre ("tipo").
 */
export function useEstadoNaUrl(chave?: string) {
  const [params, setParams] = useSearchParams()

  const gravar = useCallback(
    (mudancas: Record<string, string>) => {
      setParams(
        (anterior) => {
          const proximo = new URLSearchParams(anterior)
          for (const [id, valor] of Object.entries(mudancas)) {
            const nome = nomeNaUrl(chave, id)
            if (valor) proximo.set(nome, valor)
            else proximo.delete(nome)
          }
          return proximo
        },
        { replace: true },
      )
    },
    [chave, setParams],
  )

  return { params, gravar }
}

/**
 * Filtros da URL para a lista que o servidor filtra: a tela guarda os valores aqui e
 * os leva à consulta, e a TabelaDados só mostra a barra (prop `controle`).
 */
export function useFiltrosNaUrl<T>(filtros: readonly FiltroDaLista<T>[], chave?: string) {
  const { params, gravar } = useEstadoNaUrl(chave)
  const valores = useMemo<ValoresDosFiltros>(
    () => valoresValidos(filtros, (id) => params.get(nomeNaUrl(chave, id))),
    [filtros, params, chave],
  )
  const limpar = useCallback(
    () => gravar(Object.fromEntries(filtros.map((f) => [f.id, '']))),
    [filtros, gravar],
  )
  return { valores, mudar: (id: string, valor: string) => gravar({ [id]: valor }), limpar }
}
