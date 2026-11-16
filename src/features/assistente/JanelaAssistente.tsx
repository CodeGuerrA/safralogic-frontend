import { X } from 'lucide-react'
import { SimboloSafraLogic } from '@/components/layout/MarcaSafraLogic'
import { Dialog, DialogContentAncorado } from '@/components/ui/dialog'
import { useAssistente } from './useAssistente'
import { useAcoesAssistente } from './useAcoesAssistente'
import { ListaMensagens } from './ListaMensagens'
import { focarBotaoAssistente } from './assistente-context'
import { CampoMensagem } from './CampoMensagem'

export function JanelaAssistente() {
  const { aberto } = useAssistente()
  const { fechar } = useAcoesAssistente()

  return (
    <Dialog open={aberto} onOpenChange={(valor) => !valor && fechar()} modal={false}>
      {/* Não é modal de propósito: o usuário continua navegando o app com a janela aberta. */}
      <DialogContentAncorado
        onInteractOutside={(evento) => evento.preventDefault()}
        // Sem Dialog.Trigger (o botão fica no menu ou no cabeçalho), o Radix não sabe
        // para onde devolver o foco ao fechar: devolve ao botão que está à vista.
        onCloseAutoFocus={(evento) => {
          evento.preventDefault()
          focarBotaoAssistente()
        }}
        aria-label="Assistente agronômico"
        className="bg-card border-border janela-assistente"
      >
        <div className="border-border flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2.5">
            {/* Mesma placa da marca em fundo claro (MarcaSafraLogic sobre="claro"), em 32 px. */}
            <span className="bg-sidebar text-sidebar-active rounded-controle grid size-8 shrink-0 place-items-center">
              <SimboloSafraLogic />
            </span>
            <p className="text-sm font-semibold">Assistente agronômico</p>
          </div>
          <button
            type="button"
            onClick={fechar}
            aria-label="Fechar assistente"
            className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-9 place-items-center rounded-lg transition-colors max-lg:size-11"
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
