import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/client'

interface UseCalculoAgronomicoParams<TEntrada, TResultado> {
  readonly talhaoId: number
  readonly calcular: (entrada: TEntrada) => Promise<TResultado>
  readonly salvar: (talhaoId: number, entrada: TEntrada) => Promise<unknown>
}

/**
 * Ciclo comum das três abas: calcular para ver, salvar quando o número for o
 * que vale. A entrada do último cálculo fica guardada para que "salvar" grave
 * exatamente o cenário que está na tela, mesmo que o formulário já tenha sido
 * mexido depois.
 */
export function useCalculoAgronomico<TEntrada, TResultado>({
  talhaoId,
  calcular,
  salvar,
}: UseCalculoAgronomicoParams<TEntrada, TResultado>) {
  const queryClient = useQueryClient()
  const [resultado, setResultado] = useState<TResultado | null>(null)
  const [entradaCalculada, setEntradaCalculada] = useState<TEntrada | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [calculando, setCalculando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [salvo, setSalvo] = useState(false)

  function mensagemDe(error: unknown, padrao: string) {
    return error instanceof ApiError ? error.message : padrao
  }

  async function executar(entrada: TEntrada) {
    setCalculando(true)
    setErro(null)
    setSalvo(false)
    try {
      setResultado(await calcular(entrada))
      setEntradaCalculada(entrada)
    } catch (error) {
      setResultado(null)
      setEntradaCalculada(null)
      setErro(mensagemDe(error, 'Não foi possível calcular.'))
    } finally {
      setCalculando(false)
    }
  }

  async function salvarNoTalhao() {
    if (!entradaCalculada) return
    setSalvando(true)
    setErro(null)
    try {
      await salvar(talhaoId, entradaCalculada)
      await queryClient.invalidateQueries({
        queryKey: ['calculos-agronomicos', talhaoId],
      })
      setSalvo(true)
    } catch (error) {
      setErro(mensagemDe(error, 'Não foi possível salvar o cálculo no talhão.'))
    } finally {
      setSalvando(false)
    }
  }

  return {
    resultado,
    erro,
    calculando,
    salvando,
    salvo,
    podeSalvar: entradaCalculada !== null && !salvo,
    executar,
    salvarNoTalhao,
  }
}
