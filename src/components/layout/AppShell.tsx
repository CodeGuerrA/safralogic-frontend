import { useEffect, useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { LogOut, Menu, Settings, Sparkles, UserRound } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import {
  aplicarPreferencias,
  carregarPreferencias,
} from '@/features/configuracoes/preferencias'
import { useAssistente } from '@/features/assistente/useAssistente'
import { useAcoesAssistente } from '@/features/assistente/useAcoesAssistente'
import { ID_BOTAO_ASSISTENTE } from '@/features/assistente/assistente-context'
import { Marca, Navegacao, Sidebar } from './Sidebar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { TooltipProvider } from '@/components/ui/tooltip'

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

/*
 * No cabeçalho, e não flutuando no canto: o botão redondo fixo cobria o último
 * controle de 5 telas mesmo no fim da rolagem (relatório "antes" do UI-02).
 */
function BotaoAssistente() {
  const { aberto, naoLidas } = useAssistente()
  const { abrir, fechar } = useAcoesAssistente()

  return (
    <button
      type="button"
      id={ID_BOTAO_ASSISTENTE}
      onClick={aberto ? fechar : abrir}
      aria-expanded={aberto}
      className="text-corpo hover:bg-sidebar-hover rounded-botao border-sidebar-border relative inline-flex h-10 min-w-10 items-center justify-center gap-2 border px-3 font-medium transition-colors max-lg:h-11 max-lg:min-w-11 sm:px-4"
    >
      <Sparkles className="text-sidebar-active size-4" aria-hidden />
      <span className="sr-only sm:not-sr-only">Assistente</span>
      {naoLidas > 0 && (
        <span className="bg-destructive text-destructive-foreground text-legenda absolute -top-1.5 -right-1.5 grid min-w-5 place-items-center rounded-full px-1 font-semibold">
          {naoLidas > 9 ? '9+' : naoLidas}
          <span className="sr-only"> não lidas</span>
        </span>
      )}
    </button>
  )
}

export function AppShell() {
  const { user, signOut } = useAuth()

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

  const nome = user?.name || 'Usuário'
  const papel = PAPEIS[user?.role ?? ''] ?? user?.role ?? ''

  return (
    <TooltipProvider>
      <Sheet open={gavetaAberta} onOpenChange={setGavetaAberta}>
        <div className="bg-sidebar flex h-screen overflow-hidden">
          <div className="hidden shrink-0 lg:block">
            <Sidebar recolhida={recolhida} aoAlternar={() => setRecolhida((v) => !v)} />
          </div>

          {/* Celular e tablet: gaveta. Esc, toque fora e foco preso vêm do Radix. */}
          <SheetContent
            lado="esquerda"
            className="bg-sidebar text-sidebar-foreground moldura px-3 lg:hidden"
          >
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">
              Navegação principal do SafraLogic
            </SheetDescription>
            <Marca />
            <nav aria-label="Navegação principal" className="flex-1 overflow-y-auto py-3">
              <Navegacao aoNavegar={() => setGavetaAberta(false)} />
            </nav>
          </SheetContent>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="bg-sidebar text-sidebar-foreground moldura flex h-16 shrink-0 items-center gap-2 px-4 sm:gap-3 sm:px-6">
              {/* SheetTrigger, não botão solto: o Radix só devolve o foco ao próprio gatilho. */}
              <SheetTrigger
                aria-label="Abrir menu"
                className="hover:bg-sidebar-hover -ml-2 grid size-11 shrink-0 place-items-center rounded-full transition-colors lg:hidden"
              >
                <Menu className="size-5" aria-hidden />
              </SheetTrigger>

              <span className="text-destaque min-w-0 flex-1 truncate font-semibold lg:invisible">
                SafraLogic
              </span>

              <BotaoAssistente />

              <button
                type="button"
                onClick={() => void signOut()}
                className="text-corpo hover:bg-sidebar-hover rounded-botao border-sidebar-border hidden h-10 items-center gap-2 border px-4 font-medium transition-colors max-lg:h-11 sm:inline-flex"
              >
                <LogOut className="size-4" aria-hidden />
                Sair
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger className="hover:bg-sidebar-hover rounded-botao flex items-center gap-2.5 py-1 pr-1 pl-1 transition-colors focus-visible:ring-2 focus-visible:outline-none sm:pr-3">
                  <span className="bg-sidebar-selecionado text-sidebar-foreground text-meta grid size-9 shrink-0 place-items-center rounded-full font-semibold">
                    {iniciais(nome)}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="text-corpo block max-w-40 truncate font-medium">
                      {nome}
                    </span>
                    {papel && (
                      <span className="text-meta text-sidebar-muted block">{papel}</span>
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
            <main className="bg-background lg:rounded-tl-modal relative flex-1 overflow-y-auto p-4 sm:p-6">
              <Outlet />
            </main>
          </div>
        </div>
      </Sheet>
    </TooltipProvider>
  )
}
