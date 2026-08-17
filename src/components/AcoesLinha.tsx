import { Check, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface AcoesLinhaProps {
  aoEditar?: () => void
  aoExcluir?: () => void
  /** Ação extra opcional (ex.: finalizar operação) — some pra quem não precisa. */
  aoFinalizar?: () => void
  rotuloFinalizar?: string
  /** Nome do registro — entra no rótulo acessível do gatilho. */
  descricao: string
}

/**
 * Menu de ações da linha.
 *
 * O sistema anterior tinha uma coluna "Ações" com botões soltos em cada
 * linha, o que enche a tabela de ruído visual em telas com muitos registros.
 * Aqui vira um menu discreto, e as ações destrutivas ficam separadas por
 * divisor — clicar em excluir por engano é o erro clássico de tabela.
 */
export function AcoesLinha({
  aoEditar,
  aoExcluir,
  aoFinalizar,
  rotuloFinalizar = 'Finalizar',
  descricao,
}: AcoesLinhaProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Ações de ${descricao}`}
        onClick={(e) => e.stopPropagation()}
        className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring grid size-8 place-items-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:outline-none"
      >
        <MoreHorizontal className="size-4" aria-hidden />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        {aoFinalizar && (
          <>
            <DropdownMenuItem onSelect={() => aoFinalizar()}>
              <Check aria-hidden />
              {rotuloFinalizar}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem onSelect={() => aoEditar?.()}>
          <Pencil aria-hidden />
          Editar
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => aoExcluir?.()}
          className="text-destructive-strong focus:bg-destructive-subtle data-[highlighted]:bg-destructive-subtle"
        >
          <Trash2 className="text-destructive-strong!" aria-hidden />
          Excluir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
