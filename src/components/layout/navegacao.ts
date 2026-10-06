import {
  BookOpen,
  CalendarDays,
  FileText,
  LandPlot,
  Settings,
  Users,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'

export interface ItemNav {
  rota: string
  rotulo: string
  icone: LucideIcon
  /**
   * Fora do menu lateral, mas ainda uma rota conhecida.
   *
   * A rota continua listada porque `itemDaRota` alimenta o título no cabeçalho:
   * apagar a entrada deixaria a tela sem cabeçalho quando aberta por outro
   * caminho — no caso das Configurações, pelo menu do usuário.
   */
  foraDoMenu?: boolean
}

export interface GrupoNav {
  /** Sem título, o grupo fica no topo do menu, sem rótulo acima. */
  titulo?: string
  itens: ItemNav[]
}

/**
 * Mesma ordem da sidebar do sistema em Bootstrap (a navegação é o que o agrônomo
 * já decorou), agora em grupos (UI-01): o que se cadastra e o que se consulta.
 */
export const GRUPOS: GrupoNav[] = [
  { itens: [{ rota: '/dashboard', rotulo: 'Agendamento', icone: CalendarDays }] },
  {
    titulo: 'Cadastros',
    itens: [
      { rota: '/produtores', rotulo: 'Produtores', icone: Users },
      { rota: '/fazendas', rotulo: 'Fazendas', icone: Warehouse },
      { rota: '/talhoes', rotulo: 'Talhões', icone: LandPlot },
    ],
  },
  {
    titulo: 'Conhecimento',
    itens: [
      { rota: '/biblioteca', rotulo: 'Biblioteca agrícola', icone: BookOpen },
      { rota: '/relatorios', rotulo: 'Documentação e relatórios', icone: FileText },
    ],
  },
  {
    itens: [
      {
        rota: '/configuracoes',
        rotulo: 'Configurações',
        icone: Settings,
        // Sai do menu lateral a pedido: o acesso fica no menu do usuário, junto de
        // "Meu perfil", que é onde preferência pessoal costuma morar.
        foraDoMenu: true,
      },
    ],
  },
]

export const GRUPOS_DO_MENU = GRUPOS.map((grupo) => ({
  ...grupo,
  itens: grupo.itens.filter((item) => !item.foraDoMenu),
})).filter((grupo) => grupo.itens.length > 0)

export function itemDaRota(caminho: string) {
  return GRUPOS.flatMap((g) => g.itens).find((i) => caminho.startsWith(i.rota))
}
