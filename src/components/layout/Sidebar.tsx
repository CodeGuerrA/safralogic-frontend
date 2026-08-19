import { NavLink } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Leaf, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { NAVEGACAO } from './navegacao'
import { cn } from '@/lib/utils'

interface SidebarProps {
  readonly recolhida: boolean
  readonly aoAlternar: () => void
  /** No mobile a sidebar vira gaveta; aqui ela é fechada ao navegar. */
  readonly aoNavegar?: () => void
}

export function Sidebar({ recolhida, aoAlternar, aoNavegar }: SidebarProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className={cn(
        'bg-sidebar flex h-full flex-col border-r border-white/5 transition-[width] duration-300',
        recolhida ? 'w-[76px]' : 'w-[280px]',
      )}
    >
      <div className="flex h-16 items-center gap-3 px-4">
        <span className="bg-primary/15 ring-primary/25 grid size-9 shrink-0 place-items-center rounded-xl ring-1">
          <Leaf className="text-primary-light size-5" aria-hidden />
        </span>
        <AnimatePresence initial={false}>
          {!recolhida && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-sidebar-foreground truncate text-lg font-semibold tracking-tight"
            >
              SafraLogic
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <ul className="flex-1 space-y-1 overflow-x-hidden overflow-y-auto px-3 py-4">
        {NAVEGACAO.filter((item) => !item.foraDoMenu).map(({ rota, rotulo, icone: Icone }) => (
          <li key={rota}>
            <NavLink
              to={rota}
              onClick={aoNavegar}
              title={recolhida ? rotulo : undefined}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                  isActive
                    ? 'text-white'
                    : 'text-sidebar-muted hover:bg-white/5 hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {/*
                    Indicador ativo como elemento único que desliza entre os
                    itens (layoutId), em vez de aparecer e sumir. É o movimento
                    que informa de onde a seleção veio.
                  */}
                  {isActive && (
                    <motion.span
                      layoutId="nav-ativo"
                      className="bg-primary/15 ring-primary/30 absolute inset-0 rounded-lg ring-1"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <Icone
                    className={cn(
                      'relative size-5 shrink-0',
                      isActive && 'text-primary-light',
                    )}
                    aria-hidden
                  />
                  {!recolhida && (
                    <span className="relative truncate font-medium">{rotulo}</span>
                  )}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="border-t border-white/5 p-3">
        <button
          type="button"
          onClick={aoAlternar}
          aria-label={recolhida ? 'Expandir menu' : 'Recolher menu'}
          className="text-sidebar-muted flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-white/5 hover:text-white"
        >
          {recolhida ? (
            <PanelLeftOpen className="size-5 shrink-0" aria-hidden />
          ) : (
            <PanelLeftClose className="size-5 shrink-0" aria-hidden />
          )}
          {!recolhida && <span className="truncate">Recolher menu</span>}
        </button>
      </div>
    </nav>
  )
}
