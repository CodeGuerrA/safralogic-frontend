import { Link } from 'react-router-dom'
import { TriangleAlert } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'

/** O produtor não tem e-mail: diz o que falta e leva à ficha dele, se o id for conhecido. */
export function AvisoSemEmailDoProdutor({ produtorId }: { readonly produtorId?: number }) {
  return (
    <div
      role="alert"
      className="bg-destructive-subtle text-destructive-strong border-destructive/20 text-corpo rounded-controle space-y-3 px-4 py-3 border"
    >
      <p className="flex items-start gap-2.5">
        <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
        <span>O produtor não tem e-mail cadastrado. Cadastre o e-mail na ficha dele para enviar.</span>
      </p>
      {produtorId !== undefined && (
        <Link
          to={`/produtores/${produtorId}`}
          className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full sm:w-auto')}
        >
          Cadastrar o e-mail do produtor
        </Link>
      )}
    </div>
  )
}
