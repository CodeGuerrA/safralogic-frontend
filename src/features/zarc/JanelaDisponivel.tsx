import { useState } from 'react'
import type { CulturaDaJanela } from '@/api/tipos'
import { Dado } from '@/components/ResumoDaFicha'
import { formatarData } from '@/lib/formatadores'
import type { ContextoDaJanela } from './contextoDaJanela'
import { decendioDaData, descricaoDoDecendio } from './decendios'
import { EscolhaDeOpcao } from './EscolhaDeOpcao'
import { LegendaDoRisco } from './LegendaDoRisco'
import { ManejoDoTalhao } from './ManejoDoTalhao'
import { PlanoDaSafra } from './PlanoDaSafra'
import { ReguaDeDecendios } from './ReguaDeDecendios'
import { SeletorDeSolo } from './SeletorDeSolo'
import { SituacaoDoRisco } from './SituacaoDoRisco'
import {
  fontesDoSolo,
  municipioEscrito,
  origemDoSolo,
  portariaEscrita,
  riscoDoCiclo,
  safraEscrita,
} from './janela'

/** A janela com os dados: cultura, município, solo, grupo da cultivar, o plano da safra e a régua dos decêndios. */
export function JanelaDisponivel(props: ContextoDaJanela) {
  const { janela, hoje, plantioAgendado, talhaoId, safraAtivaId } = props
  const [culturaEscolhida, setCulturaEscolhida] = useState<string | null>(null)
  const [cicloEscolhido, setCicloEscolhido] = useState<number | null>(null)

  const cultura: CulturaDaJanela =
    janela.crops.find((c) => c.crop === culturaEscolhida) ?? janela.crops[0]!
  // Sem escolha na tela, vale o grupo do plano da safra, se houver.
  const cicloPadrao = cicloEscolhido ?? janela.plan?.cultivarCycleCode ?? null
  const ciclo =
    cultura.cycles.find((c) => c.cycleCode === cicloPadrao) ?? cultura.cycles[0]!

  const decendioHoje = decendioDaData(hoje)
  const decendioPlantio = plantioAgendado ? decendioDaData(plantioAgendado) : null

  return (
    <div className="space-y-5">
      <dl>
        <Dado rotulo="Cultura">
          {janela.crops.length > 1 ? (
            <EscolhaDeOpcao
              id="janela-cultura"
              rotulo="Cultura do ZARC"
              valor={cultura.crop}
              opcoes={janela.crops.map((c) => ({ valor: c.crop, texto: c.crop }))}
              aoEscolher={(v) => {
                setCulturaEscolhida(v)
                setCicloEscolhido(null)
              }}
            />
          ) : (
            cultura.crop
          )}
        </Dado>
        <Dado rotulo="Município">{municipioEscrito(janela)}</Dado>
        <Dado rotulo="Grupo de solo">
          <SeletorDeSolo {...props} comRotulo={false} />
          <span className="text-meta text-muted-foreground mt-1 block font-normal">
            {origemDoSolo(janela)}
          </span>
        </Dado>
        {fontesDoSolo(janela).map((fonte) => (
          <Dado key={fonte.rotulo} rotulo={fonte.rotulo}>
            <span title={fonte.arquivo ?? undefined}>{fonte.texto}</span>
          </Dado>
        ))}
        <Dado rotulo="Grupo da cultivar">
          {cultura.cycles.length > 1 ? (
            <EscolhaDeOpcao
              id="janela-ciclo"
              rotulo="Grupo da cultivar"
              valor={String(ciclo.cycleCode)}
              opcoes={cultura.cycles.map((c) => ({
                valor: String(c.cycleCode),
                texto: c.cycleLabel,
              }))}
              aoEscolher={(v) => setCicloEscolhido(Number(v))}
            />
          ) : (
            ciclo.cycleLabel
          )}
        </Dado>
        <ManejoDoTalhao talhaoId={talhaoId} janela={janela} />
        {safraAtivaId !== undefined && (
          <PlanoDaSafra talhaoId={talhaoId} safraId={safraAtivaId} janela={janela} />
        )}
      </dl>

      <dl>
        <Dado rotulo="Hoje">{descricaoDoDecendio(decendioHoje)}</Dado>
        <Dado rotulo="Risco hoje">
          <SituacaoDoRisco risco={riscoDoCiclo(ciclo, decendioHoje)} />
        </Dado>
        {plantioAgendado && decendioPlantio && (
          <>
            <Dado rotulo="Plantio agendado">{formatarData(plantioAgendado)}</Dado>
            <Dado rotulo="Decêndio do plantio">
              {descricaoDoDecendio(decendioPlantio)}
            </Dado>
            <Dado rotulo="Risco no plantio">
              <SituacaoDoRisco risco={riscoDoCiclo(ciclo, decendioPlantio)} />
            </Dado>
          </>
        )}
      </dl>

      <ReguaDeDecendios
        riscos={ciclo.decendios}
        hoje={decendioHoje}
        plantio={decendioPlantio}
      />
      <LegendaDoRisco comPlantio={decendioPlantio !== null} />

      <dl>
        <Dado rotulo="Fonte">
          {portariaEscrita(cultura.ordinance)}, {safraEscrita(cultura.safra)}. Tábua de
          Risco do ZARC, Ministério da Agricultura e Pecuária, dados abertos.
        </Dado>
      </dl>
    </div>
  )
}
