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
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly titulo: string
  readonly descricao: ReactNode
  readonly aoConfirmar: () => void
  readonly excluindo?: boolean
  readonly erro?: string | null
  /** Rótulo do botão de confirmação — além de exclusão, serve pra iniciar/encerrar ciclo. */
  readonly rotuloConfirmar?: string
  readonly varianteConfirmar?: 'destructive' | 'primary'
}

/**
 * Confirmação de ação genérica — o legado tinha um `NotificationSystem.confirm`
 * por página; aqui é um componente só, reusado por toda ação que merece um
 * "tem certeza?" antes (exclusão de produtor/fazenda/talhão, e agora
 * iniciar/encerrar ciclo). Mecânica sempre igual: título, aviso, cancelar
 * ou confirmar.
 */
export function ConfirmacaoExclusao({
  aberto,
  aoMudarAberto,
  titulo,
  descricao,
  aoConfirmar,
  excluindo = false,
  erro,
  rotuloConfirmar = 'Excluir',
  varianteConfirmar = 'destructive',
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
            variant={varianteConfirmar}
            loading={excluindo}
            onClick={aoConfirmar}
          >
            {rotuloConfirmar}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
