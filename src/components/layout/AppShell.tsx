import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { LogOut, Menu, Settings, UserRound } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { aplicarPreferencias, carregarPreferencias } from '@/features/configuracoes/preferencias'
import { Sidebar } from './Sidebar'
import { itemDaRota } from './navegacao'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const CHAVE_RECOLHIDA = 'safraLogic_sidebar_recolhida'

const PAPEIS: Record<string, string> = {
  AGRONOMO: 'Agrônomo',
  DEV: 'Desenvolvedor',
}

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  const primeira = partes[0]?.[0] ?? ''
  const ultima = partes.length > 1 ? (partes.at(-1)?.[0] ?? '') : ''
  return (primeira + ultima).toUpperCase()
}

export function AppShell() {
  const { user, signOut } = useAuth()
  const { pathname } = useLocation()

  const [recolhida, setRecolhida] = useState(() => {
    // autoCollapseSidebar força recolhida sempre — senão, respeita o último toggle manual.
    if (carregarPreferencias().autoCollapseSidebar) return true
    return localStorage.getItem(CHAVE_RECOLHIDA) === '1'
  })
  const [gavetaAberta, setGavetaAberta] = useState(false)

  useEffect(() => {
    localStorage.setItem(CHAVE_RECOLHIDA, recolhida ? '1' : '0')
  }, [recolhida])

  // Reaplica as preferências de UI a cada carregamento do shell (F5, primeiro load).
  useEffect(() => {
    aplicarPreferencias(carregarPreferencias())
  }, [])

  // Trocar de rota fecha a gaveta do mobile — senão ela cobre a tela que abriu.
  useEffect(() => {
    setGavetaAberta(false)
  }, [pathname])

  const atual = itemDaRota(pathname)
  const nome = user?.name || 'Usuário'
  const papel = PAPEIS[user?.role ?? ''] ?? user?.role ?? ''

  return (
    <div className="bg-background flex h-screen overflow-hidden">
      {/* Desktop */}
      <div className="hidden lg:block">
        <Sidebar recolhida={recolhida} aoAlternar={() => setRecolhida((v) => !v)} />
      </div>

      {/* Mobile: gaveta */}
      <AnimatePresence>
        {gavetaAberta && (
          <>
            <motion.div
              key="fundo"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setGavetaAberta(false)}
              className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
              aria-hidden
            />
            <motion.div
              key="gaveta"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              className="fixed inset-y-0 left-0 z-50 lg:hidden"
            >
              <Sidebar
                recolhida={false}
                aoAlternar={() => setGavetaAberta(false)}
                aoNavegar={() => setGavetaAberta(false)}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-border bg-card/80 flex h-16 shrink-0 items-center gap-4 border-b px-4 backdrop-blur-md sm:px-6">
          <button
            type="button"
            onClick={() => setGavetaAberta(true)}
            aria-label="Abrir menu"
            className="hover:bg-muted -ml-1 rounded-lg p-2 transition-colors lg:hidden"
          >
            <Menu className="size-5" aria-hidden />
          </button>

          <div className="min-w-0 flex-1">
            {atual && (
              <>
                <p className="chrome-modulo text-muted-foreground truncate text-xs">
                  {atual.modulo}
                </p>
                <h1 className="truncate text-sm font-semibold">{atual.rotulo}</h1>
              </>
            )}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger className="hover:bg-muted focus-visible:ring-ring flex items-center gap-2.5 rounded-lg py-1.5 pr-2 pl-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none">
              <span className="bg-primary text-primary-foreground grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold">
                {iniciais(nome)}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block max-w-40 truncate text-sm font-medium">
                  {nome}
                </span>
                {papel && (
                  <span className="text-muted-foreground block text-xs">{papel}</span>
                )}
              </span>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
              <DropdownMenuLabel>
                <span className="block truncate text-sm font-medium">{nome}</span>
                {user?.email && (
                  <span className="text-muted-foreground block truncate text-xs">
                    {user.email}
                  </span>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/perfil">
                  <UserRound aria-hidden />
                  Meu perfil
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/configuracoes">
                  <Settings aria-hidden />
                  Configurações
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => void signOut()}
                className="text-destructive-strong focus:bg-destructive-subtle data-[highlighted]:bg-destructive-subtle"
              >
                <LogOut className="text-destructive-strong!" aria-hidden />
                Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        {/*
          relative: faz do main o bloco de contenção dos elementos absolutos da página
          (como os textos sr-only). Sem ele, eles se posicionam pela página inteira, o
          documento cresce além do h-screen e aparece uma segunda rolagem na janela.
        */}
        <main className="relative flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
