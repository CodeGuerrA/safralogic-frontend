import {
  BookOpen,
  CalendarDays,
  FileText,
  LandPlot,
  PackageOpen,
  Users,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'

export interface ItemNav {
  rota: string
  rotulo: string
  icone: LucideIcon
}

export interface GrupoNav {
  titulo: string
  /**
   * Fixo: sempre aberto, sem seta. É o tópico do que se usa todo dia, que não pode sumir
   * por um clique sem querer (Carbon: categoria fixa ou recolhível; Spectrum: título fixo
   * para o que deve ficar sempre à vista).
   */
  fixo?: boolean
  itens: ItemNav[]
}

/**
 * Mesma ordem da sidebar do sistema em Bootstrap (a navegação é o que o agrônomo
 * já decorou), agora em tópicos com nome de quem usa: o que se faz todo dia, o que se
 * cadastra e o que se consulta. Cadastros e Consultas é o par dos sistemas brasileiros.
 * O Assistente entra no "Dia a dia" pelo AppShell, porque é botão e não página.
 */
export const GRUPOS: GrupoNav[] = [
  {
    titulo: 'Dia a dia',
    fixo: true,
    itens: [{ rota: '/dashboard', rotulo: 'Agendamento', icone: CalendarDays }],
  },
  {
    titulo: 'Cadastros',
    itens: [
      { rota: '/produtores', rotulo: 'Produtores', icone: Users },
      { rota: '/fazendas', rotulo: 'Fazendas', icone: Warehouse },
      { rota: '/talhoes', rotulo: 'Talhões', icone: LandPlot },
      { rota: '/estoque', rotulo: 'Estoque', icone: PackageOpen },
    ],
  },
  {
    titulo: 'Consultas',
    itens: [
      { rota: '/biblioteca', rotulo: 'Biblioteca agrícola', icone: BookOpen },
      { rota: '/relatorios', rotulo: 'Documentação e relatórios', icone: FileText },
    ],
  },
]
