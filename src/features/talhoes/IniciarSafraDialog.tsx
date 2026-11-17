import { useId, useState, type SubmitEvent } from 'react'
import type { Ciclo } from '@/api/tipos'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { DentroDaSuperficie } from '@/components/ui/moldura'
import { mensagemDoErro } from '@/data/erro-da-api'
import { hojeIso } from '@/relogio'
import { useGravarPlanoDaEscolha } from '@/features/zarc/data/useGravarPlanoDaEscolha'
import { PlanejarPlantio } from '@/features/zarc/PlanejarPlantio'
import type { EscolhaDoPlantio, PlanoParaGravar } from '@/features/zarc/planoDaEscolha'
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
const MENSAGEM_SEM_DATA =
  'Informe a data prevista do plantio para o grupo escolhido, ou escolha Planejar depois.'
const MENSAGEM_SEM_GRUPO =
  'Escolha o grupo da cultivar para a data prevista, ou escolha Planejar depois.'

const MENSAGEM_PLANO_FALHOU =
  'A safra foi iniciada, mas o plano de plantio não foi salvo.'
const MENSAGEM_DA_FALTA = { grupo: MENSAGEM_SEM_GRUPO, data: MENSAGEM_SEM_DATA } as const
const MENSAGEM_PADRAO_DO_PLANO =
  'Tente de novo ou feche e planeje pela janela de plantio do talhão.'

/**
 * Início da safra em dois passos. Passo 1: o dia vem preenchido com hoje e pode voltar no tempo (a
 * safra que já começou no campo), nunca avançar; o limite vale no campo (`max`) e na conferência do
 * envio, e o 422 do servidor cai na mesma mensagem, junto do campo. Passo 2: planejar o plantio com
 * a janela do ZARC do talhão; é opcional, e o plano só é gravado depois de a safra existir.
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
  const gravacao = useGravarPlanoDaEscolha(
    talhaoId,
    MENSAGEM_DA_FALTA,
    MENSAGEM_PADRAO_DO_PLANO,
  )
  const hoje = hojeIso()
  const [passo, setPasso] = useState<1 | 2>(1)
  const [data, setData] = useState(hoje)
  const [escolha, setEscolha] = useState<EscolhaDoPlantio | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [erroApi, setErroApi] = useState<string | null>(null)
  // A safra criada no passo 2: se o plano falhar, o modal fica e só o plano é tentado de novo.
  const [safraIniciada, setSafraIniciada] = useState<Ciclo | null>(null)
  // Reabrir recomeça de hoje, sem sobra da data digitada antes.
  const [aberturaVista, setAberturaVista] = useState(false)
  if (aberturaVista !== aberto) {
    setAberturaVista(aberto)
    if (aberto) {
      setPasso(1)
      setData(hojeIso())
      setEscolha(null)
      setErro(null)
      setErroApi(null)
      setSafraIniciada(null)
      gravacao.reiniciarFoco()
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
    if (passo === 1) {
      setPasso(2)
      return
    }
    const decisao = gravacao.conferir(escolha)
    if ('falta' in decisao) {
      setErroApi(decisao.falta)
      return
    }
    if (safraIniciada) {
      gravarPlano(safraIniciada, decisao.plano)
      return
    }
    iniciar.mutate(data, {
      onSuccess: (safra) => {
        setSafraIniciada(safra)
        gravarPlano(safra, decisao.plano)
      },
      onError: (error) => {
        if (inicioNoFuturo(error)) {
          setPasso(1)
          setErro(MENSAGEM_FUTURO)
        } else setErroApi(mensagemDoErro(error, 'Não foi possível iniciar a safra.'))
      },
    })
  }

  /** Sem plano, a safra está pronta; com plano, só fecha se ele gravar, e senão fica no passo 2. */
  function gravarPlano(safra: Ciclo, plano: PlanoParaGravar | null) {
    if (!plano) {
      aoMudarAberto(false)
      aoSalvar(safra)
      return
    }
    gravacao.gravar(safra.id, plano, {
      aoGravar: () => {
        aoMudarAberto(false)
        aoSalvar(safra)
      },
      aoFalhar: (mensagem) => setErroApi(`${MENSAGEM_PLANO_FALHOU} ${mensagem}`),
    })
  }

  /** Fechar com a safra já criada avisa quem chamou, para a tela mostrar a safra nova. */
  function mudarAberto(novo: boolean) {
    if (!novo && safraIniciada) aoSalvar(safraIniciada)
    aoMudarAberto(novo)
  }

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={mudarAberto}
      titulo="Iniciar safra"
      descricao={
        passo === 1
          ? `Passo 1 de 2: o início${cultura ? ` da safra de ${cultura}` : ''}`
          : 'Passo 2 de 2: o plano de plantio, se já souber'
      }
      rotuloPrincipal={
        passo === 1 ? 'Continuar' : safraIniciada ? 'Salvar plano' : 'Iniciar safra'
      }
      aoEnviar={enviar}
      aoVoltar={
        passo === 2 && !safraIniciada
          ? () => {
              setErroApi(null)
              setPasso(1)
            }
          : undefined
      }
      enviando={iniciar.isPending || gravacao.gravando}
      alterado={!safraIniciada && (passo === 2 || data !== hoje)}
      oQueSePerde="o início da safra"
      erro={erroApi}
      largura={passo === 2 ? 'larga' : 'normal'}
    >
      {passo === 2 ? (
        <DentroDaSuperficie.Provider value>
          <PlanejarPlantio
            talhaoId={talhaoId}
            aoMudar={(nova) => {
              setEscolha(nova)
              setErroApi(null)
            }}
            focarConfirmacao={gravacao.pedidosDeFoco}
            comPlanejarDepois
            hoje={hoje}
          />
        </DentroDaSuperficie.Provider>
      ) : (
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
      )}
    </ModalPadrao>
  )
}
