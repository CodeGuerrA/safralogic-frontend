import { useState } from 'react'
import { Monitor, Smartphone } from 'lucide-react'
import { cn } from '@/lib/utils'

type Aparelho = 'computador' | 'celular'

const APARELHOS: readonly { id: Aparelho; rotulo: string; icone: typeof Monitor }[] = [
  { id: 'computador', rotulo: 'Computador', icone: Monitor },
  { id: 'celular', rotulo: 'Celular', icone: Smartphone },
]

interface PreviaDoEmailProps {
  readonly html: string
}

/**
 * O e-mail como o servidor monta, o mesmo HTML do envio. Vai num iframe com `sandbox` vazio: sem
 * scripts, sem formulários e sem acesso à página, e o texto do usuário já chega escapado do backend.
 * A alternância só muda a largura da janela (600 px no computador, 375 px no celular).
 */
export function PreviaDoEmail({ html }: PreviaDoEmailProps) {
  const [aparelho, setAparelho] = useState<Aparelho>('computador')
  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Ver a prévia no" className="flex gap-2">
        {APARELHOS.map(({ id, rotulo, icone: Icone }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={aparelho === id}
            onClick={() => setAparelho(id)}
            className={cn(
              'text-corpo rounded-controle flex min-h-11 flex-1 items-center justify-center gap-2 border px-3 font-medium transition-colors sm:flex-none sm:px-4',
              aparelho === id
                ? 'border-primary bg-primary/10 text-foreground'
                : 'border-input bg-card text-muted-foreground hover:bg-muted',
            )}
          >
            <Icone className="size-4" aria-hidden />
            {rotulo}
          </button>
        ))}
      </div>
      <div className="bg-muted/60 border-border rounded-controle flex justify-center overflow-x-auto border p-3">
        <iframe
          title="Prévia do e-mail como o produtor vai ver"
          sandbox=""
          srcDoc={html}
          className={cn(
            'h-[28rem] w-full border-0 bg-white',
            aparelho === 'computador' ? 'max-w-[600px]' : 'max-w-[375px]',
          )}
        />
      </div>
    </div>
  )
}
