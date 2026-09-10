import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { AmostraFormData } from './schemas'

interface CamposAmostraSoloProps {
  readonly idPrefixo: string
  readonly register: UseFormRegister<never>
  readonly errors: FieldErrors
}

interface CampoTeor {
  readonly nome: keyof AmostraFormData
  readonly rotulo: string
  readonly exemplo: string
  readonly ajuda?: string
}

const CAMPOS: readonly CampoTeor[] = [
  { nome: 'calcium', rotulo: 'Cálcio (Ca²⁺)', exemplo: '2,5' },
  { nome: 'magnesium', rotulo: 'Magnésio (Mg²⁺)', exemplo: '1,2' },
  { nome: 'potassium', rotulo: 'Potássio (K⁺)', exemplo: '0,3' },
  {
    nome: 'sodium',
    rotulo: 'Sódio (Na⁺)',
    exemplo: '0,1',
    ajuda: 'Opcional. Entra na soma de bases quando informado.',
  },
  {
    nome: 'aluminum',
    rotulo: 'Alumínio (Al³⁺)',
    exemplo: '0,4',
    ajuda: 'Opcional. Sem ele, a CTC efetiva e o m% não são calculados.',
  },
  { nome: 'potentialAcidity', rotulo: 'Acidez potencial (H+Al)', exemplo: '6,0' },
]

/**
 * Campos do laudo, compartilhados pelas abas de índices e de calagem — as duas
 * leem a mesma análise, então duplicar o formulário só criaria duas versões da
 * mesma regra de validação.
 */
export function CamposAmostraSolo({
  idPrefixo,
  register,
  errors,
}: CamposAmostraSoloProps) {
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefixo}-unit`}>Unidade dos teores</Label>
        <select
          id={`${idPrefixo}-unit`}
          className="border-input bg-card focus-visible:border-primary focus-visible:ring-primary/20 h-11 w-full rounded-lg border px-3 text-sm transition-colors focus-visible:ring-4 focus-visible:outline-none"
          {...register('unit' as never)}
        >
          <option value="CMOLC_DM3">cmolc/dm³</option>
          <option value="MMOLC_DM3">mmolc/dm³</option>
        </select>
        <p className="text-muted-foreground text-xs">
          Confira no cabeçalho do laudo. Trocar a unidade muda a dose em dez vezes.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {CAMPOS.map((campo) => {
          const erro = errors[campo.nome]?.message as string | undefined
          const idCampo = `${idPrefixo}-${campo.nome}`
          return (
            <div key={campo.nome} className="space-y-2">
              <Label htmlFor={idCampo}>{campo.rotulo}</Label>
              <Input
                id={idCampo}
                type="number"
                step="0.01"
                inputMode="decimal"
                placeholder={campo.exemplo}
                invalid={!!erro}
                aria-describedby={erro ? `${idCampo}-erro` : undefined}
                className="tabular-nums"
                {...register(campo.nome as never)}
              />
              {campo.ajuda && !erro && (
                <p className="text-muted-foreground text-xs">{campo.ajuda}</p>
              )}
              {erro && (
                <p id={`${idCampo}-erro`} role="alert" className="text-destructive text-xs">
                  {erro}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
