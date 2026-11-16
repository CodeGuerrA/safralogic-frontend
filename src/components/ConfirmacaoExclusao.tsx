import type { ReactNode } from 'react'
import * as Alerta from '@radix-ui/react-alert-dialog'
import { TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'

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
  /** A confirmação não pode seguir agora; o motivo vai escrito na descrição. */
  readonly confirmarDesabilitado?: boolean
}

/**
 * Confirmação de ação genérica — o legado tinha um `NotificationSystem.confirm`
 * por página; aqui é um componente só, reusado por toda ação que merece um
 * "tem certeza?" antes (exclusão de produtor/fazenda/talhão, e agora
 * iniciar/encerrar ciclo). Mecânica sempre igual: título, aviso, cancelar
 * ou confirmar.
 *
 * AlertDialog do Radix (mesmo do "Descartar ...?" do ModalPadrao): o leitor de tela
 * anuncia como alerta e o toque fora não fecha por engano. O botão de confirmar é um
 * Button comum, e não Alerta.Action, que fecharia na hora: o diálogo fica aberto
 * enquanto exclui e se der erro.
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
  confirmarDesabilitado = false,
}: ConfirmacaoExclusaoProps) {
  return (
    <Alerta.Root open={aberto} onOpenChange={aoMudarAberto}>
      <Alerta.Portal>
        <Alerta.Overlay className="overlay-modal fixed inset-0 z-50 bg-veu-modal" />
        <Alerta.Content className="conteudo-modal bg-card text-foreground border-border rounded-modal fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 border p-5 shadow-xl">
          <Alerta.Title className="text-destaque font-semibold">{titulo}</Alerta.Title>
          {/* div, não p: a descrição pode trazer lista (o que vai sair do estoque). */}
          <Alerta.Description asChild>
            <div className="text-corpo text-muted-foreground mt-1">{descricao}</div>
          </Alerta.Description>

          {erro && (
            <div
              role="alert"
              className="bg-destructive-subtle text-destructive-strong border-destructive/20 text-corpo rounded-controle mt-4 flex items-start gap-2.5 px-4 py-3 border"
            >
              <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
              <span>{erro}</span>
            </div>
          )}

          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Alerta.Cancel
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'lg' }),
                'w-full sm:w-auto',
              )}
            >
              Cancelar
            </Alerta.Cancel>
            <Button
              type="button"
              size="lg"
              variant={varianteConfirmar}
              loading={excluindo}
              disabled={confirmarDesabilitado}
              onClick={aoConfirmar}
              className="w-full sm:w-auto"
            >
              {rotuloConfirmar}
            </Button>
          </div>
        </Alerta.Content>
      </Alerta.Portal>
    </Alerta.Root>
  )
}
