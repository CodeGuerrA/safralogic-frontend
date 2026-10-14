import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ApiError } from '@/api/client'

/** Tempo sem digitar antes de recalcular: responde rápido sem chamar a cada tecla. */
const ATRASO_MS = 300

interface UseCalculoAoVivoParams<TEntrada, TResultado> {
  /** Método da calculadora; separa os resultados de um método dos de outro. */
  readonly chave: string
  /** Entrada já validada; nula enquanto falta dado obrigatório (nada é chamado). */
  readonly entrada: TEntrada | null
  readonly calcular: (entrada: TEntrada) => Promise<TResultado>
}

function useValorComAtraso<T>(valor: T, atrasoMs: number): T {
  const [estavel, setEstavel] = useState(valor)
  useEffect(() => {
    const temporizador = setTimeout(() => setEstavel(valor), atrasoMs)
    return () => clearTimeout(temporizador)
  }, [valor, atrasoMs])
  return estavel
}

function mensagemDoCalculo(erro: unknown) {
  return erro instanceof ApiError || erro instanceof Error
    ? erro.message
    : 'Não foi possível calcular.'
}

/**
 * Resultado ao vivo do instrumento: recalcula no backend 300 ms depois que o
 * agrônomo para de digitar. O cálculo é determinístico, então a mesma entrada
 * nunca é pedida duas vezes (staleTime infinito); a corrida entre respostas é do
 * TanStack Query.
 *
 * Enquanto o novo número não chega, devolve o anterior marcado como
 * desatualizado — o visor o esmaece em vez de piscar vazio. Só do MESMO método:
 * o keepPreviousData puro manteria o resultado dos índices ao trocar para a
 * calagem, e o visor leria um objeto de outro formato.
 */
export function useCalculoAoVivo<TEntrada, TResultado>({
  chave,
  entrada,
  calcular,
}: UseCalculoAoVivoParams<TEntrada, TResultado>) {
  const entradaEstavel = useValorComAtraso(entrada, ATRASO_MS)
  const aguardandoDigitacao = JSON.stringify(entrada) !== JSON.stringify(entradaEstavel)

  const consulta = useQuery({
    queryKey: ['calculo-ao-vivo', chave, entradaEstavel],
    queryFn: () => calcular(entradaEstavel as TEntrada),
    enabled: entradaEstavel !== null,
    staleTime: Infinity,
    retry: false,
    placeholderData: (anterior, consultaAnterior) =>
      consultaAnterior?.queryKey[1] === chave ? anterior : undefined,
  })

  const erro = consulta.error ? mensagemDoCalculo(consulta.error) : null

  return {
    resultado: entrada === null ? null : (consulta.data ?? null),
    desatualizado:
      entrada !== null && (aguardandoDigitacao || consulta.isPlaceholderData),
    erro: entrada === null ? null : erro,
  }
}
