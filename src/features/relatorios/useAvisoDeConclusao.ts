import { useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { MOTIVO_FALHA_RELATORIO, ROTULO_TIPO_RELATORIO, type Relatorio } from '@/api/tipos'

/**
 * Avisa quando um relatório que estava em geração nesta tela termina: pronto, com o atalho para o
 * PDF; falhou, com o motivo. Quem pediu não precisa ficar olhando a lista.
 *
 * Só avisa a passagem vista aqui: o que já estava pronto ao abrir a tela não vira aviso.
 */
export function useAvisoDeConclusao(
  relatorios: Relatorio[] | undefined,
  aoVerPdf: (relatorio: Relatorio) => void,
) {
  const emGeracao = useRef<Set<number>>(new Set())
  const verPdf = useRef(aoVerPdf)
  useEffect(() => {
    verPdf.current = aoVerPdf
  }, [aoVerPdf])

  useEffect(() => {
    if (!relatorios) return
    for (const relatorio of relatorios) {
      if (!emGeracao.current.has(relatorio.id)) continue
      const tipo = ROTULO_TIPO_RELATORIO[relatorio.type]
      if (relatorio.status === 'READY') {
        toast.success('Relatório pronto', {
          description: tipo,
          action: { label: 'Ver PDF', onClick: () => verPdf.current(relatorio) },
        })
      } else if (relatorio.status === 'FAILED') {
        toast.error('Relatório não gerado', {
          description: relatorio.failureCode
            ? MOTIVO_FALHA_RELATORIO[relatorio.failureCode].texto
            : tipo,
        })
      }
    }
    emGeracao.current = new Set(
      relatorios.filter((r) => r.status === 'GENERATING').map((r) => r.id),
    )
  }, [relatorios])
}
