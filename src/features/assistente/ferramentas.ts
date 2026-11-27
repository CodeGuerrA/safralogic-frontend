import {
  Bell,
  Calculator,
  Calendar,
  CalendarPlus,
  ChartColumn,
  CirclePlus,
  ClipboardCheck,
  ClipboardList,
  CloudSun,
  Coins,
  FileText,
  Gavel,
  GraduationCap,
  History,
  MapPin,
  Microscope,
  Package,
  PackagePlus,
  Pencil,
  Search,
  Settings,
  ShieldCheck,
  Sprout,
  Tractor,
  UserPlus,
  Users,
  Wheat,
  type LucideIcon,
} from 'lucide-react'

export interface InfoFerramenta {
  rotulo: string
  carregando: string
}

/**
 * O que o cartão diz quando o evento não traz o nome em português: um texto genérico, nunca o
 * nome técnico (em inglês) da ferramenta. O servidor é a fonte do nome (`label`, `loading` e
 * `icon` do evento), então não há lista de ferramentas aqui.
 */
export const FERRAMENTA_PADRAO: InfoFerramenta = {
  rotulo: 'Consulta ao sistema',
  carregando: 'Consultando…',
}

/** Chave do ícone (Lucide, kebab-case) que o servidor manda, para o ícone do lucide-react. Conjunto fechado. */
const ICONES: Record<string, LucideIcon> = {
  bell: Bell,
  calculator: Calculator,
  calendar: Calendar,
  'calendar-plus': CalendarPlus,
  'chart-column': ChartColumn,
  'circle-plus': CirclePlus,
  'clipboard-check': ClipboardCheck,
  'clipboard-list': ClipboardList,
  'cloud-sun': CloudSun,
  coins: Coins,
  'file-text': FileText,
  gavel: Gavel,
  'graduation-cap': GraduationCap,
  history: History,
  'map-pin': MapPin,
  microscope: Microscope,
  package: Package,
  'package-plus': PackagePlus,
  pencil: Pencil,
  search: Search,
  settings: Settings,
  'shield-check': ShieldCheck,
  sprout: Sprout,
  tractor: Tractor,
  'user-plus': UserPlus,
  users: Users,
  wheat: Wheat,
}

export const CHAVES_DE_ICONE = Object.keys(ICONES)

/** Chave desconhecida ou ausente vira `settings`. */
export function iconeDaFerramenta(chave: string | undefined): LucideIcon {
  return (chave ? ICONES[chave] : undefined) ?? Settings
}
