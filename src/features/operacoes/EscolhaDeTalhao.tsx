import type { Fazenda, Talhao } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatarArea } from '@/lib/formatadores'

interface EscolhaDeTalhaoProps {
  readonly fazendas: readonly Fazenda[]
  readonly talhoesDaFazenda: readonly Talhao[]
  readonly fazendaEscolhida: number | null
  readonly talhaoEscolhido: number | null
  readonly aoEscolherFazenda: (id: number) => void
  readonly aoEscolherTalhao: (id: number) => void
}

/**
 * Fazenda e depois talhão, para quando quem abriu o diálogo não sabe o talhão. Fica fora do
 * formulário do react-hook-form de propósito: o talhão define a QUAL registro a operação
 * pertence e de onde sai o ciclo, não é um campo do payload como os demais.
 */
export function EscolhaDeTalhao({
  fazendas,
  talhoesDaFazenda,
  fazendaEscolhida,
  talhaoEscolhido,
  aoEscolherFazenda,
  aoEscolherTalhao,
}: EscolhaDeTalhaoProps) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="operacao-fazenda">Fazenda</Label>
        {/*
            String vazia, e não `undefined`, para "nada escolhido": com
            undefined o Select nasce não-controlado e passa a controlado na
            primeira escolha, o que o React acusa em aviso de console.
          */}
        <Select
          value={fazendaEscolhida === null ? '' : String(fazendaEscolhida)}
          onValueChange={(valor) => aoEscolherFazenda(Number(valor))}
        >
          <SelectTrigger id="operacao-fazenda" aria-label="Fazenda">
            <SelectValue placeholder="Selecione a fazenda" />
          </SelectTrigger>
          <SelectContent>
            {fazendas.map((fazenda) => (
              <SelectItem key={fazenda.id} value={String(fazenda.id)}>
                {fazenda.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="operacao-talhao">Talhão</Label>
        <Select
          value={talhaoEscolhido === null ? '' : String(talhaoEscolhido)}
          onValueChange={(valor) => aoEscolherTalhao(Number(valor))}
          disabled={fazendaEscolhida === null}
        >
          <SelectTrigger id="operacao-talhao" aria-label="Talhão">
            <SelectValue
              placeholder={
                fazendaEscolhida === null
                  ? 'Escolha a fazenda antes'
                  : 'Selecione o talhão'
              }
            />
          </SelectTrigger>
          <SelectContent>
            {talhoesDaFazenda.map((talhao) => (
              <SelectItem key={talhao.id} value={String(talhao.id)}>
                {talhao.name}
                {talhao.area ? ` (${formatarArea(talhao.area)})` : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {fazendaEscolhida !== null && talhoesDaFazenda.length === 0 && (
          <p className="text-muted-foreground text-xs">
            Esta fazenda ainda não tem talhão cadastrado.
          </p>
        )}
      </div>
    </div>
  )
}
