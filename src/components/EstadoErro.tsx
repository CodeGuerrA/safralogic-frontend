import { CircleAlert, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface EstadoErroProps {
  readonly titulo: string
  readonly mensagem?: string
  readonly aoTentarDeNovo: () => void
}

/**
 * Estado de erro de tela. Extraído porque já era o terceiro lugar com o mesmo
 * bloco copiado (dashboard, produtores, e agora fazendas e talhões) — copiar e
 * alterar 5% é o anti-padrão que o playbook nomeia.
 */
export function EstadoErro({ titulo, mensagem, aoTentarDeNovo }: EstadoErroProps) {
  return (
    <div className="border-destructive/30 bg-destructive-subtle/40 grid min-h-[45vh] place-items-center rounded-xl border">
      <div className="max-w-md px-6 text-center">
        <span className="bg-destructive-subtle text-destructive-strong mx-auto grid size-12 place-items-center rounded-xl">
          <CircleAlert className="size-6" aria-hidden />
        </span>
        <h2 className="mt-4 text-lg font-semibold">{titulo}</h2>
        {mensagem && <p className="text-muted-foreground mt-2 text-sm">{mensagem}</p>}
        <Button onClick={aoTentarDeNovo} className="mt-5">
          <RotateCw aria-hidden />
          Tentar de novo
        </Button>
      </div>
    </div>
  )
}
