import type { MouseEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Check, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

/*
 * Antipadrão 26: botão com texto tem forma de botão (secondary). Linha de tabela repete as ações
 * em todas as linhas, e 2 a 4 botões com borda por linha pesam demais; por isso, da tabela (md+) em
 * diante, a ação vira botão só de ícone, quadrado, com o nome no aria-label e na dica. No celular
 * (cartão, com espaço), o texto aparece, em grade de 2 colunas de largura igual (antipadrão 27).
 */
const ACAO_DA_LINHA = 'md:size-9 md:px-0 max-lg:md:size-11 [&_svg]:md:size-4'
const DESTRUTIVA =
  'text-destructive-strong border-destructive/40 hover:bg-destructive-subtle hover:text-destructive-strong'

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
 * atrás dele. Cada ação é um botão com forma (secondary): texto no celular, ícone com dica e
 * nome lido na tabela. Excluir vem por último, em vermelho, e a confirmação continua na janela.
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
    <TooltipProvider>
      {/* Celular: grade de 2 colunas iguais, embaixo do cartão. Tabela: ícones lado a lado à direita. */}
      <div className="grid grid-cols-2 gap-2 md:flex md:flex-nowrap md:items-center md:justify-end md:gap-1">
        {extras.map(({ rotulo, aoSelecionar, icone: Icone = Check }) => (
          <AcaoDaLinha
            key={rotulo}
            rotulo={rotulo}
            nomeLido={`${rotulo}: ${descricao}`}
            icone={Icone}
            aoSelecionar={so(aoSelecionar)}
          />
        ))}
        {aoEditar && (
          <AcaoDaLinha
            rotulo="Editar"
            nomeLido={`Editar ${descricao}`}
            icone={Pencil}
            aoSelecionar={so(aoEditar)}
          />
        )}
        {aoExcluir && (
          <AcaoDaLinha
            rotulo="Excluir"
            nomeLido={`Excluir ${descricao}`}
            icone={Trash2}
            aoSelecionar={so(aoExcluir)}
            className={DESTRUTIVA}
          />
        )}
      </div>
    </TooltipProvider>
  )
}

interface AcaoDaLinhaProps {
  readonly rotulo: string
  readonly nomeLido: string
  readonly icone: LucideIcon
  readonly aoSelecionar: (e: MouseEvent) => void
  readonly className?: string
}

/** Um botão da linha: texto no celular, só o ícone (com dica) a partir da tabela. */
function AcaoDaLinha({
  rotulo,
  nomeLido,
  icone: Icone,
  aoSelecionar,
  className,
}: AcaoDaLinhaProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          onClick={aoSelecionar}
          aria-label={nomeLido}
          className={cn(ACAO_DA_LINHA, className)}
        >
          <Icone aria-hidden />
          <span className="md:sr-only">{rotulo}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent className="max-md:hidden">{rotulo}</TooltipContent>
    </Tooltip>
  )
}
