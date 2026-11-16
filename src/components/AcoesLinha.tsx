import type { MouseEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Check, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/*
 * O botão da linha é só texto e fica centrado na altura dela. No hover ele vira branco (bg-card),
 * para se destacar do fundo da linha (que já escurece no hover); com o mesmo cinza, ele virava um
 * bloco próprio, mais alto que a linha. Sem margem negativa à direita: o botão acaba onde o recuo da
 * linha manda, dentro do fundo. No celular o 1º botão recua -12 px para o texto alinhar com o nome.
 */
const ACAO_DA_LINHA =
  'hover:bg-card max-lg:h-11 max-md:first:-ml-3 max-md:first:focus-visible:outline-offset-(--ring-inset)'
const DESTRUTIVA =
  'text-destructive-strong hover:bg-destructive-subtle hover:text-destructive-strong ml-1'

interface AcaoExtra {
  rotulo: string
  aoSelecionar: () => void
  icone?: LucideIcon
}

interface AcoesLinhaProps {
  readonly aoEditar?: () => void
  readonly aoExcluir?: () => void
  /** Ação extra opcional, a primeira da linha (ex.: finalizar operação, baixar PDF). */
  readonly acaoExtra?: AcaoExtra
  /** Mais de uma ação extra, na ordem (ex.: baixar e gerar diagnóstico do laudo). */
  readonly acoesExtras?: readonly AcaoExtra[]
  /** Nome do registro: completa o nome lido de cada botão ("Editar Talhão 01"). */
  readonly descricao: string
}

/**
 * Ações da linha, escritas e à vista. O menu de três pontos saiu (Carlos,
 * 16/11/2026: "odeio aquilo"): quem não conhece o sistema não adivinha o que mora
 * atrás dele. Para não encher a tabela, cada botão é só texto, sem fundo; Excluir
 * vem por último, em vermelho e afastado, e a confirmação continua na janela.
 *
 * Editar/Excluir só aparecem se a tela passar o handler: análise de solo, por
 * exemplo, não tem edição (o backend não expõe isso).
 */
export function AcoesLinha({
  aoEditar,
  aoExcluir,
  acaoExtra,
  acoesExtras = [],
  descricao,
}: AcoesLinhaProps) {
  const extras = acaoExtra ? [acaoExtra, ...acoesExtras] : acoesExtras
  // O clique no botão não pode abrir a linha, que também é clicável.
  const so = (acao: () => void) => (e: MouseEvent) => {
    e.stopPropagation()
    acao()
  }

  return (
    // Lado a lado à direita na tabela (a coluna cresce até caber); no celular, embaixo do cartão, à esquerda.
    <div className="flex flex-wrap items-center gap-1 md:flex-nowrap md:justify-end">
      {extras.map(({ rotulo, aoSelecionar, icone: Icone = Check }) => (
        <Button
          key={rotulo}
          variant="ghost"
          size="sm"
          onClick={so(aoSelecionar)}
          aria-label={`${rotulo}: ${descricao}`}
          className={ACAO_DA_LINHA}
        >
          <Icone aria-hidden />
          {rotulo}
        </Button>
      ))}
      {aoEditar && (
        <Button
          variant="ghost"
          size="sm"
          onClick={so(aoEditar)}
          aria-label={`Editar ${descricao}`}
          className={ACAO_DA_LINHA}
        >
          <Pencil aria-hidden />
          Editar
        </Button>
      )}
      {aoExcluir && (
        <Button
          variant="ghost"
          size="sm"
          onClick={so(aoExcluir)}
          aria-label={`Excluir ${descricao}`}
          className={cn(ACAO_DA_LINHA, DESTRUTIVA)}
        >
          <Trash2 aria-hidden />
          Excluir
        </Button>
      )}
    </div>
  )
}
