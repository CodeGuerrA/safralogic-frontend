import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listarFaixasPlausiveis } from '@/api/recursos'
import type { AtributoComFaixa, FaixaPlausivel, UnidadeCation } from '@/api/tipos'
import { formatarDecimal, lerDecimal } from '@/lib/formatadores'

/**
 * Faixas plausíveis do backend (PlausibleRange, a mesma tabela que confere a
 * leitura do laudo), com os teores de carga na unidade escolhida. Os limites não
 * são copiados para cá; sem resposta, os campos só ficam sem a faixa ao lado.
 */
export function useFaixasPlausiveis(unidade: UnidadeCation) {
  const { data } = useQuery({
    queryKey: ['faixas-plausiveis', unidade],
    queryFn: () => listarFaixasPlausiveis(unidade),
    staleTime: Infinity,
    retry: false,
  })
  return useMemo(
    () =>
      new Map<AtributoComFaixa, FaixaPlausivel>(
        (data ?? []).map((f) => [f.attribute, f]),
      ),
    [data],
  )
}

/** "plausível até 3" ou "plausível de 3,0 a 7,5", ao lado do rótulo. */
export function textoFaixa(faixa: FaixaPlausivel | undefined): string | undefined {
  if (!faixa) return undefined
  const teto = formatarDecimal(faixa.maximum)
  return Number(faixa.minimum) === 0
    ? `plausível até ${teto}`
    : `plausível de ${formatarDecimal(faixa.minimum)} a ${teto}`
}

/**
 * Aviso de valor atípico. Limites inclusivos, como no backend. Não bloqueia o
 * cálculo: organossolos, solos calcários e sódicos passam de alguns limites.
 */
export function avisoAtipico(
  texto: string,
  faixa: FaixaPlausivel | undefined,
  unidade?: string,
): string | undefined {
  const lido = lerDecimal(texto)
  if (!faixa || lido.tipo !== 'numero') return undefined
  const sufixo = unidade ? ` ${unidade}` : ''
  if (lido.valor > Number(faixa.maximum)) {
    return `Acima do plausível para solos (até ${formatarDecimal(faixa.maximum)}${sufixo}). Confira o valor e a unidade do laudo.`
  }
  if (lido.valor < Number(faixa.minimum)) {
    return `Abaixo do plausível para solos (mínimo ${formatarDecimal(faixa.minimum)}${sufixo}). Confira o valor no laudo.`
  }
  return undefined
}
