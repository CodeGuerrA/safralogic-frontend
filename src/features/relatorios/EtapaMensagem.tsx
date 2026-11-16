import { FormSection } from '@/components/ui/form-section'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { MODELOS_DE_MENSAGEM, type IdModelo } from './modelosDeMensagem'

const LIMITE_ASSUNTO = 150
const LIMITE_MENSAGEM = 5000

interface EtapaMensagemProps {
  readonly modelo: IdModelo
  readonly assunto: string
  readonly mensagem: string
  readonly aoEscolherModelo: (id: IdModelo) => void
  readonly aoEditarAssunto: (valor: string) => void
  readonly aoEditarMensagem: (valor: string) => void
}

/** A etapa 2 do envio: o modelo, o assunto e a mensagem. Quem decide o estado é o hook do envio. */
export function EtapaMensagem({
  modelo,
  assunto,
  mensagem,
  aoEscolherModelo,
  aoEditarAssunto,
  aoEditarMensagem,
}: EtapaMensagemProps) {
  return (
      <FormSection
        number={2}
        title="Mensagem"
        description="Escolha um modelo e ajuste o texto. A saudação e a sua assinatura entram sozinhas."
      >
        <div className="space-y-2">
          <p id="envio-modelo-rotulo" className="text-corpo font-medium">
            Modelo de mensagem
          </p>
          <div role="radiogroup" aria-labelledby="envio-modelo-rotulo" className="flex flex-wrap gap-2">
            {MODELOS_DE_MENSAGEM.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={modelo === item.id}
                onClick={() => aoEscolherModelo(item.id)}
                className={cn(
                  'text-corpo rounded-controle min-h-11 border px-4 font-medium transition-colors',
                  modelo === item.id
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-input bg-card text-muted-foreground hover:bg-muted',
                )}
              >
                {item.rotulo}
              </button>
            ))}
          </div>
          <p className="text-meta text-muted-foreground">Trocar o modelo refaz o texto da mensagem.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="envio-assunto">Assunto</Label>
          <Input
            id="envio-assunto"
            value={assunto}
            maxLength={LIMITE_ASSUNTO}
            onChange={(e) => aoEditarAssunto(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="envio-mensagem">Mensagem</Label>
          <Textarea
            id="envio-mensagem"
            value={mensagem}
            maxLength={LIMITE_MENSAGEM}
            onChange={(e) => aoEditarMensagem(e.target.value)}
            className="field-sizing-content max-h-80 min-h-40"
          />
          <p className="text-meta text-muted-foreground text-right tabular-nums">
            {mensagem.length.toLocaleString('pt-BR')} de {LIMITE_MENSAGEM.toLocaleString('pt-BR')} caracteres
          </p>
        </div>
      </FormSection>
  )
}
