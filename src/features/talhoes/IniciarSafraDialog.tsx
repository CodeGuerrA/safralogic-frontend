import { useId, useState, type SubmitEvent } from 'react'
import type { Ciclo } from '@/api/tipos'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { mensagemDoErro } from '@/data/erro-da-api'
import { hojeIso } from '@/relogio'
import { inicioNoFuturo, useIniciarSafra } from './data/safras'

interface IniciarSafraDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly talhaoId: number
  /** A cultura do talhão, que dá o nome à safra. */
  readonly cultura: string | null
  readonly aoSalvar: (safra: Ciclo) => void
}

const MENSAGEM_FUTURO = 'A safra não pode começar no futuro.'
const MENSAGEM_VAZIO = 'Informe o dia em que a safra começou.'

/**
 * Início da safra: o dia vem preenchido com hoje e pode voltar no tempo (a safra que já começou no
 * campo), nunca avançar. O limite vale no campo (`max`) e na conferência do envio; o 422 do servidor
 * cai na mesma mensagem, junto do campo.
 */
export function IniciarSafraDialog({
  aberto,
  aoMudarAberto,
  talhaoId,
  cultura,
  aoSalvar,
}: IniciarSafraDialogProps) {
  const idCampo = useId()
  const iniciar = useIniciarSafra(talhaoId)
  const hoje = hojeIso()
  const [data, setData] = useState(hoje)
  const [erro, setErro] = useState<string | null>(null)
  const [erroApi, setErroApi] = useState<string | null>(null)
  // Reabrir recomeça de hoje, sem sobra da data digitada antes.
  const [aberturaVista, setAberturaVista] = useState(false)
  if (aberturaVista !== aberto) {
    setAberturaVista(aberto)
    if (aberto) {
      setData(hojeIso())
      setErro(null)
      setErroApi(null)
    }
  }

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!data) {
      setErro(MENSAGEM_VAZIO)
      return
    }
    if (data > hoje) {
      setErro(MENSAGEM_FUTURO)
      return
    }
    setErro(null)
    setErroApi(null)
    iniciar.mutate(data, {
      onSuccess: (safra) => {
        aoMudarAberto(false)
        aoSalvar(safra)
      },
      onError: (error) => {
        if (inicioNoFuturo(error)) setErro(MENSAGEM_FUTURO)
        else setErroApi(mensagemDoErro(error, 'Não foi possível iniciar a safra.'))
      },
    })
  }

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo="Iniciar safra"
      descricao={cultura ? `Safra de ${cultura}` : undefined}
      rotuloPrincipal="Iniciar safra"
      aoEnviar={enviar}
      enviando={iniciar.isPending}
      erro={erroApi}
    >
      <div className="space-y-2 sm:max-w-xs">
        <Label htmlFor={idCampo}>Início da safra</Label>
        <Input
          id={idCampo}
          type="date"
          value={data}
          max={hoje}
          invalid={!!erro}
          aria-describedby={erro ? `${idCampo}-erro` : undefined}
          onChange={(e) => {
            setData(e.target.value)
            setErro(null)
          }}
        />
        {erro && (
          <p
            id={`${idCampo}-erro`}
            role="alert"
            className="text-meta text-destructive-strong font-medium"
          >
            {erro}
          </p>
        )}
      </div>
    </ModalPadrao>
  )
}
