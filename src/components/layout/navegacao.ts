import {
  BookOpen,
  CalendarDays,
  FileText,
  LandPlot,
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
]
