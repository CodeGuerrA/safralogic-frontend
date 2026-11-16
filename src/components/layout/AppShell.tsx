import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { KeyRound, LogOut, Menu, MessageCircle, UserRound } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { useAssistente } from '@/features/assistente/useAssistente'
import { useAcoesAssistente } from '@/features/assistente/useAcoesAssistente'
import { ATRIBUTO_BOTAO_ASSISTENTE } from '@/features/assistente/assistente-context'
import { BotaoAlertas } from '@/features/alertas/BotaoAlertas'
import { TrocarSenhaDialog } from '@/features/perfil/TrocarSenhaDialog'
import { Marca, Navegacao, ROTA_INICIAL, Sidebar } from './Sidebar'
import { MarcaSafraLogic } from './MarcaSafraLogic'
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
import { cn } from '@/lib/utils'

const PAPEIS: Record<string, string> = {
  AGRONOMO: 'Agrônomo',
  DEV: 'Desenvolvedor',
}

const APERTO =
  'transition-transform duration-[120ms] ease-[cubic-bezier(0.23,1,0.32,1)] select-none active:scale-[0.97]'

/** Iniciais por grafema (um emoji ou letra acentuada não vira meio caractere). */
function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  const primeiraLetra = (palavra: string) => Array.from(palavra)[0] ?? ''
  const primeira = primeiraLetra(partes[0] ?? '')
  const ultima = partes.length > 1 ? primeiraLetra(partes.at(-1) ?? '') : ''
  return (primeira + ultima).toUpperCase()
}

function ContagemNaoLidas({
  naoLidas,
  className,
}: {
  readonly naoLidas: number
  readonly className?: string
}) {
  if (naoLidas === 0) return null
  return (
    // Redondo inteiro só aqui: é bolinha de contagem, não botão (antipadrão 23).
    <span
      className={cn(
        'bg-destructive text-destructive-foreground text-legenda grid min-w-5 place-items-center rounded-full px-1 font-semibold tabular-nums',
        className,
      )}
    >
      {naoLidas > 9 ? '9+' : naoLidas}
      <span className="sr-only"> não lidas</span>
    </span>
  )
}

/*
 * O assistente tem lugar fixo, com nome, e não flutua: o botão redondo no canto cobria
 * o último controle de 5 telas (relatório "antes" do UI-02), e solto no alto da página
 * ele parecia sobra. Fica no tópico "Dia a dia" do menu verde (e da gaveta do celular),
 * como o Notion AI na barra lateral; no celular, também o ícone no cabeçalho, de atalho.
 * Ícone de conversa, que é o que ele faz; o brilho (Sparkles) era o selo genérico de IA.
 */
function BotaoAssistente({
  onde,
  aoAbrir,
}: {
  readonly onde: 'lateral' | 'topo'
  /** Na gaveta do celular, abrir a conversa fecha a gaveta antes. */
  readonly aoAbrir?: () => void
}) {
  const { aberto, naoLidas } = useAssistente()
  const { abrir, fechar } = useAcoesAssistente()
  const lateral = onde === 'lateral'

  return (
    <button
      type="button"
      {...{ [ATRIBUTO_BOTAO_ASSISTENTE]: '' }}
      onClick={() => {
        if (aberto) return fechar()
        aoAbrir?.()
        abrir()
      }}
      aria-expanded={aberto}
      className={cn(
        'text-corpo relative flex h-11 items-center font-medium',
        lateral
          ? cn(
              'rounded-controle w-full gap-3 px-3',
              // Aberto, fica com a placa de selecionado do menu, sem copiar o item da página.
              aberto
                ? 'bg-sidebar-selecionado text-sidebar-foreground'
                : 'text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground',
            )
          : 'hover:bg-muted rounded-botao size-11 justify-center',
        APERTO,
      )}
    >
      <MessageCircle
        className={cn('size-5 shrink-0', lateral ? 'text-current' : 'text-primary')}
        aria-hidden
      />
      <span className={cn(!lateral && 'sr-only')}>Assistente</span>
      <ContagemNaoLidas
        naoLidas={naoLidas}
        className={lateral ? 'ml-auto' : 'absolute top-0.5 right-0.5'}
      />
    </button>
  )
}

interface MenuDaContaProps {
  /** lateral: pé do menu verde, com nome e papel; topo: só as iniciais, no cabeçalho do celular. */
  readonly onde: 'lateral' | 'topo'
  readonly aoTrocarSenha: () => void
}

function MenuDaConta({ onde, aoTrocarSenha }: MenuDaContaProps) {
  const { user, signOut } = useAuth()
  const nome = user?.name?.trim() || user?.email || 'Usuário'
  const papel = PAPEIS[user?.role ?? ''] ?? user?.role ?? ''
  const lateral = onde === 'lateral'

  return (
    <DropdownMenu>
      {/*
        Sem aria-label: o nome lido é o mesmo que se vê (WCAG 2.5.3), para quem usa
        comando de voz poder dizer o que está na tela. As iniciais repetem o nome e
        ficam fora da leitura; no topo do celular o nome some da vista, não da leitura.
      */}
      <DropdownMenuTrigger
        className={cn(
          'rounded-botao flex h-11 min-w-0 items-center gap-3 text-left',
          lateral ? 'hover:bg-sidebar-hover w-full px-3' : 'hover:bg-muted p-1',
          APERTO,
        )}
      >
        {/* Quadrado no raio de controle, a mesma forma da marca: o círculo era o avatar de kit. */}
        <span
          aria-hidden
          className={cn(
            'text-meta rounded-controle grid size-9 shrink-0 place-items-center font-semibold',
            lateral
              ? 'bg-sidebar-selecionado text-sidebar-foreground'
              : 'bg-sidebar text-sidebar-foreground',
          )}
        >
          {iniciais(nome)}
        </span>
        <span className={cn('min-w-0 flex-1', !lateral && 'sr-only')}>
          <span className="text-corpo block truncate font-medium">{nome}</span>
          {papel && <span className="text-meta text-sidebar-muted block">{papel}</span>}
        </span>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side={lateral ? 'top' : 'bottom'}
        align={lateral ? 'start' : 'end'}
        className="w-64"
      >
        <DropdownMenuLabel>
          <span className="block truncate text-sm font-medium">{nome}</span>
          {user?.email && (
            <span className="text-muted-foreground block text-xs break-all">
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
        <DropdownMenuItem onSelect={aoTrocarSenha}>
          <KeyRound aria-hidden />
          Trocar senha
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
  )
}

export function AppShell() {
  const { user } = useAuth()
  const [gavetaAberta, setGavetaAberta] = useState(false)
  const [trocandoSenha, setTrocandoSenha] = useState(false)
  const trocarSenha = () => setTrocandoSenha(true)

  return (
    <Sheet open={gavetaAberta} onOpenChange={setGavetaAberta}>
      {/* h-dvh: no celular o 100vh conta a barra do navegador recolhida e corta o fim. */}
      <div className="bg-background flex h-dvh overflow-hidden">
        <div className="hidden shrink-0 lg:block">
          <Sidebar
            assistente={
              <div className="space-y-1">
                <BotaoAssistente onde="lateral" />
                <BotaoAlertas onde="lateral" />
              </div>
            }
            conta={<MenuDaConta onde="lateral" aoTrocarSenha={trocarSenha} />}
          />
        </div>

        {/* Celular e tablet: gaveta verde. Esc, toque fora e foco preso vêm do Radix. */}
        <SheetContent
          lado="esquerda"
          className="bg-sidebar text-sidebar-foreground moldura border-sidebar-border px-3 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">
            Navegação principal do SafraLogic
          </SheetDescription>
          <Marca aoNavegar={() => setGavetaAberta(false)} />
          <nav
            aria-label="Navegação principal"
            className="flex-1 overflow-y-auto overscroll-contain py-4"
          >
            <Navegacao
              aoNavegar={() => setGavetaAberta(false)}
              inicio={
                <BotaoAssistente onde="lateral" aoAbrir={() => setGavetaAberta(false)} />
              }
            />
          </nav>
        </SheetContent>

        <div className="flex min-w-0 flex-1 flex-col">
          {/*
            Celular e tablet: barra branca com o menu, a marca, o Assistente e a conta. No
            computador não há barra: o menu verde já tem a marca, o Assistente e a conta.
            Medidas na régua: margem lateral igual à do conteúdo (16 e 24 px); o ícone do
            menu e a conta encostam na mesma linha do título e da caixa.
          */}
          <header className="bg-card border-border flex shrink-0 items-center border-b px-4 pt-[env(safe-area-inset-top)] sm:px-6 lg:hidden">
            <div className="flex h-16 min-w-0 flex-1 items-center gap-2 sm:gap-3">
              {/* SheetTrigger, não botão solto: o Radix só devolve o foco ao próprio gatilho. */}
              <SheetTrigger
                aria-label="Abrir menu"
                className={cn(
                  'hover:bg-muted rounded-botao -ml-3 grid size-11 shrink-0 place-items-center focus-visible:outline-offset-(--ring-inset)',
                  APERTO,
                )}
              >
                <Menu className="size-5" aria-hidden />
              </SheetTrigger>
              <Link
                to={ROTA_INICIAL}
                aria-label="SafraLogic, ir para a Agenda"
                className={cn('rounded-controle flex h-11 min-w-0 items-center', APERTO)}
              >
                <MarcaSafraLogic sobre="claro" className="min-w-0" />
              </Link>
              <div className="-mr-1 ml-auto flex items-center gap-1">
                <BotaoAlertas onde="topo" />
                <BotaoAssistente onde="topo" />
                <MenuDaConta onde="topo" aoTrocarSenha={trocarSenha} />
              </div>
            </div>
          </header>

          {/*
            relative: faz do main o bloco de contenção dos elementos absolutos da página
            (como os textos sr-only). Sem ele, eles se posicionam pela página inteira, o
            documento cresce além da altura da tela e aparece uma segunda rolagem.
          */}
          {/* lg:pt-20: no computador o título da página fica na altura do tópico "Dia a dia" (80 px). */}
          <main className="relative flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 lg:px-8 lg:pt-20">
            <Outlet />
          </main>
        </div>
      </div>

      <TrocarSenhaDialog
        aberto={trocandoSenha}
        aoMudarAberto={setTrocandoSenha}
        userId={user?.userId ?? ''}
      />
    </Sheet>
  )
}
