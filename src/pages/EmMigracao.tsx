import { Construction } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { itemDaRota } from '@/components/layout/navegacao'

/**
 * Marcador honesto para tela ainda não migrada. Evita rota quebrada durante a
 * migração e deixa visível o que falta — inclusive para o próprio Rubatto.
 */
export function EmMigracao() {
  const { pathname } = useLocation()
  const item = itemDaRota(pathname)

  return (
    <div className="border-border bg-card grid min-h-[60vh] place-items-center rounded-xl border border-dashed">
      <div className="max-w-sm px-6 text-center">
        <span className="bg-muted text-muted-foreground mx-auto grid size-12 place-items-center rounded-xl">
          <Construction className="size-6" aria-hidden />
        </span>
        <h2 className="mt-4 text-lg font-semibold">
          {item?.rotulo ?? 'Tela'} ainda não migrada
        </h2>
        <p className="text-muted-foreground mt-2 text-sm">
          Continua funcionando na versão em Bootstrap. Esta é a nova base em React — a
          tela entra aqui quando for portada.
        </p>
      </div>
    </div>
  )
}
