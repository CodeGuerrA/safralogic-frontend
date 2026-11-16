import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listarInsumosDaOperacao, substituirInsumosDaOperacao } from '@/api/recursos'
import type { Operacao, UnidadeInsumo } from '@/api/tipos'
import { lerValor } from './numero'

/** Uma linha de "Insumos usados" no formulário: a quantidade fica em texto, como se digita. */
export interface LinhaDeInsumo {
  readonly insumoId: number
  readonly nome: string
  readonly unidade: UnidadeInsumo | null
  readonly quantidade: string
  /** Saldo de hoje, para o aviso em texto; nulo quando não se sabe. */
  readonly saldo: number | null
  readonly custoUnitario: number
}

/** Quanto falta de uma linha: zero quando o saldo cobre, a quantidade digitada ainda inválida ou o saldo é desconhecido. */
export function faltaDaLinha(linha: LinhaDeInsumo): number {
  const quantidade = lerValor(linha.quantidade)
  if (quantidade === undefined || linha.saldo === null) return 0
  return Math.max(quantidade - linha.saldo, 0)
}

/** Custo previsto de uma linha (quantidade vezes o custo médio de hoje); indefinido enquanto a quantidade é inválida. */
export function custoPrevistoDaLinha(linha: LinhaDeInsumo): number | undefined {
  const quantidade = lerValor(linha.quantidade)
  return quantidade === undefined ? undefined : quantidade * linha.custoUnitario
}

/**
 * A lista de insumos do formulário da operação. Na edição carrega o que já foi salvo;
 * `salvar` troca a lista inteira no servidor depois que a operação é gravada.
 */
export function useInsumosDaOperacao(operacao: Operacao | null, aberto: boolean) {
  const [linhas, setLinhas] = useState<LinhaDeInsumo[]>([])
  const [inicializadoEm, setInicializadoEm] = useState<string | null>(null)

  const existentes = useQuery({
    queryKey: ['insumos-da-operacao', operacao?.id],
    queryFn: () => listarInsumosDaOperacao(operacao!.id),
    enabled: aberto && operacao !== null,
  })

  // Reabrir parte do zero; na edição, parte do que o servidor já tem (sem efeito, durante a renderização).
  const chave = aberto ? `${operacao?.id ?? 'nova'}` : null
  if (chave !== inicializadoEm) {
    if (chave === null || operacao === null) {
      setInicializadoEm(chave)
      setLinhas([])
    } else if (existentes.data) {
      setInicializadoEm(chave)
      setLinhas(
        existentes.data.map((i) => ({
          insumoId: i.insumoId,
          nome: i.nome,
          unidade: i.unidade,
          quantidade: String(i.quantidade).replace('.', ','),
          saldo: i.saldo,
          custoUnitario: i.custoUnitario,
        })),
      )
    }
  }

  const carregando = operacao !== null && aberto && inicializadoEm !== chave

  /** Linhas com quantidade válida, prontas para o servidor. */
  function paraEnviar() {
    return linhas.flatMap((l) => {
      const quantidade = lerValor(l.quantidade)
      return quantidade === undefined ? [] : [{ insumoId: l.insumoId, quantidade }]
    })
  }

  const invalidas = linhas.filter((l) => lerValor(l.quantidade) === undefined).length

  async function salvar(operacaoId: number, esvaziar = false) {
    const jaTinha = (existentes.data?.length ?? 0) > 0
    // Operação sem insumo e que nunca teve: nada a enviar.
    if (linhas.length === 0 && !jaTinha) return
    await substituirInsumosDaOperacao(operacaoId, esvaziar ? [] : paraEnviar())
  }

  return { linhas, setLinhas, carregando, invalidas, salvar, erro: existentes.error }
}
