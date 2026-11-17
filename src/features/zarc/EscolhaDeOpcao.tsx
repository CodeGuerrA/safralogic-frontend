import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface EscolhaDeOpcaoProps {
  readonly id: string
  readonly rotulo: string
  readonly valor: string
  readonly opcoes: readonly { valor: string; texto: string }[]
  readonly aoEscolher: (valor: string) => void
}

/** Seletor com rótulo para leitor de tela; o rótulo visível é o do próprio dado. */
export function EscolhaDeOpcao({
  id,
  rotulo,
  valor,
  opcoes,
  aoEscolher,
}: EscolhaDeOpcaoProps) {
  return (
    <Select value={valor} onValueChange={aoEscolher}>
      <SelectTrigger id={id} aria-label={rotulo} className="w-full sm:max-w-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {opcoes.map((opcao) => (
          <SelectItem key={opcao.valor} value={opcao.valor}>
            {opcao.texto}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
