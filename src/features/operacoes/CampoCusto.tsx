import type { ComponentProps } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface CampoCustoProps extends Omit<ComponentProps<typeof Input>, 'id' | 'type'> {
  readonly id: string
  readonly erro?: string
}

/**
 * Custo da operação em reais, digitado como no Brasil ("1.234,50"). Em branco é "sem custo",
 * nunca zero. A dica diz o que entra e o que o servidor soma sozinho, para não digitar duas vezes.
 */
export function CampoCusto({ id, erro, ...props }: CampoCustoProps) {
  const dica = `dica-${id}`
  return (
    <div className="space-y-2 sm:max-w-xs">
      <Label htmlFor={id}>Custo da operação (R$)</Label>
      <Input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off" // design-ok: valor em reais, não há o que o navegador preencher
        placeholder="0,00"
        invalid={!!erro}
        aria-describedby={erro ? `${dica} erro-${id}` : dica}
        {...props}
      />
      <p id={dica} className="text-meta text-muted-foreground">
        Serviço, combustível, mão de obra e máquina. Os insumos do estoque com preço
        entram sozinhos ao finalizar.
      </p>
      {erro && (
        <p
          id={`erro-${id}`}
          role="alert"
          className="text-meta text-destructive-strong font-medium"
        >
          {erro}
        </p>
      )}
    </div>
  )
}
