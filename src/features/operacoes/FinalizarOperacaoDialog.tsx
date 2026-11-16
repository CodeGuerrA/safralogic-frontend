import { useState } from 'react'
import type { OperacaoPayload } from '@/api/recursos'
import type { InsumoDaOperacao } from '@/api/tipos'
import { ResumoDaBaixa } from '@/features/estoque/ResumoDaBaixa'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { FormSection } from '@/components/ui/form-section'
import { Label } from '@/components/ui/label'
import { formatarMoeda } from '@/lib/formatadores'
import { Textarea } from '@/components/ui/textarea'
import { CampoCusto } from './CampoCusto'
import { custoParaEnviar, lerCusto, textoDoCusto } from './custo'

/** O resumo mostra só o começo do relato, para a coluna não crescer com texto longo. */
function resumirRelato(relato: string) {
  const limpo = relato.trim()
  return limpo.length > 140 ? `${limpo.slice(0, 140)}...` : limpo
}

/** Mesmo teto do backend (`FinalizeOperationRequest`). */
export const LIMITE_RELATO = 2000

interface FinalizarOperacaoDialogProps {
  /** Nome do tipo da operação ("Pulverização"), para o título dizer o que se finaliza. */
  readonly rotuloOperacao: string
  /** Relato anterior: preenche o campo ao finalizar de novo uma operação reaberta. */
  readonly relatoInicial?: string | null
  /** Insumos da operação: o que vai baixar do estoque; com falta, a finalização fica bloqueada. */
  readonly insumos?: readonly InsumoDaOperacao[]
  readonly enviando: boolean
  readonly erro: string | null
  /** Custo que a operação já tem, para o campo abrir preenchido ao finalizar de novo. */
  readonly custoInicial?: number | null
  /** `custo` só traz `cost` quando o campo mudou: vazio sobre vazio não manda nada. */
  readonly aoConfirmar: (
    completionNotes: string,
    custo: Pick<OperacaoPayload, 'cost'>,
  ) => void
  readonly aoFechar: () => void
}

/**
 * Passo de finalizar: o relato do que foi feito é obrigatório porque é ele que
 * guarda o histórico da safra. O botão só libera com texto, e o rodapé diz o que falta.
 */
export function FinalizarOperacaoDialog({
  rotuloOperacao,
  relatoInicial,
  insumos = [],
  custoInicial,
  enviando,
  erro,
  aoConfirmar,
  aoFechar,
}: FinalizarOperacaoDialogProps) {
  const inicial = relatoInicial ?? ''
  const [relato, setRelato] = useState(inicial)
  const [custo, setCusto] = useState(textoDoCusto(custoInicial))
  const preenchido = relato.trim().length > 0
  const leituraDoCusto = lerCusto(custo)
  const custoComErro = leituraDoCusto.tipo === 'erro'
  const comFalta = insumos.some((i) => !i.baixado && i.falta > 0)

  return (
    <ModalPadrao
      aberto
      aoMudarAberto={(aberto) => !aberto && aoFechar()}
      titulo="Finalizar operação"
      descricao={`Conte o que foi feito em ${rotuloOperacao}.`}
      rotuloPrincipal="Finalizar operação"
      aoEnviar={() =>
        aoConfirmar(relato.trim(), custoParaEnviar(leituraDoCusto, custoInicial))
      }
      enviando={enviando}
      desabilitado={!preenchido || comFalta || custoComErro}
      erro={erro}
      alterado={relato !== inicial || custo !== textoDoCusto(custoInicial)}
      oQueSePerde="o relato e o custo"
      faltam={(preenchido ? 0 : 1) + (comFalta ? 1 : 0) + (custoComErro ? 1 : 0)}
      paraQue="finalizar"
      resumo={{
        titulo: 'Resumo da operação',
        linhas: [
          { rotulo: 'Operação', valor: rotuloOperacao, vazio: '' },
          {
            rotulo: 'O que foi feito',
            valor: preenchido ? resumirRelato(relato) : undefined,
            vazio: 'Conte o que foi feito',
          },
          {
            rotulo: 'Custo',
            valor:
              leituraDoCusto.tipo === 'valor'
                ? formatarMoeda(leituraDoCusto.valor)
                : undefined,
            vazio: 'Sem custo informado',
          },
        ],
      }}
    >
      <FormSection
        number={1}
        title="Relato"
        description="O que foi feito no campo, com as suas palavras."
      >
        <div className="space-y-2">
          <Label htmlFor="relato-da-operacao">O que foi feito</Label>
          <Textarea
            id="relato-da-operacao"
            value={relato}
            maxLength={LIMITE_RELATO}
            rows={5}
            required
            aria-describedby="relato-da-operacao-ajuda"
            onChange={(evento) => setRelato(evento.target.value)}
          />
          <div className="text-meta text-muted-foreground flex justify-between gap-3">
            <p id="relato-da-operacao-ajuda">Fica no histórico da safra.</p>
            <p aria-live="off">
              {relato.length}/{LIMITE_RELATO}
            </p>
          </div>
        </div>
      </FormSection>
      <FormSection
        number={2}
        title="Custo"
        description="Quanto a operação custou. Sem ele, o resultado da safra fica incompleto."
        optional
      >
        <CampoCusto
          id="finalizar-custo"
          value={custo}
          erro={leituraDoCusto.tipo === 'erro' ? leituraDoCusto.mensagem : undefined}
          onChange={(evento) => setCusto(evento.target.value)}
        />
      </FormSection>
      {/* Etapa só quando há insumo a baixar: é a mesma condição em que o ResumoDaBaixa aparece. */}
      {insumos.some((i) => !i.baixado) && (
        <FormSection
          number={3}
          title="Estoque"
          description="Confira o saldo que baixa ao finalizar."
        >
          <ResumoDaBaixa insumos={insumos} />
        </FormSection>
      )}
    </ModalPadrao>
  )
}
