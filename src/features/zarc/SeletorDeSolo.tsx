import { useState } from 'react'
import { toast } from 'sonner'
import type { JanelaPlantio } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { descricaoDoSolo } from './descricaoDoSolo'
import { mensagemDoErroZarc } from './data/mensagemDoErro'
import { useSalvarPerfilZarc } from './data/perfilZarc'

const SOLO_DO_LAUDO = 'laudo'

interface SeletorDeSoloProps {
  readonly talhaoId: number
  readonly janela: JanelaPlantio
  readonly soloEscolhido: number | undefined
  readonly aoEscolherSolo: (codigo: number | undefined) => void
  readonly comRotulo?: boolean
}

/**
 * Rótulo do solo no seletor: o grupo do laudo e o salvo no talhão aparecem escritos.
 *
 * Com o solo vindo do laudo, escolher outro grupo só consulta a janela (`aoEscolherSolo`). Sem laudo que
 * resolva (falta dado, ou o solo já é o salvo), a escolha fica salva no talhão e vale na janela, no plano,
 * na avaliação e no alerta.
 */
export function SeletorDeSolo({
  talhaoId,
  janela,
  soloEscolhido,
  aoEscolherSolo,
  comRotulo = true,
}: SeletorDeSoloProps) {
  const salvar = useSalvarPerfilZarc(talhaoId)
  const [pendente, setPendente] = useState<number | undefined>(undefined)
  const salvaNoTalhao = janela.soilSource !== 'LAB_REPORT' && soloEscolhido === undefined
  const soloSalvo = janela.profile?.soilCode ?? undefined

  const usado = janela.crops[0]?.soilGroup
  const valor =
    pendente !== undefined
      ? String(pendente)
      : soloEscolhido !== undefined
        ? String(soloEscolhido)
        : janela.soilSource === 'LAB_REPORT'
          ? SOLO_DO_LAUDO
          : soloSalvo !== undefined
            ? String(soloSalvo)
            : ''

  function gravar(codigo: number) {
    setPendente(codigo)
    salvar.mutate(
      {
        management: janela.profile?.management ?? 'SEQUEIRO',
        managementLevel: janela.profile?.managementLevel ?? null,
        soilCode: codigo,
      },
      {
        onSuccess: () => toast.success('Grupo de solo salvo no talhão'),
        onError: (erro) =>
          toast.error(
            mensagemDoErroZarc(erro, 'Não foi possível salvar o grupo de solo.'),
            { action: { label: 'Tentar de novo', onClick: () => gravar(codigo) } },
          ),
        onSettled: () => setPendente(undefined),
      },
    )
  }

  function escolher(novo: string) {
    if (novo === SOLO_DO_LAUDO) return aoEscolherSolo(undefined)
    if (salvaNoTalhao) return gravar(Number(novo))
    aoEscolherSolo(Number(novo))
  }

  return (
    <div className="space-y-2">
      {comRotulo && <Label htmlFor="janela-solo">Grupo de solo</Label>}
      <Select value={valor} onValueChange={escolher} disabled={salvar.isPending}>
        <SelectTrigger
          id="janela-solo"
          aria-label={comRotulo ? undefined : 'Grupo de solo'}
          className="w-full sm:max-w-xs"
        >
          <SelectValue placeholder="Escolha o grupo de solo" />
        </SelectTrigger>
        <SelectContent>
          {janela.soilSource === 'LAB_REPORT' && usado && (
            <SelectItem value={SOLO_DO_LAUDO} descricao={descricaoDoSolo(usado.code)}>
              Do laudo: {usado.label}
            </SelectItem>
          )}
          {soloEscolhido !== undefined && janela.soilSource === 'INFORMED' && (
            <SelectItem value={SOLO_DO_LAUDO}>Voltar ao do laudo</SelectItem>
          )}
          {janela.soilOptions.map((grupo) => (
            <SelectItem
              key={grupo.code}
              value={String(grupo.code)}
              descricao={descricaoDoSolo(grupo.code)}
            >
              {salvaNoTalhao && grupo.code === soloSalvo
                ? `${grupo.label}, salvo no talhão`
                : grupo.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
