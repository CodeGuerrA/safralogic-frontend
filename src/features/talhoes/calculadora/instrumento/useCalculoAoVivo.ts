import { useCallback, useEffect, useState } from 'react'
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

/** Falha de rede ou do servidor: os valores continuam na tela, então a frase diz isso. */
export const MENSAGEM_DE_FALHA_DO_CALCULO =
  'Não deu para calcular agora. Seus valores estão guardados.'

/** O `code` que o backend manda no corpo do erro (nunca `errorCode`). */
export function codigoDoErro(erro: unknown): string | null {
  if (!(erro instanceof ApiError)) return null
  const corpo = erro.details as { code?: unknown } | null | undefined
  return typeof corpo?.code === 'string' ? corpo.code : null
}

/**
 * Só o erro 4xx da API tem mensagem pensada para a pessoa (valor recusado pela regra).
 * Falha de rede ("Failed to fetch") e 5xx ganham a frase fixa, nunca o texto cru.
 */
function mensagemDoCalculo(erro: unknown) {
  return erro instanceof ApiError && erro.status >= 400 && erro.status < 500
    ? erro.message
    : MENSAGEM_DE_FALHA_DO_CALCULO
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

  const { refetch } = consulta
  // Estável: entra nas dependências da leitura do painel; uma função nova a cada render a refaria sem fim.
  const tentarDeNovo = useCallback(() => void refetch(), [refetch])

  const erro = consulta.error ? mensagemDoCalculo(consulta.error) : null

  return {
    resultado: entrada === null ? null : (consulta.data ?? null),
    desatualizado:
      entrada !== null && (aguardandoDigitacao || consulta.isPlaceholderData),
    erro: entrada === null ? null : erro,
    /** O `code` do erro de regra (400), para ligar o erro ao campo certo. */
    codigoDoErro: entrada === null ? null : codigoDoErro(consulta.error),
    /** Chama o cálculo de novo com a mesma entrada (o "Tentar de novo" do resultado). */
    tentarDeNovo,
  }
}
