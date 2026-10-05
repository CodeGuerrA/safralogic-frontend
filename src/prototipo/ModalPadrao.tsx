import { useState, type FormEvent, type ReactNode } from 'react'
import * as Dialogo from '@radix-ui/react-dialog'
import * as Alerta from '@radix-ui/react-alert-dialog'
import { X } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'

interface ModalPadraoProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  /** Diz a ação: "Cadastrar produtor", "Editar fazenda". */
  readonly titulo: string
  readonly descricao: string
  /** Botão principal com o verbo do que faz: "Salvar produtor". */
  readonly rotuloPrincipal: string
  readonly aoEnviar: (e: FormEvent<HTMLFormElement>) => void
  /** Há algo digitado que se perderia ao fechar. */
  readonly alterado: boolean
  /** "o cadastro", "as alterações": completa "Descartar ...?". */
  readonly oQueSePerde: string
  readonly children: ReactNode
}

const botao = 'rounded-botao w-full sm:w-auto'

/**
 * Base dos 9 modais do UI-03. Fechar por qualquer caminho (Esc, toque fora, X,
 * Cancelar) passa por `pedirFechamento`: com alteração não salva, pergunta antes.
 * No celular ocupa a tela inteira com cabeçalho e rodapé fixos; a partir de sm
 * vira o modal centralizado.
 */
export function ModalPadrao({
  aberto,
  aoMudarAberto,
  titulo,
  descricao,
  rotuloPrincipal,
  aoEnviar,
  alterado,
  oQueSePerde,
  children,
}: ModalPadraoProps) {
  const [confirmando, setConfirmando] = useState(false)

  function pedirFechamento(abrir: boolean) {
    if (abrir) return aoMudarAberto(true)
    if (alterado) return setConfirmando(true)
    aoMudarAberto(false)
  }

  return (
    <>
      <Dialogo.Root open={aberto} onOpenChange={pedirFechamento}>
        <Dialogo.Portal>
          <Dialogo.Overlay className="overlay-modal fixed inset-0 z-50 bg-black/40" />
          <Dialogo.Content
            data-identidade="nova"
            className="conteudo-modal-padrao bg-card text-foreground sm:rounded-modal sm:border-border fixed inset-0 z-50 flex flex-col outline-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[calc(100dvh-4rem)] sm:w-full sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:border sm:shadow-xl"
          >
            <div className="border-border flex items-start gap-3 border-b px-5 py-4">
              <div className="min-w-0 flex-1 space-y-1">
                <Dialogo.Title className="text-secao font-semibold">
                  {titulo}
                </Dialogo.Title>
                <Dialogo.Description className="text-corpo text-muted-foreground">
                  {descricao}
                </Dialogo.Description>
              </div>
              <Dialogo.Close
                aria-label="Fechar"
                className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring -mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full focus-visible:ring-2 focus-visible:outline-none"
              >
                <X className="size-5" aria-hidden />
              </Dialogo.Close>
            </div>

            <form onSubmit={aoEnviar} noValidate className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
                {children}
              </div>
              <div className="border-border flex flex-col-reverse gap-2 border-t px-5 py-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => pedirFechamento(false)}
                  className={cn(
                    buttonVariants({ variant: 'secondary', size: 'lg' }),
                    botao,
                  )}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={cn(buttonVariants({ size: 'lg' }), botao)}
                >
                  {rotuloPrincipal}
                </button>
              </div>
            </form>
          </Dialogo.Content>
        </Dialogo.Portal>
      </Dialogo.Root>

      <Alerta.Root open={confirmando} onOpenChange={setConfirmando}>
        <Alerta.Portal>
          <Alerta.Overlay className="overlay-modal fixed inset-0 z-50 bg-black/50" />
          <Alerta.Content
            data-identidade="nova"
            className="conteudo-modal bg-card text-foreground border-border rounded-modal fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 border p-5 shadow-xl"
          >
            <Alerta.Title className="text-destaque font-semibold">
              Descartar {oQueSePerde}?
            </Alerta.Title>
            <Alerta.Description className="text-corpo text-muted-foreground mt-1">
              O que você digitou será perdido.
            </Alerta.Description>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Alerta.Cancel
                className={cn(
                  buttonVariants({ variant: 'secondary', size: 'lg' }),
                  botao,
                )}
              >
                Continuar editando
              </Alerta.Cancel>
              <Alerta.Action
                onClick={() => aoMudarAberto(false)}
                className={cn(
                  buttonVariants({ variant: 'destructive', size: 'lg' }),
                  botao,
                )}
              >
                Descartar
              </Alerta.Action>
            </div>
          </Alerta.Content>
        </Alerta.Portal>
      </Alerta.Root>
    </>
  )
}
