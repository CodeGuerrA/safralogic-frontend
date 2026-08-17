import { Construction } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { itemDaRota } from '@/components/layout/navegacao'
import { Empty, EmptyContent, EmptyMedia, EmptyTitle, EmptyDescription } from '@/components/ui/empty'

/**
 * Marcador honesto para tela ainda não migrada. Evita rota quebrada durante a
 * migração e deixa visível o que falta — inclusive para o próprio Rubatto.
 */
export function EmMigracao() {
  const { pathname } = useLocation()
  const item = itemDaRota(pathname)

  return (
    <Empty className="min-h-[60vh]">
      <EmptyContent>
        <EmptyMedia>
          <Construction className="size-6" aria-hidden />
        </EmptyMedia>
        <EmptyTitle className="text-lg">{item?.rotulo ?? 'Tela'} ainda não migrada</EmptyTitle>
        <EmptyDescription className="mt-2">
          Continua funcionando na versão em Bootstrap. Esta é a nova base em React — a
          tela entra aqui quando for portada.
        </EmptyDescription>
      </EmptyContent>
    </Empty>
  )
}
