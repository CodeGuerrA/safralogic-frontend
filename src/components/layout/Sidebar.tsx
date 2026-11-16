import { useId, useState, type ReactNode } from 'react'
import { Link, NavLink, matchPath, useLocation, useMatch } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { GRUPOS, type GrupoNav, type ItemNav } from './navegacao'
import { MarcaSafraLogic } from './MarcaSafraLogic'
import { cn } from '@/lib/utils'

interface NavegacaoProps {
  /** Na gaveta do celular, escolher um item fecha a gaveta. */
  readonly aoNavegar?: () => void
}

/** Tópicos que a pessoa fechou; ficam guardados no navegador dela. */
const CHAVE_TOPICOS_FECHADOS = 'safralogic.menu.topicosFechados'

function lerTopicosFechados(): Set<string> {
  try {
    const salvo: unknown = JSON.parse(
      localStorage.getItem(CHAVE_TOPICOS_FECHADOS) ?? '[]',
    )
    return new Set(Array.isArray(salvo) ? salvo.filter((t) => typeof t === 'string') : [])
  } catch {
    return new Set()
  }
}

function guardarTopicosFechados(fechados: Set<string>) {
  try {
    localStorage.setItem(CHAVE_TOPICOS_FECHADOS, JSON.stringify([...fechados]))
  } catch {
    // Sem armazenamento (janela anônima, bloqueio): o menu só não lembra na próxima visita.
  }
}

function topicoDaRota(pathname: string) {
  return GRUPOS.find((grupo) =>
    grupo.itens.some((item) => matchPath({ path: item.rota, end: false }, pathname)),
  )?.titulo
}

function semTopico(fechados: Set<string>, titulo: string | undefined) {
  if (!titulo || !fechados.has(titulo)) return fechados
  const proximo = new Set(fechados)
  proximo.delete(titulo)
  return proximo
}

/**
 * Lembra os tópicos fechados, mas o da página aberta nunca fica fechado: ao chegar a
 * Produtores por um link, "Cadastros" se abre sozinho para a pessoa ver onde está.
 */
function useTopicosFechados() {
  const { pathname } = useLocation()
  const [fechados, setFechados] = useState(() =>
    semTopico(lerTopicosFechados(), topicoDaRota(pathname)),
  )
  const [rotaVista, setRotaVista] = useState(pathname)

  // Ajuste durante a renderização (padrão do React para estado que depende de outro valor).
  if (rotaVista !== pathname) {
    setRotaVista(pathname)
    const aberto = semTopico(fechados, topicoDaRota(pathname))
    if (aberto !== fechados) setFechados(aberto)
  }

  const alternar = (titulo: string) => {
    const proximo = new Set(fechados)
    if (proximo.has(titulo)) proximo.delete(titulo)
    else proximo.add(titulo)
    guardarTopicosFechados(proximo)
    setFechados(proximo)
  }

  return { fechados, alternar }
}

function ItemMenu({
  item: { rota, rotulo, icone: Icone },
  aoNavegar,
}: NavegacaoProps & { readonly item: ItemNav }) {
  // Mesmo critério do NavLink (end: false): /produtores/1 ainda é Produtores.
  const ativo = useMatch({ path: rota, end: false }) !== null

  return (
    <NavLink
      to={rota}
      onClick={aoNavegar}
      className={cn(
        // Aperto de 120ms: a navegação é usada dezenas de vezes por dia, então só a
        // resposta ao toque se move; a troca do item aberto é instantânea.
        'text-corpo rounded-controle flex h-11 items-center gap-3 px-3 transition-transform duration-[120ms] ease-[cubic-bezier(0.23,1,0.32,1)] select-none active:scale-[0.98]',
        // O item aberto se marca por três sinais, não só pela cor: a placa clara no
        // verde, o peso do texto e o ícone na cor da marca.
        ativo
          ? 'bg-background text-foreground font-semibold'
          : 'text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground font-medium',
      )}
    >
      <Icone
        className={cn('size-5 shrink-0', ativo ? 'text-primary' : 'text-current')}
        aria-hidden
      />
      <span className="min-w-0 truncate">{rotulo}</span>
    </NavLink>
  )
}

function ListaDeItens({
  grupo,
  inicio,
  aoNavegar,
  id,
  rotulo,
}: NavegacaoProps & {
  readonly grupo: GrupoNav
  readonly inicio?: ReactNode
  readonly id: string
  /** id do título fixo, que dá nome à lista para o leitor de tela. */
  readonly rotulo?: string
}) {
  return (
    <ul id={id} aria-labelledby={rotulo} className="space-y-1">
      {inicio && <li>{inicio}</li>}
      {grupo.itens.map((item) => (
        <li key={item.rota}>
          <ItemMenu item={item} aoNavegar={aoNavegar} />
        </li>
      ))}
    </ul>
  )
}

/** A mesma régua nos dois tipos de título: 32 px no computador, 44 px no toque. */
const TITULO_DO_TOPICO =
  'text-legenda text-sidebar-muted rounded-controle flex h-11 w-full items-center justify-between px-3 font-medium select-none lg:h-8'

function Topico({
  grupo,
  aberto,
  aoAlternar,
  inicio,
  aoNavegar,
}: NavegacaoProps & {
  readonly grupo: GrupoNav
  readonly aberto: boolean
  readonly aoAlternar: () => void
  readonly inicio?: ReactNode
}) {
  const id = useId()
  return (
    <div>
      {grupo.fixo ? (
        // Fixo: texto, sem seta e sem cor ao passar o mouse, para não parecer clicável.
        <p id={`${id}-titulo`} className={TITULO_DO_TOPICO}>
          {grupo.titulo}
        </p>
      ) : (
        /*
          O título é o botão de abrir e fechar, com a seta à direita (Notion, Linear). A
          troca é instantânea, porque o menu se usa o dia todo; só a seta gira, para
          mostrar o que aconteceu.
        */
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls={id}
          onClick={aoAlternar}
          className={cn(
            TITULO_DO_TOPICO,
            'hover:bg-sidebar-hover hover:text-sidebar-foreground',
          )}
        >
          {grupo.titulo}
          <ChevronDown
            className={cn(
              'size-4 shrink-0 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
              !aberto && '-rotate-90',
            )}
            aria-hidden
          />
        </button>
      )}
      <div hidden={!aberto} className="pt-1">
        <ListaDeItens
          grupo={grupo}
          inicio={inicio}
          aoNavegar={aoNavegar}
          id={id}
          rotulo={grupo.fixo ? `${id}-titulo` : undefined}
        />
      </div>
    </div>
  )
}

/**
 * Todo bloco tem nome: "Dia a dia" (fixo, com o Assistente e o Agendamento), depois os
 * tópicos que abrem e fecham pelo título.
 */
export function Navegacao({
  aoNavegar,
  inicio,
}: NavegacaoProps & {
  /** Entra antes dos itens do tópico fixo: o botão do Assistente. */
  readonly inicio?: ReactNode
}) {
  const { fechados, alternar } = useTopicosFechados()
  return (
    <div className="space-y-5">
      {GRUPOS.map((grupo) => (
        <Topico
          key={grupo.titulo}
          grupo={grupo}
          aberto={grupo.fixo || !fechados.has(grupo.titulo)}
          aoAlternar={() => alternar(grupo.titulo)}
          inicio={grupo.fixo ? inicio : undefined}
          aoNavegar={aoNavegar}
        />
      ))}
    </div>
  )
}

/** Para onde a marca leva: a Agenda, a tela de abertura do sistema. */
export const ROTA_INICIAL = '/dashboard'

/**
 * A marca leva à Agenda, como o logo de quase todo sistema leva ao início. O nome lido
 * começa pelo que se vê ("SafraLogic"), para o comando de voz achar (WCAG 2.5.3).
 */
export function Marca({ aoNavegar }: NavegacaoProps) {
  return (
    <div className="flex h-16 shrink-0 items-center">
      <Link
        to={ROTA_INICIAL}
        onClick={aoNavegar}
        aria-label="SafraLogic, ir para a Agenda"
        className="rounded-controle flex h-11 items-center px-3 transition-transform duration-[120ms] ease-[cubic-bezier(0.23,1,0.32,1)] select-none active:scale-[0.98]"
      >
        <MarcaSafraLogic />
      </Link>
    </div>
  )
}

/**
 * Menu do computador: verde, sempre aberto e com o nome em cada item (o menu recolhido
 * só com ícones saiu porque quem não decorou os ícones se perdia). O Assistente abre o
 * menu, no "Dia a dia" junto do Agendamento (como o Notion AI na barra lateral), e a
 * conta mora no pé; por isso o sistema não tem barra no topo.
 */
export function Sidebar({
  assistente,
  conta,
}: {
  readonly assistente: ReactNode
  readonly conta: ReactNode
}) {
  return (
    <aside className="bg-sidebar text-sidebar-foreground moldura flex h-full w-72 flex-col px-3">
      <Marca />
      {/* pt-4: o título "Dia a dia" fica em y=80, a altura do título da página. */}
      <nav
        aria-label="Navegação principal"
        className="-mx-3 flex-1 [scrollbar-width:thin] overflow-y-auto px-3 pt-4 pb-6"
      >
        <Navegacao inicio={assistente} />
      </nav>
      <div className="border-sidebar-border -mx-3 border-t px-3 py-3">{conta}</div>
    </aside>
  )
}
