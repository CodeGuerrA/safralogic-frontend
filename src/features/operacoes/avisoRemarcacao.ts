import { toast } from 'sonner'
import type { Operacao, Talhao } from '@/api/tipos'
import type { ReagendamentoPayload } from '@/api/recursos'
import { formatarData } from '@/lib/formatadores'
import { APARENCIA_OPERACAO } from './aparencia'

interface RemarcacaoComAviso {
  operacao: Operacao
  talhao: Talhao | undefined
  /** Nova data e hora, já no formato do backend. */
  novo: ReagendamentoPayload
  reagendar: (id: number, dados: ReagendamentoPayload) => Promise<unknown>
  /** Recarrega as operações depois de cada remarcação confirmada. */
  atualizar: () => Promise<unknown>
}

/** "Plantio, Talhão 3: de 10/10/2026 para 12/10/2026" — fonte única do texto do aviso. */
export function descreverRemarcacao(
  operacao: Operacao,
  talhao: Talhao | undefined,
  dataNova: string,
): string {
  const quem = [APARENCIA_OPERACAO[operacao.type].rotulo, talhao?.name]
    .filter(Boolean)
    .join(', ')
  return `${quem}: de ${formatarData(operacao.date)} para ${formatarData(dataNova)}`
}

/**
 * Remarca a operação e, só depois que a API confirma, avisa com a opção de
 * desfazer (arrastar é fácil de errar). Falha propaga sem aviso de sucesso:
 * o calendário usa o erro para devolver a operação ao dia de origem.
 */
export async function remarcarComAviso({
  operacao,
  talhao,
  novo,
  reagendar,
  atualizar,
}: RemarcacaoComAviso): Promise<void> {
  await reagendar(operacao.id, novo)
  await atualizar()

  toast.success('Operação remarcada', {
    description: descreverRemarcacao(operacao, talhao, novo.date),
    action: {
      label: 'Desfazer',
      onClick: async () => {
        try {
          await reagendar(operacao.id, {
            date: operacao.date,
            time: `${operacao.hora}:00`,
          })
          await atualizar()
          toast('Remarcação desfeita')
        } catch {
          toast.error('Não foi possível desfazer a remarcação')
        }
      },
    },
  })
}
