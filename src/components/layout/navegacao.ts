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
  /** Texto do header — o legado mostrava "Módulo N / Nome" acima do título. */
  modulo: string
  /**
   * Fora do menu lateral, mas ainda uma rota conhecida.
   *
   * A rota continua listada porque `itemDaRota` alimenta o título e o módulo
   * no cabeçalho: apagar a entrada deixaria a tela sem cabeçalho quando aberta
   * por outro caminho — no caso das Configurações, pelo menu do usuário.
   */
  foraDoMenu?: boolean
}

/**
 * Mesma ordem e mesmos nomes da sidebar do sistema em Bootstrap: a navegação
 * é o que o agrônomo já decorou, e mexer nisso é atrito sem retorno.
 * Ícones traduzidos de Font Awesome para lucide.
 */
export const NAVEGACAO: ItemNav[] = [
  { rota: '/dashboard', rotulo: 'Agendamento', icone: CalendarDays, modulo: 'Módulo 1' },
  { rota: '/produtores', rotulo: 'Produtores', icone: Users, modulo: 'Módulo 2' },
  { rota: '/fazendas', rotulo: 'Fazendas', icone: Warehouse, modulo: 'Módulo 3' },
  { rota: '/talhoes', rotulo: 'Talhões', icone: LandPlot, modulo: 'Módulo 4' },
  {
    rota: '/biblioteca',
    rotulo: 'Biblioteca Agrícola',
    icone: BookOpen,
    modulo: 'Módulo 5',
  },
  {
    rota: '/relatorios',
    rotulo: 'Documentação e Relatórios',
    icone: FileText,
    modulo: 'Módulo 6',
  },
  {
    rota: '/configuracoes',
    rotulo: 'Configurações',
    icone: Settings,
    modulo: 'Sistema',
    // Sai do menu lateral a pedido: o acesso fica no menu do usuário, junto de
    // "Meu perfil", que é onde preferência pessoal costuma morar.
    foraDoMenu: true,
  },
]

export function itemDaRota(caminho: string) {
  return NAVEGACAO.find((i) => caminho.startsWith(i.rota))
}
