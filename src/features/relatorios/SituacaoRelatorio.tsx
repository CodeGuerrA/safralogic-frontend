import { LoaderCircle } from 'lucide-react'
import {
  MOTIVO_FALHA_RELATORIO,
  ROTULO_SITUACAO_RELATORIO,
} from '@/features/relatorios/data/relatorios'
import type { RelatorioNaTela } from '@/features/relatorios/useReferenciasDosRelatorios'
import { Badge } from '@/components/ui/badge'

/** A situação do relatório em selo; a falha traz o motivo ao lado. */
export function SituacaoRelatorio({
  relatorio,
}: {
  readonly relatorio: RelatorioNaTela
}) {
  const rotulo = ROTULO_SITUACAO_RELATORIO[relatorio.status]
  if (relatorio.status === 'READY') return <Badge variant="success">{rotulo}</Badge>
  if (relatorio.status === 'GENERATING') {
    return (
      <Badge variant="warning">
        <LoaderCircle className="size-3.5 motion-safe:animate-spin" aria-hidden />
        {rotulo}
      </Badge>
    )
  }
  return (
    <span className="flex flex-col items-start gap-1">
      <Badge variant="destructive">{rotulo}</Badge>
      {relatorio.failureCode && (
        <span className="text-muted-foreground text-xs">
          {MOTIVO_FALHA_RELATORIO[relatorio.failureCode].texto}
        </span>
      )}
    </span>
  )
}
