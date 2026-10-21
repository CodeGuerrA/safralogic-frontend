import { NavLink, useMatch } from 'react-router-dom'
import { Leaf, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { GRUPOS, type ItemNav } from './navegacao'
import { cn } from '@/lib/utils'

interface NavegacaoProps {
  readonly recolhida?: boolean
  /** Na gaveta do celular, escolher um item fecha a gaveta. */
  readonly aoNavegar?: () => void
}

function ItemMenu({
  item: { rota, rotulo, icone: Icone },
  recolhida,
  aoNavegar,
}: NavegacaoProps & { readonly item: ItemNav }) {
  /*
   * Ativo calculado aqui, e não pelo className em função do NavLink: recolhido, o
   * link fica dentro do TooltipTrigger asChild, e o Slot do Radix junta classes como
   * texto. A função virava a string do próprio código e cada item ganhava a sombra
   * do ativo. Mesmo critério do NavLink (end: false): /produtores/1 ativa Produtores.
   */
  const ativo = useMatch({ path: rota, end: false }) !== null

  const link = (
    <NavLink
      to={rota}
      onClick={aoNavegar}
      // Recolhido, o ícone é tudo que aparece: o nome vai no aria-label
      // para o leitor de tela e na dica para quem enxerga.
      aria-label={recolhida ? rotulo : undefined}
      className={cn(
        'text-corpo rounded-controle flex h-10 items-center gap-3 px-3 font-medium transition-colors',
        recolhida && 'justify-center px-0',
        ativo
          ? 'bg-sidebar-selecionado text-sidebar-foreground'
          : 'text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground',
      )}
    >
      <Icone
        className={cn('size-5 shrink-0', ativo && 'text-sidebar-active')}
        aria-hidden
      />
      {!recolhida && <span className="truncate">{rotulo}</span>}
    </NavLink>
  )

  if (!recolhida) return link
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{rotulo}</TooltipContent>
    </Tooltip>
  )
}

export function Navegacao({ recolhida = false, aoNavegar }: NavegacaoProps) {
  return (
    <div className="space-y-5">
      {GRUPOS.map((grupo, i) => (
        <div key={grupo.titulo ?? i} className="space-y-1">
          {grupo.titulo &&
            (recolhida ? (
              <hr className="border-sidebar-border mx-3 mb-2" />
            ) : (
              <>
                <hr className="border-sidebar-border mx-3 mb-4" />
                <p className="text-legenda text-sidebar-muted px-3 pb-1 font-medium">
                  {grupo.titulo}
                </p>
              </>
            ))}
          <ul className="space-y-0.5">
            {grupo.itens.map((item) => (
              <li key={item.rota}>
                <ItemMenu item={item} recolhida={recolhida} aoNavegar={aoNavegar} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

export function Marca({ recolhida = false }: { readonly recolhida?: boolean }) {
  return (
    <div
      className={cn(
        'flex h-16 items-center gap-2.5 px-3',
        recolhida && 'justify-center px-0',
      )}
    >
      <span className="bg-sidebar-selecionado text-sidebar-active rounded-controle grid size-8 shrink-0 place-items-center">
        <Leaf className="size-4.5" aria-hidden />
      </span>
      {!recolhida && (
        <span className="text-destaque text-sidebar-foreground font-semibold">
          SafraLogic
        </span>
      )}
    </div>
  )
}

interface SidebarProps {
  readonly recolhida: boolean
  readonly aoAlternar: () => void
}

export function Sidebar({ recolhida, aoAlternar }: SidebarProps) {
  return (
    <aside
      className={cn(
        'bg-sidebar moldura flex h-full flex-col transition-[width] duration-200',
        recolhida ? 'w-[4.5rem] px-2' : 'w-72 px-3',
      )}
    >
      <Marca recolhida={recolhida} />
      <nav aria-label="Navegação principal" className="flex-1 overflow-y-auto py-3">
        <Navegacao recolhida={recolhida} />
      </nav>
      <div className="border-sidebar-border border-t py-3">
        <button
          type="button"
          onClick={aoAlternar}
          aria-label={recolhida ? 'Expandir menu' : 'Recolher menu'}
          className={cn(
            'text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground text-corpo rounded-controle flex h-10 w-full items-center gap-3 px-3 transition-colors',
            recolhida && 'justify-center px-0',
          )}
        >
          {recolhida ? (
            <PanelLeftOpen className="size-5 shrink-0" aria-hidden />
          ) : (
            <PanelLeftClose className="size-5 shrink-0" aria-hidden />
          )}
          {!recolhida && <span className="truncate">Recolher menu</span>}
        </button>
      </div>
    </aside>
  )
}
