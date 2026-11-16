import { Lock } from 'lucide-react'
import type { Ciclo } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { avisoDeSomenteLeitura, safraEncerrada } from './safras'

interface SeletorDeSafraProps {
  readonly ciclos: readonly Ciclo[]
  readonly selecionada: Ciclo
  readonly aoEscolher: (id: number) => void
  /** Escreve o aviso de só leitura ao lado, nas abas que listam registros da safra. */
  readonly mostrarAvisoDeLeitura: boolean
}

/**
 * Troca da safra que a ficha mostra. O estado de cada safra vai escrito na opção
 * ("em andamento", "encerrada"), e a safra encerrada diz em texto que só se lê.
 */
export function SeletorDeSafra({
  ciclos,
  selecionada,
  aoEscolher,
  mostrarAvisoDeLeitura,
}: SeletorDeSafraProps) {
  return (
    <div className="border-border flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-3 sm:px-6">
      <Label htmlFor="seletor-de-safra">Safra</Label>
      <Select value={String(selecionada.id)} onValueChange={(v) => aoEscolher(Number(v))}>
        <SelectTrigger id="seletor-de-safra" className="w-full sm:w-80">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ciclos.map((c) => (
            <SelectItem key={c.id} value={String(c.id)}>
              {c.name}, {c.status === 'ACTIVE' ? 'em andamento' : 'encerrada'}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {mostrarAvisoDeLeitura && safraEncerrada(selecionada) && (
        <p className="text-corpo text-muted-foreground flex items-center gap-2">
          <Lock className="size-4 shrink-0" aria-hidden />
          {avisoDeSomenteLeitura(selecionada)}
        </p>
      )}
    </div>
  )
}
