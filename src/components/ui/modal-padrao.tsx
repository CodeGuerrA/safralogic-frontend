import { useRef, useState, type ReactNode, type SubmitEvent } from 'react'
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
  /**
   * Envio que não se desfaz (e-mail): fechar enquanto `enviando` pergunta antes, dizendo o que pode
   * acontecer. Sem isto, fechar durante o envio segue direto.
   */
  readonly avisoAoFecharEnviando?: { readonly titulo: string; readonly texto: string }
  /** Fluxo em etapas: mostra "Voltar" ao lado do botão principal. */
  readonly aoVoltar?: () => void
  /**
   * Cadastro em seções (FormSection) com resumo ao lado no computador e abaixo
   * no celular, como no "Agendar visita" da Emater. Com resumo, o modal fica
   * largo e as seções cuidam do próprio espaçamento.
   */
  readonly resumo?: { readonly titulo: string; readonly linhas: readonly LinhaResumo[] }
  /** Campos obrigatórios ainda vazios; o rodapé diz quantos faltam. */
  readonly faltam?: number
  /** Completa "Faltam 2 itens para …": "salvar o produtor". */
  readonly paraQue?: string
  /**
   * Modal de leitura com ações próprias (sem formulário): vão à direita do rodapé, ao lado
   * de "Fechar". A ação principal é uma só, a última.
   */
  readonly rodape?: ReactNode
  readonly children: ReactNode
}

export interface LinhaResumo {
  readonly rotulo: string
  /** Vazio mostra `vazio` em cinza, dizendo o que escolher. */
  readonly valor?: ReactNode
  readonly vazio: string
}

function textoDoRodape(faltam: number, paraQue: string) {
  if (faltam === 0) return `Tudo pronto para ${paraQue}.`
  if (faltam === 1) return `Falta 1 item para ${paraQue}.`
  return `Faltam ${faltam} itens para ${paraQue}.`
}

function Resumo({ titulo, linhas }: NonNullable<ModalPadraoProps['resumo']>) {
  return (
    <aside
      aria-label={titulo}
      className="border-border bg-muted/40 border-t px-5 py-5 lg:border-t-0 lg:border-l"
    >
      <div className="space-y-4 lg:sticky lg:top-5">
        <h3 className="text-corpo font-semibold">{titulo}</h3>
        <dl className="space-y-3">
          {linhas.map(({ rotulo, valor, vazio }) => {
            const preenchido = valor !== undefined && valor !== null && valor !== ''
            return (
              <div key={rotulo}>
                <dt className="text-meta text-muted-foreground">{rotulo}</dt>
                <dd
                  className={cn(
                    'text-corpo break-words',
                    preenchido ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {preenchido ? valor : vazio}
                </dd>
              </div>
            )
          })}
        </dl>
      </div>
    </aside>
  )
}

const botaoRodape = 'w-full sm:w-auto'

function ErroDoServidor({ erro }: { readonly erro: string }) {
  return (
    <div
      role="alert"
      className="bg-destructive-subtle text-destructive-strong ring-destructive/20 text-corpo rounded-controle flex items-start gap-2.5 px-4 py-3 ring-1"
    >
      <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
      <span>{erro}</span>
    </div>
  )
}

const LARGURA_MAXIMA = { normal: 'sm:max-w-lg', larga: 'sm:max-w-2xl' }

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
  aoVoltar,
  avisoAoFecharEnviando,
  resumo,
  faltam,
  paraQue,
  rodape,
  children,
}: ModalPadraoProps) {
  const [confirmando, setConfirmando] = useState(false)
  /*
   * A janela é aberta pelo estado, sem Dialog.Trigger. Sem trigger, o Radix chama
   * preventDefault no fechamento e foca um triggerRef vazio: o foco caía no body e quem
   * usa teclado perdia o lugar na lista. Guardamos quem tinha o foco ao abrir e
   * devolvemos a ele ao fechar (WCAG 2.4.3; nota frontend-accessibility, item 5).
   */
  const voltarFocoPara = useRef<HTMLElement | null>(null)

  function pedirFechamento(abrir: boolean) {
    if (abrir) return aoMudarAberto(true)
    if (enviando && avisoAoFecharEnviando) return setConfirmando(true)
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
          <Dialogo.Overlay className="overlay-modal bg-veu-modal fixed inset-0 z-50" />
          <Dialogo.Content
            className={cn(
              'conteudo-modal-padrao bg-card text-foreground sm:rounded-modal sm:border-border fixed inset-0 z-50 flex flex-col outline-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[calc(100dvh-4rem)] sm:w-full sm:-translate-x-1/2 sm:-translate-y-1/2 sm:border sm:shadow-xl', // design-ok: o contêiner do diálogo só recebe foco programático; o Radix leva o foco ao primeiro campo
              resumo ? 'sm:max-w-5xl' : LARGURA_MAXIMA[largura],
            )}
            // Sem descrição, o Radix avisa no console: aria-describedby vazio é o pedido dele.
            {...(descricao ? {} : { 'aria-describedby': undefined })}
            onOpenAutoFocus={() => {
              // Aqui o foco ainda está em quem abriu (o FocusScope só move depois).
              const ativo = document.activeElement
              voltarFocoPara.current =
                ativo instanceof HTMLElement && ativo !== document.body ? ativo : null
            }}
            onCloseAutoFocus={(evento) => {
              const alvo = voltarFocoPara.current
              voltarFocoPara.current = null
              if (alvo?.isConnected) {
                evento.preventDefault()
                alvo.focus()
              }
            }}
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
                className="text-muted-foreground hover:bg-muted hover:text-foreground -mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full transition-colors"
              >
                <X className="size-5" aria-hidden />
              </Dialogo.Close>
            </div>

            <form onSubmit={enviar} noValidate className="flex min-h-0 flex-1 flex-col">
              {resumo ? (
                <div className="min-h-0 flex-1 overflow-y-auto">
                  <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_18rem]">
                    <div className="min-w-0">
                      {erro && (
                        <div className="px-5 pt-5">
                          <ErroDoServidor erro={erro} />
                        </div>
                      )}
                      {children}
                    </div>
                    <Resumo {...resumo} />
                  </div>
                </div>
              ) : (
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
                  {erro && <ErroDoServidor erro={erro} />}
                  {children}
                </div>
              )}
              {/* Rodapé como na Emater: Cancelar à esquerda; o que falta e a ação à direita. */}
              <div className="border-border flex flex-col-reverse gap-2 border-t px-5 py-4 sm:flex-row sm:items-center sm:gap-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => pedirFechamento(false)}
                  className={botaoRodape}
                >
                  {rotuloPrincipal ? 'Cancelar' : 'Fechar'}
                </Button>
                {!rotuloPrincipal && rodape && (
                  <div className="flex flex-col-reverse gap-2 sm:ml-auto sm:flex-row sm:items-center">
                    {rodape}
                  </div>
                )}
                {rotuloPrincipal && (
                  <div className="flex flex-col gap-2 sm:ml-auto sm:flex-row sm:items-center sm:gap-4">
                    {faltam !== undefined && paraQue && (
                      <p
                        aria-live="polite"
                        className={cn(
                          'text-meta',
                          faltam === 0
                            ? 'text-success-strong font-medium'
                            : 'text-muted-foreground',
                        )}
                      >
                        {textoDoRodape(faltam, paraQue)}
                      </p>
                    )}
                    {aoVoltar && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="lg"
                        onClick={aoVoltar}
                        disabled={enviando}
                        className={botaoRodape}
                      >
                        Voltar
                      </Button>
                    )}
                    <Button
                      type="submit"
                      size="lg"
                      loading={enviando}
                      disabled={desabilitado || enviando}
                      className={botaoRodape}
                    >
                      {rotuloPrincipal}
                    </Button>
                  </div>
                )}
              </div>
            </form>
          </Dialogo.Content>
        </Dialogo.Portal>
      </Dialogo.Root>

      <Alerta.Root open={confirmando} onOpenChange={setConfirmando}>
        <Alerta.Portal>
          <Alerta.Overlay className="overlay-modal bg-veu-modal fixed inset-0 z-50" />
          <Alerta.Content className="conteudo-modal bg-card text-foreground border-border rounded-modal fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 border p-5 shadow-xl">
            <Alerta.Title className="text-destaque font-semibold">
              {enviando && avisoAoFecharEnviando
                ? avisoAoFecharEnviando.titulo
                : `Descartar ${oQueSePerde}?`}
            </Alerta.Title>
            <Alerta.Description className="text-corpo text-muted-foreground mt-1">
              {enviando && avisoAoFecharEnviando
                ? avisoAoFecharEnviando.texto
                : 'O que você preencheu não será salvo.'}
            </Alerta.Description>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Alerta.Cancel
                className={cn(
                  buttonVariants({ variant: 'secondary', size: 'lg' }),
                  botaoRodape,
                )}
              >
                {enviando && avisoAoFecharEnviando ? 'Continuar aqui' : 'Continuar editando'}
              </Alerta.Cancel>
              <Alerta.Action
                onClick={() => aoMudarAberto(false)}
                className={cn(
                  buttonVariants({ variant: 'destructive', size: 'lg' }),
                  botaoRodape,
                )}
              >
                {enviando && avisoAoFecharEnviando ? 'Fechar mesmo assim' : 'Descartar'}
              </Alerta.Action>
            </div>
          </Alerta.Content>
        </Alerta.Portal>
      </Alerta.Root>
    </>
  )
}
