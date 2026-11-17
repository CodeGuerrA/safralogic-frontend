import { useState, type SubmitEvent } from 'react'
import { AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import type { JanelaPlantio } from '@/api/tipos'
import { Dado } from '@/components/ResumoDaFicha'
import { Button } from '@/components/ui/button'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { DentroDaSuperficie } from '@/components/ui/moldura'
import { formatarData } from '@/lib/formatadores'
import { consequenciaDaAvaliacao } from './consequencia'
import { useGravarPlanoDaEscolha } from './data/useGravarPlanoDaEscolha'
import { PlanejarPlantio } from './PlanejarPlantio'
import type { EscolhaDoPlantio } from './planoDaEscolha'

interface PlanoDaSafraProps {
  readonly talhaoId: number
  /** A safra em andamento do talhão; o plano de plantio é dela. */
  readonly safraId: number
  readonly janela: JanelaPlantio
}

const MENSAGEM_SEM_ESCOLHA = 'Escolha o grupo da cultivar e a data prevista de plantio.'
const MENSAGEM_DA_FALTA = {
  grupo: 'Escolha o grupo da cultivar.',
  data: 'Informe a data prevista de plantio.',
} as const
const MENSAGEM_DA_FALHA = 'Não foi possível salvar o plano de plantio. Tente de novo.'

/** O nome do grupo como a tábua o chama; o código só quando a janela atual não tem o grupo. */
function nomeDoGrupo(janela: JanelaPlantio, codigo: number): string {
  const ciclo = janela.crops.flatMap((c) => c.cycles).find((c) => c.cycleCode === codigo)
  return ciclo?.cycleLabel ?? `Grupo de código ${codigo}`
}

/**
 * A linha "Plano da safra" da janela de plantio: o grupo da cultivar e a data prevista, com o
 * veredito do ZARC escrito, e a ação de planejar ou mudar o plano, no lugar onde se decide. O
 * modal grava pelo rodapé; o formulário só devolve a escolha.
 */
export function PlanoDaSafra({ talhaoId, safraId, janela }: PlanoDaSafraProps) {
  const gravacao = useGravarPlanoDaEscolha(talhaoId, MENSAGEM_DA_FALTA, MENSAGEM_DA_FALHA)
  const [aberto, setAberto] = useState(false)
  const [escolha, setEscolha] = useState<EscolhaDoPlantio | null>(null)
  const [erroLocal, setErroLocal] = useState<string | null>(null)
  const plano = janela.plan
  const fora = plano?.evaluation.status === 'OUT_OF_WINDOW'
  const alterado =
    escolha !== null &&
    (escolha.data !== (plano?.plannedPlantingDate ?? '') ||
      // Grupo escolhido sozinho (talhão com um grupo só) não é alteração da pessoa.
      ((plano !== undefined || escolha.data !== '') &&
        escolha.codigoDoCiclo !== (plano?.cultivarCycleCode ?? null)))

  function abrir() {
    // Reabrir recomeça limpo: sem erro nem escolha da vez anterior.
    setEscolha(null)
    setErroLocal(null)
    gravacao.esquecerFalha()
    setAberto(true)
  }

  function salvar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault()
    const decisao = gravacao.conferir(escolha)
    if ('falta' in decisao) {
      setErroLocal(decisao.falta)
      return
    }
    if (!decisao.plano) {
      setErroLocal(MENSAGEM_SEM_ESCOLHA)
      return
    }
    setErroLocal(null)
    gravacao.gravar(safraId, decisao.plano, {
      aoGravar: () => {
        toast.success('Plano de plantio salvo')
        setAberto(false)
      },
    })
  }

  return (
    <>
      <Dado rotulo="Plano da safra">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          {plano ? (
            <span className="min-w-0">
              {nomeDoGrupo(janela, plano.cultivarCycleCode)}
            </span>
          ) : (
            <span className="text-muted-foreground font-normal">
              Sem plano de plantio
            </span>
          )}
          <Button type="button" variant="secondary" className="shrink-0" onClick={abrir}>
            {plano ? 'Mudar o plano' : 'Planejar o plantio'}
          </Button>
        </div>
      </Dado>
      {plano && (
        <>
          <Dado rotulo="Plantio previsto">{formatarData(plano.plannedPlantingDate)}</Dado>
          <Dado rotulo="Situação no ZARC">
            <span
              className={
                fora
                  ? 'text-warning-strong flex items-start gap-2'
                  : 'text-muted-foreground font-normal'
              }
            >
              {fora && <AlertTriangle className="mt-1 size-4 shrink-0" aria-hidden />}
              <span>{consequenciaDaAvaliacao(plano.evaluation)}</span>
            </span>
          </Dado>
        </>
      )}
      <ModalPadrao
        aberto={aberto}
        aoMudarAberto={setAberto}
        titulo="Planejar o plantio"
        rotuloPrincipal="Salvar plano"
        aoEnviar={salvar}
        enviando={gravacao.gravando}
        erro={erroLocal ?? gravacao.falha}
        alterado={alterado}
        oQueSePerde="o plano"
        largura="larga"
      >
        <DentroDaSuperficie.Provider value>
          <PlanejarPlantio
            talhaoId={talhaoId}
            aoMudar={(nova) => {
              setEscolha(nova)
              setErroLocal(null)
              gravacao.esquecerFalha()
            }}
            focarConfirmacao={gravacao.pedidosDeFoco}
          />
        </DentroDaSuperficie.Provider>
      </ModalPadrao>
    </>
  )
}
