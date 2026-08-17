import type { ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface ConfirmacaoExclusaoProps {
  aberto: boolean
  aoMudarAberto: (aberto: boolean) => void
  titulo: string
  descricao: ReactNode
  aoConfirmar: () => void
  excluindo?: boolean
  erro?: string | null
}

/**
 * Confirmação de exclusão genérica — o legado tinha um `NotificationSystem.confirm`
 * por página; aqui é um componente só, reusado por produtor, fazenda e (depois)
 * talhão, já que a mecânica é sempre a mesma: título, aviso de irreversível,
 * cancelar ou confirmar.
 */
export function ConfirmacaoExclusao({
  aberto,
  aoMudarAberto,
  titulo,
  descricao,
  aoConfirmar,
  excluindo = false,
  erro,
}: ConfirmacaoExclusaoProps) {
  return (
    <Dialog open={aberto} onOpenChange={aoMudarAberto}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descricao}</DialogDescription>
        </DialogHeader>

        {erro && (
          <div
            role="alert"
            className="bg-destructive-subtle text-destructive-strong ring-destructive/20 mt-4 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{erro}</span>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => aoMudarAberto(false)}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant="destructive"
            loading={excluindo}
            onClick={aoConfirmar}
          >
            Excluir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
