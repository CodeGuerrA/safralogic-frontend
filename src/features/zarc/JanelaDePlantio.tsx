import { useState, type ReactNode } from 'react'
import { EstadoErro } from '@/components/EstadoErro'
import { Skeleton } from '@/components/ui/skeleton'
import { Superficie, SuperficieTitulo } from '@/components/ui/superficie'
import { hojeIso } from '@/relogio'
import { ConteudoDaJanela } from './ConteudoDaJanela'
import { useJanelaPlantio } from './data/janelaPlantio'
import { usePlantioAgendado } from './data/plantioAgendado'

interface JanelaDePlantioProps {
  readonly talhaoId: number
  /** Para o link "Conferir a fazenda" quando a cidade não está na tabela. */
  readonly fazendaId?: number
  /** Abre a edição do talhão, onde se informa a cultura. */
  readonly aoDefinirCultura?: () => void
  /** A safra em andamento; com ela a janela mostra e muda o plano de plantio. */
  readonly safraAtivaId?: number
  /** Hoje em ISO; só os testes passam. */
  readonly hoje?: string
}

/**
 * Janela de plantio do talhão pelo ZARC (Zoneamento Agrícola de Risco Climático): a régua dos 36
 * decêndios do ano com o risco de perda de cada um, para a cultura do talhão, o município da fazenda
 * e o grupo de solo do laudo. Marca hoje e o plantio agendado. Nunca inventa: faltou cultura,
 * município ou solo, diz o que falta e o que fazer.
 */
export function JanelaDePlantio({
  talhaoId,
  fazendaId,
  aoDefinirCultura,
  safraAtivaId,
  hoje = hojeIso(),
}: JanelaDePlantioProps) {
  const [soloEscolhido, setSoloEscolhido] = useState<number | undefined>(undefined)
  const janela = useJanelaPlantio(talhaoId, soloEscolhido)
  const plantioAgendado = usePlantioAgendado(talhaoId, hoje)

  let corpo: ReactNode
  if (janela.isError) {
    corpo = (
      <EstadoErro
        titulo="Não deu para carregar a janela de plantio"
        erro={janela.error}
        aoTentarDeNovo={() => void janela.refetch()}
      />
    )
  } else if (!janela.data) {
    corpo = <Carregando />
  } else {
    corpo = (
      <ConteudoDaJanela
        talhaoId={talhaoId}
        janela={janela.data}
        soloEscolhido={soloEscolhido}
        aoEscolherSolo={setSoloEscolhido}
        fazendaId={fazendaId}
        aoDefinirCultura={aoDefinirCultura}
        safraAtivaId={safraAtivaId}
        hoje={hoje}
        plantioAgendado={plantioAgendado}
      />
    )
  }

  return (
    <Superficie aria-label="Janela de plantio" role="region">
      <SuperficieTitulo titulo="Janela de plantio" />
      <div className="px-4 py-4 sm:px-6 sm:py-5">{corpo}</div>
    </Superficie>
  )
}

function Carregando() {
  return (
    <div className="space-y-3" role="status" aria-label="Carregando a janela de plantio">
      <Skeleton className="h-6 w-56" />
      <Skeleton className="h-24 w-full" />
    </div>
  )
}
