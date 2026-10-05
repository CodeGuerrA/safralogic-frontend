import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BookOpen,
  CalendarDays,
  FileText,
  LandPlot,
  Leaf,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Users,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

interface Item {
  rota: string
  rotulo: string
  icone: LucideIcon
}

const GRUPOS: { titulo?: string; itens: Item[] }[] = [
  { itens: [{ rota: 'painel', rotulo: 'Agendamento', icone: CalendarDays }] },
  {
    titulo: 'Cadastros',
    itens: [
      { rota: 'lista', rotulo: 'Produtores', icone: Users },
      { rota: 'fazendas', rotulo: 'Fazendas', icone: Warehouse },
      { rota: 'ficha', rotulo: 'Talhões', icone: LandPlot },
    ],
  },
  {
    titulo: 'Conhecimento',
    itens: [
      { rota: 'biblioteca', rotulo: 'Biblioteca agrícola', icone: BookOpen },
      { rota: 'documento', rotulo: 'Documentação e relatórios', icone: FileText },
    ],
  },
]

const CHAVE_RECOLHIDO = 'safraLogic_prototipo_menu_recolhido'

function Navegacao({ recolhido = false }: { readonly recolhido?: boolean }) {
  return (
    <div className="space-y-5">
      {GRUPOS.map((grupo, i) => (
        <div key={grupo.titulo ?? i} className="space-y-1">
          {grupo.titulo &&
            (recolhido ? (
              <hr className="border-border mx-3 mb-2" />
            ) : (
              <p className="text-legenda text-muted-foreground px-3 pb-1 font-medium">
                {grupo.titulo}
              </p>
            ))}
          <ul className="space-y-0.5">
            {grupo.itens.map(({ rota, rotulo, icone: Icone }) => {
              const link = (
                <NavLink
                  to={`/prototipo/${rota}`}
                  aria-label={recolhido ? rotulo : undefined}
                  className={({ isActive }) =>
                    cn(
                      'text-corpo rounded-controle flex h-10 items-center gap-3 px-3 font-medium transition-colors',
                      recolhido && 'justify-center px-0',
                      isActive
                        ? 'bg-card text-foreground ring-border shadow-xs ring-1'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icone
                        className={cn('size-5 shrink-0', isActive && 'text-primary')}
                        aria-hidden
                      />
                      {!recolhido && <span className="truncate">{rotulo}</span>}
                    </>
                  )}
                </NavLink>
              )
              return (
                <li key={rota}>
                  {recolhido ? (
                    <Tooltip>
                      <TooltipTrigger asChild>{link}</TooltipTrigger>
                      <TooltipContent side="right" data-identidade="nova">
                        {rotulo}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    link
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}

function Marca({ recolhido = false }: { readonly recolhido?: boolean }) {
  return (
    <div
      className={cn(
        'flex h-14 items-center gap-2.5 px-3',
        recolhido && 'justify-center px-0',
      )}
    >
      <span className="bg-primary text-primary-foreground grid size-8 shrink-0 place-items-center rounded-[0.6rem]">
        <Leaf className="size-4.5" aria-hidden />
      </span>
      {!recolhido && <span className="text-destaque font-semibold">SafraLogic</span>}
    </div>
  )
}

function Usuario({ recolhido = false }: { readonly recolhido?: boolean }) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 px-3 py-2',
        recolhido && 'justify-center px-0',
      )}
    >
      <span
        className="bg-muted text-foreground text-meta grid size-9 shrink-0 place-items-center rounded-full font-semibold"
        aria-hidden
      >
        GR
      </span>
      {recolhido && <span className="sr-only">Guilherme Rubatto, agrônomo</span>}
      {!recolhido && (
        <span className="min-w-0">
          <span className="text-corpo block truncate font-medium">Guilherme Rubatto</span>
          <span className="text-meta text-muted-foreground block">Agrônomo</span>
        </span>
      )}
    </div>
  )
}

export function ShellPrototipo() {
  const [recolhido, setRecolhido] = useState(() => {
    try {
      return localStorage.getItem(CHAVE_RECOLHIDO) === '1'
    } catch {
      return false
    }
  })
  const [gavetaAberta, setGavetaAberta] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    localStorage.setItem(CHAVE_RECOLHIDO, recolhido ? '1' : '0')
  }, [recolhido])

  useEffect(() => {
    setGavetaAberta(false)
  }, [pathname])

  return (
    <TooltipProvider>
      <Sheet open={gavetaAberta} onOpenChange={setGavetaAberta}>
        <div className="bg-background flex h-full">
          <aside
            className={cn(
              'bg-sidebar border-sidebar-border hidden shrink-0 flex-col border-r transition-[width] duration-200 lg:flex',
              recolhido ? 'w-[4.5rem] px-2' : 'w-72 px-3',
            )}
          >
            <Marca recolhido={recolhido} />
            <nav aria-label="Navegação principal" className="flex-1 overflow-y-auto py-3">
              <Navegacao recolhido={recolhido} />
            </nav>
            <div className="border-sidebar-border space-y-1 border-t py-3">
              <Usuario recolhido={recolhido} />
              <button
                type="button"
                onClick={() => setRecolhido((v) => !v)}
                aria-label={recolhido ? 'Expandir menu' : 'Recolher menu'}
                className={cn(
                  'text-muted-foreground hover:bg-muted hover:text-foreground text-corpo rounded-controle flex h-10 w-full items-center gap-3 px-3',
                  recolhido && 'justify-center px-0',
                )}
              >
                {recolhido ? (
                  <PanelLeftOpen className="size-5" aria-hidden />
                ) : (
                  <PanelLeftClose className="size-5" aria-hidden />
                )}
                {!recolhido && 'Recolher menu'}
              </button>
            </div>
          </aside>

          <SheetContent
            lado="esquerda"
            data-identidade="nova"
            className="bg-sidebar px-3"
          >
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">
              Navegação principal do SafraLogic
            </SheetDescription>
            <Marca />
            <nav aria-label="Navegação principal" className="flex-1 overflow-y-auto py-3">
              <Navegacao />
            </nav>
            <div className="border-sidebar-border border-t py-3">
              <Usuario />
            </div>
          </SheetContent>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="border-border bg-background/85 flex h-14 shrink-0 items-center gap-2 border-b px-4 backdrop-blur-md sm:px-6">
              {/* SheetTrigger, não botão solto: o Radix só devolve o foco ao próprio gatilho. */}
              <SheetTrigger
                aria-label="Abrir menu"
                className="hover:bg-muted -ml-2 grid size-11 place-items-center rounded-full lg:hidden"
              >
                <Menu className="size-5" aria-hidden />
              </SheetTrigger>
              <span className="text-destaque font-semibold lg:hidden">SafraLogic</span>
              <button
                type="button"
                className="text-corpo hover:bg-muted rounded-botao border-border ml-auto inline-flex h-10 items-center gap-2 border px-3.5 font-medium sm:px-4"
              >
                <Sparkles className="text-primary size-4" aria-hidden />
                Assistente
              </button>
            </header>
            <main className="relative min-h-0 flex-1 overflow-y-auto">
              <Outlet />
            </main>
          </div>
        </div>
      </Sheet>
    </TooltipProvider>
  )
}
