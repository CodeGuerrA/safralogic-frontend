import type { LucideIcon } from 'lucide-react'
import { Check, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface AcaoExtra {
  rotulo: string
  aoSelecionar: () => void
  icone?: LucideIcon
}

interface AcoesLinhaProps {
  readonly aoEditar?: () => void
  readonly aoExcluir?: () => void
  /** Ação extra opcional no topo do menu (ex.: finalizar operação, baixar PDF). */
  readonly acaoExtra?: AcaoExtra
  /** Mais de uma ação extra, na ordem do menu (ex.: baixar e gerar diagnóstico do laudo). */
  readonly acoesExtras?: readonly AcaoExtra[]
  /** Nome do registro — entra no rótulo acessível do gatilho. */
  readonly descricao: string
}

/**
 * Menu de ações da linha.
 *
 * O sistema anterior tinha uma coluna "Ações" com botões soltos em cada
 * linha, o que enche a tabela de ruído visual em telas com muitos registros.
 * Aqui vira um menu discreto, e as ações destrutivas ficam separadas por
 * divisor — clicar em excluir por engano é o erro clássico de tabela.
 *
 * Editar/Excluir só aparecem se a tela passar o handler — análise de solo,
 * por exemplo, não tem edição (o backend não expõe isso), e mostrar um
 * "Editar" que não faz nada é pior do que não mostrar.
 */
export function AcoesLinha({
  aoEditar,
  aoExcluir,
  acaoExtra,
  acoesExtras = [],
  descricao,
}: AcoesLinhaProps) {
  const extras = acaoExtra ? [acaoExtra, ...acoesExtras] : acoesExtras

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Ações de ${descricao}`}
        onClick={(e) => e.stopPropagation()}
        className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring grid size-10 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none max-lg:size-11"
      >
        <MoreHorizontal className="size-5" aria-hidden />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        {extras.length > 0 && (
          <>
            {extras.map(({ rotulo, aoSelecionar, icone: Icone = Check }) => (
              <DropdownMenuItem key={rotulo} onSelect={aoSelecionar}>
                <Icone aria-hidden />
                {rotulo}
              </DropdownMenuItem>
            ))}
            {(aoEditar || aoExcluir) && <DropdownMenuSeparator />}
          </>
        )}
        {aoEditar && (
          <>
            <DropdownMenuItem onSelect={aoEditar}>
              <Pencil aria-hidden />
              Editar
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        {aoExcluir && (
          <DropdownMenuItem
            onSelect={aoExcluir}
            className="text-destructive-strong focus:bg-destructive-subtle data-[highlighted]:bg-destructive-subtle"
          >
            <Trash2 className="text-destructive-strong!" aria-hidden />
            Excluir
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
