import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Escolha } from '@/api/assistente'
import { useAcoesAssistente } from './useAcoesAssistente'

interface EscolhasMensagemProps {
  readonly itens: Escolha[]
  /** Só a pergunta mais recente aceita resposta; as antigas ficam só como registro. */
  readonly ativa: boolean
}

export function EscolhasMensagem({ itens, ativa }: EscolhasMensagemProps) {
  const { enviar } = useAcoesAssistente()
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const travada = !ativa || escolhida !== null

  return (
    <div role="group" aria-label="Opções de resposta" className="mt-2 flex flex-wrap gap-2">
      {itens.map((item) => (
        <Button
          key={item.valor}
          size="sm"
          variant="secondary"
          disabled={travada}
          aria-pressed={escolhida === item.valor}
          className="h-auto max-w-full min-h-9 py-1.5 text-left whitespace-normal [overflow-wrap:anywhere] aria-pressed:border-primary aria-pressed:text-primary disabled:aria-pressed:opacity-100"
          onClick={() => {
            setEscolhida(item.valor)
            enviar(item.valor)
          }}
        >
          {item.rotulo}
        </Button>
      ))}
    </div>
  )
}
