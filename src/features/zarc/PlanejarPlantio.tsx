import { type ReactNode } from 'react'
import { SearchX } from 'lucide-react'
import type { JanelaPlantio } from '@/api/tipos'
import { Aviso } from '@/components/Aviso'
import { EstadoErro } from '@/components/EstadoErro'
import { useMoldura } from '@/components/ui/moldura'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { hojeIso } from '@/relogio'
import { indisponibilidadeDaJanela } from './consequencia'
import { useJanelaPlantio } from './data/janelaPlantio'
import { FormularioDoPlano } from './FormularioDoPlano'

import type { EscolhaDoPlantio } from './planoDaEscolha'

export type { EscolhaDoPlantio }

interface PlanejarPlantioProps {
  readonly talhaoId: number
  /** Nada é gravado aqui: a escolha sai por `aoMudar` e quem chama grava, pelo rodapé dele. */
  readonly aoMudar?: (escolha: EscolhaDoPlantio) => void
  /**
   * Contador: cada vez que sobe, o foco vai para a caixa "Entendi" (quem grava o aumenta ao
   * recusar o plano por falta da confirmação). Zero ou igual ao anterior não faz nada.
   */
  readonly focarConfirmacao?: number
  /**
   * Oferece "Planejar depois" como primeira opção, marcada enquanto não há plano: para quem grava
   * junto de outra ação (iniciar a safra) e pode seguir sem plano. Sem ele, o plano é obrigatório.
   */
  readonly comPlanejarDepois?: boolean
  /** Hoje em ISO; só os testes passam. */
  readonly hoje?: string
}

/**
 * Planejar o plantio pelo ZARC: o contexto do talhão, a escolha do grupo da cultivar (lista e,
 * em tela larga, a grade de grupos por decêndio), a data prevista e o veredito ao vivo. Plantar
 * fora da janela é permitido, mas só depois de a pessoa marcar que entendeu.
 */
export function PlanejarPlantio({
  talhaoId,
  aoMudar,
  focarConfirmacao = 0,
  comPlanejarDepois = false,
  hoje = hojeIso(),
}: PlanejarPlantioProps) {
  const moldura = useMoldura()
  const janela = useJanelaPlantio(talhaoId)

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
  } else if (janela.data.status !== 'AVAILABLE' || janela.data.crops.length === 0) {
    corpo = <Indisponivel janela={janela.data} />
  } else {
    corpo = (
      <FormularioDoPlano
        talhaoId={talhaoId}
        janela={janela.data}
        aoMudar={aoMudar}
        focarConfirmacao={focarConfirmacao}
        comPlanejarDepois={comPlanejarDepois}
        hoje={hoje}
      />
    )
  }

  return (
    <section aria-label="Planejar o plantio" className={cn(moldura, 'p-4 sm:p-6')}>
      {corpo}
    </section>
  )
}

/** Esqueleto com a forma final: contexto, grupos, data e veredito. */
function Carregando() {
  return (
    <div role="status" aria-label="Carregando a janela de plantio" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-5 w-64" />
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-5 w-56" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
      <Skeleton className="h-11 w-full sm:w-64" />
      <Skeleton className="h-14 w-full" />
    </div>
  )
}

function Indisponivel({ janela }: { readonly janela: JanelaPlantio }) {
  const estado = janela.status === 'AVAILABLE' ? 'NO_WINDOW' : janela.status
  const { motivo, proximoPasso } = indisponibilidadeDaJanela(estado)
  return (
    <Aviso
      className="py-8"
      nivelDoTitulo="h3"
      icone={SearchX}
      titulo={
        estado === 'CROP_NOT_ZONED'
          ? `Sem janela de plantio para ${janela.cropText ?? 'esta cultura'}`
          : motivo
      }
      texto={estado === 'CROP_NOT_ZONED' ? `${motivo} ${proximoPasso}` : proximoPasso}
    />
  )
}
