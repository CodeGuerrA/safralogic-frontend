import { useState, type ReactNode, type SubmitEvent } from 'react'
import * as Dialogo from '@radix-ui/react-dialog'
import * as Alerta from '@radix-ui/react-alert-dialog'
import { TriangleAlert, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'

interface ModalPadraoProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  /** Diz a ação: "Cadastrar produtor", "Editar fazenda". */
  readonly titulo: string
  readonly descricao?: ReactNode
  /**
   * Botão principal com o verbo do que faz: "Salvar produtor". Sem ele o modal é
   * só de leitura e o rodapé tem apenas "Fechar".
   */
  readonly rotuloPrincipal?: string
  /** Chamado no envio do formulário (Enter num campo ou o botão principal). */
  readonly aoEnviar?: (evento: SubmitEvent<HTMLFormElement>) => void
  readonly enviando?: boolean
  readonly desabilitado?: boolean
  /** Erro que veio do servidor, mostrado no topo do conteúdo. */
  readonly erro?: string | null
  /** Há algo digitado que se perderia ao fechar. */
  readonly alterado?: boolean
  /** Completa "Descartar ...?": "o cadastro", "as alterações". */
  readonly oQueSePerde?: string
  readonly largura?: 'normal' | 'larga'
  readonly children: ReactNode
}

const botaoRodape = 'w-full sm:w-auto'

/**
 * Base dos modais (UI-03). Fechar por qualquer caminho (Esc, toque fora, X,
 * Cancelar) passa por `pedirFechamento`: com alteração não salva, pergunta antes.
 * No celular ocupa a tela inteira com cabeçalho e rodapé fixos; a partir de sm
 * vira o modal centralizado. Quem salva com sucesso chama `aoMudarAberto(false)`
 * direto, sem passar pela confirmação.
 */
export function ModalPadrao({
  aberto,
  aoMudarAberto,
  titulo,
  descricao,
  rotuloPrincipal,
  aoEnviar,
  enviando = false,
  desabilitado = false,
  erro,
  alterado = false,
  oQueSePerde = 'as alterações',
  largura = 'normal',
  children,
}: ModalPadraoProps) {
  const [confirmando, setConfirmando] = useState(false)

  function pedirFechamento(abrir: boolean) {
    if (abrir) return aoMudarAberto(true)
    if (alterado) return setConfirmando(true)
    aoMudarAberto(false)
  }

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (rotuloPrincipal && !desabilitado && !enviando) aoEnviar?.(evento)
  }

  return (
    <>
      <Dialogo.Root open={aberto} onOpenChange={pedirFechamento}>
        <Dialogo.Portal>
          <Dialogo.Overlay className="overlay-modal fixed inset-0 z-50 bg-black/40" />
          <Dialogo.Content
            className={cn(
              'conteudo-modal-padrao bg-card text-foreground sm:rounded-modal sm:border-border fixed inset-0 z-50 flex flex-col outline-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[calc(100dvh-4rem)] sm:w-full sm:-translate-x-1/2 sm:-translate-y-1/2 sm:border sm:shadow-xl',
              largura === 'larga' ? 'sm:max-w-2xl' : 'sm:max-w-lg',
            )}
            // Sem descrição, o Radix avisa no console: aria-describedby vazio é o pedido dele.
            {...(descricao ? {} : { 'aria-describedby': undefined })}
          >
            <div className="border-border flex items-start gap-3 border-b px-5 py-4">
              <div className="min-w-0 flex-1 space-y-1">
                <Dialogo.Title className="text-secao font-semibold">
                  {titulo}
                </Dialogo.Title>
                {descricao && (
                  <Dialogo.Description className="text-corpo text-muted-foreground">
                    {descricao}
                  </Dialogo.Description>
                )}
              </div>
              <Dialogo.Close
                aria-label="Fechar"
                className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring -mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                <X className="size-5" aria-hidden />
              </Dialogo.Close>
            </div>

            <form onSubmit={enviar} noValidate className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
                {erro && (
                  <div
                    role="alert"
                    className="bg-destructive-subtle text-destructive-strong ring-destructive/20 text-corpo rounded-controle flex items-start gap-2.5 px-4 py-3 ring-1"
                  >
                    <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
                    <span>{erro}</span>
                  </div>
                )}
                {children}
              </div>
              <div className="border-border flex flex-col-reverse gap-2 border-t px-5 py-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => pedirFechamento(false)}
                  className={botaoRodape}
                >
                  {rotuloPrincipal ? 'Cancelar' : 'Fechar'}
                </Button>
                {rotuloPrincipal && (
                  <Button
                    type="submit"
                    size="lg"
                    loading={enviando}
                    disabled={desabilitado || enviando}
                    className={botaoRodape}
                  >
                    {rotuloPrincipal}
                  </Button>
                )}
              </div>
            </form>
          </Dialogo.Content>
        </Dialogo.Portal>
      </Dialogo.Root>

      <Alerta.Root open={confirmando} onOpenChange={setConfirmando}>
        <Alerta.Portal>
          <Alerta.Overlay className="overlay-modal fixed inset-0 z-50 bg-black/50" />
          <Alerta.Content className="conteudo-modal bg-card text-foreground border-border rounded-modal fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 border p-5 shadow-xl">
            <Alerta.Title className="text-destaque font-semibold">
              Descartar {oQueSePerde}?
            </Alerta.Title>
            <Alerta.Description className="text-corpo text-muted-foreground mt-1">
              O que você preencheu não será salvo.
            </Alerta.Description>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Alerta.Cancel
                className={cn(
                  buttonVariants({ variant: 'secondary', size: 'lg' }),
                  botaoRodape,
                )}
              >
                Continuar editando
              </Alerta.Cancel>
              <Alerta.Action
                onClick={() => aoMudarAberto(false)}
                className={cn(
                  buttonVariants({ variant: 'destructive', size: 'lg' }),
                  botaoRodape,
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
