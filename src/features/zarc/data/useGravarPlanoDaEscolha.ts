import { useState } from 'react'
import {
  MENSAGEM_DA_CONFIRMACAO,
  planoDaEscolha,
  type EscolhaDoPlantio,
  type PlanoParaGravar,
} from '../planoDaEscolha'
import { mensagemDoErroZarc } from './mensagemDoErro'
import { useSalvarPlanoDePlantio } from './planoDePlantio'

/** As frases de quem pede o plano para o que falta; a da confirmação é a mesma em todo diálogo. */
export interface MensagensDaFalta {
  readonly grupo: string
  readonly data: string
}

interface AposGravar {
  readonly aoGravar: () => void
  /** Recebe a mensagem já em português (o motivo do ZARC, ou o padrão do diálogo). */
  readonly aoFalhar?: (mensagem: string) => void
}

/**
 * Grava o plano de plantio que a pessoa escolheu: confere a escolha (e diz o que falta, pedindo o
 * foco na caixa "Entendi" quando é a confirmação), grava na safra e traduz a falha. É o que o
 * diálogo "Plano da safra" e o "Iniciar safra" dividem; cada um só decide o que fazer depois.
 */
export function useGravarPlanoDaEscolha(
  talhaoId: number,
  mensagens: MensagensDaFalta,
  mensagemPadraoDaFalha: string,
) {
  const salvarPlano = useSalvarPlanoDePlantio(talhaoId)
  const [pedidosDeFoco, setPedidosDeFoco] = useState(0)

  /** O plano que a escolha produz (nulo se nada foi escolhido) ou a frase do que falta. */
  function conferir(
    escolha: EscolhaDoPlantio | null,
  ): { readonly plano: PlanoParaGravar | null } | { readonly falta: string } {
    const decisao = planoDaEscolha(escolha)
    if (!('falta' in decisao)) return decisao
    if (decisao.falta === 'confirmacao') {
      setPedidosDeFoco((n) => n + 1)
      return { falta: MENSAGEM_DA_CONFIRMACAO }
    }
    return { falta: mensagens[decisao.falta] }
  }

  function gravar(
    safraId: number,
    plano: PlanoParaGravar,
    { aoGravar, aoFalhar }: AposGravar,
  ) {
    salvarPlano.mutate(
      { safraId, ...plano },
      {
        onSuccess: aoGravar,
        onError: (error) => aoFalhar?.(mensagemDoErroZarc(error, mensagemPadraoDaFalha)),
      },
    )
  }

  return {
    conferir,
    gravar,
    gravando: salvarPlano.isPending,
    /** A falha da última gravação, em português; nula se não houve. */
    falha: salvarPlano.isError
      ? mensagemDoErroZarc(salvarPlano.error, mensagemPadraoDaFalha)
      : null,
    esquecerFalha: salvarPlano.reset,
    pedidosDeFoco,
    reiniciarFoco: () => setPedidosDeFoco(0),
  }
}
