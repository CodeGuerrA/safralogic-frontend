import { Leaf, X } from 'lucide-react'
import { Dialog, DialogContentAncorado } from '@/components/ui/dialog'
import { useAssistente } from './useAssistente'
import { useAcoesAssistente } from './useAcoesAssistente'
import { ListaMensagens } from './ListaMensagens'
import { ID_BOTAO_ASSISTENTE } from './assistente-context'
import { CampoMensagem } from './CampoMensagem'

export function JanelaAssistente() {
  const { aberto } = useAssistente()
  const { fechar } = useAcoesAssistente()

  return (
    <Dialog open={aberto} onOpenChange={(valor) => !valor && fechar()} modal={false}>
      {/* Não é modal de propósito: o usuário continua navegando o app com a janela aberta. */}
      <DialogContentAncorado
        onInteractOutside={(evento) => evento.preventDefault()}
        // Sem Dialog.Trigger (o botão fica no cabeçalho), o Radix não sabe para onde
        // devolver o foco ao fechar: devolve ao botão que abriu.
        onCloseAutoFocus={(evento) => {
          evento.preventDefault()
          document.getElementById(ID_BOTAO_ASSISTENTE)?.focus()
        }}
        className="bg-card/90 border-border/60 backdrop-blur-xl"
      >
        {/*
         * Vidro fosco de verdade, não cosmético: dois blobs estáticos (verde
         * da marca + dourado de colheita) borrados atrás do cartão inteiro,
         * não só de um card interno. Estáticos de propósito — profundidade
         * sem o custo (e a distração) de animação contínua.
         */}
        <div
          aria-hidden
          className="bg-primary/25 pointer-events-none absolute -top-16 -left-16 size-56 rounded-full blur-[100px]"
        />
        <div
          aria-hidden
          className="bg-op-colheita/20 pointer-events-none absolute -right-16 -bottom-24 size-56 rounded-full blur-[100px]"
        />

        <div className="border-border/60 relative flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="bg-primary-subtle grid size-8 place-items-center rounded-lg">
              <Leaf className="text-primary size-4" aria-hidden />
            </span>
            <p className="text-sm font-semibold">Assistente agronômico</p>
          </div>
          <button
            type="button"
            onClick={fechar}
            aria-label="Fechar assistente"
            className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-lg p-1.5 transition-colors"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <ListaMensagens />
        <CampoMensagem />
      </DialogContentAncorado>
    </Dialog>
  )
}
