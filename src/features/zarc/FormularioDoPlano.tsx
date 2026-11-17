import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { JanelaPlantio } from '@/api/tipos'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AvaliacaoDoPlantio } from './AvaliacaoDoPlantio'
import { ContextoDoTalhao } from './ContextoDoTalhao'
import { useAvaliacaoDoPlantio } from './data/avaliacaoDoPlantio'
import { mensagemDoErroZarc } from './data/mensagemDoErro'
import { decendioDaData, primeiroDiaDoDecendio } from './decendios'
import { EscolhaDoGrupo } from './EscolhaDoGrupo'
import { gruposDaJanela } from './gruposDaJanela'
import type { EscolhaDoPlantio } from './planoDaEscolha'

const DATA_COMPLETA = /^\d{4}-\d{2}-\d{2}$/

interface FormularioDoPlanoProps {
  readonly talhaoId: number
  readonly janela: JanelaPlantio
  readonly aoMudar?: (escolha: EscolhaDoPlantio) => void
  readonly focarConfirmacao: number
  readonly comPlanejarDepois: boolean
  readonly hoje: string
}

/**
 * O formulário do plano: guarda a escolha (grupo, data e confirmação), pede o veredito do ZARC e
 * devolve a escolha por `aoMudar`. Nada é gravado aqui.
 */
export function FormularioDoPlano({
  talhaoId,
  janela,
  aoMudar,
  focarConfirmacao,
  comPlanejarDepois,
  hoje,
}: FormularioDoPlanoProps) {
  const dataId = useId()
  const caixaRef = useRef<HTMLInputElement | null>(null)

  const grupos = useMemo(() => gruposDaJanela(janela), [janela])

  const [grupoEscolhido, setGrupoEscolhido] = useState<string | null>(null)
  const [dataEscolhida, setDataEscolhida] = useState<string | null>(null)
  const [confirmou, setConfirmou] = useState(false)

  // "Planejar depois" vale enquanto a pessoa não escolhe um grupo, e só se ainda não há plano.
  const depois = comPlanejarDepois && grupoEscolhido === null && !janela.plan
  const grupoDoPlano = grupos.find(
    (g) => g.ciclo.cycleCode === janela.plan?.cultivarCycleCode,
  )
  const grupo = depois
    ? undefined
    : (grupos.find((g) => g.chave === grupoEscolhido) ??
      grupoDoPlano ??
      (grupos.length === 1 && !comPlanejarDepois ? grupos[0] : undefined))
  const data = depois ? '' : (dataEscolhida ?? janela.plan?.plannedPlantingDate ?? '')
  const dataValida = DATA_COMPLETA.test(data)
  const decendioDaDataEscolhida = dataValida ? decendioDaData(data) : null
  const codigoDoCiclo = grupo?.ciclo.cycleCode ?? null

  const consulta = useAvaliacaoDoPlantio(
    talhaoId,
    dataValida ? data : null,
    codigoDoCiclo,
  )
  const podeAvaliar = dataValida && grupo !== undefined
  const avaliacao = podeAvaliar ? consulta.data : undefined
  const atualizando = podeAvaliar && (consulta.isFetching || consulta.isPlaceholderData)
  const erroDaConsulta =
    podeAvaliar && consulta.isError
      ? mensagemDoErroZarc(
          consulta.error,
          'Não foi possível conferir a data no ZARC. Tente de novo.',
        )
      : null

  // A escolha sobe para o diálogo, que decide e grava.
  const ultimoAoMudar = useRef(aoMudar)
  useEffect(() => {
    ultimoAoMudar.current = aoMudar
  })
  useEffect(() => {
    ultimoAoMudar.current?.({
      codigoDoCiclo,
      data: dataValida ? data : '',
      avaliacao,
      confirmouForaDaJanela: confirmou,
    })
  }, [codigoDoCiclo, data, dataValida, avaliacao, confirmou])

  useEffect(() => {
    if (focarConfirmacao > 0) caixaRef.current?.focus()
  }, [focarConfirmacao])

  function limparConfirmacao() {
    setConfirmou(false)
  }

  function escolherGrupo(chave: string) {
    setGrupoEscolhido(chave)
    limparConfirmacao()
  }

  function planejarDepois() {
    setGrupoEscolhido(null)
    setDataEscolhida('')
    limparConfirmacao()
  }

  function mudarData(nova: string) {
    setDataEscolhida(nova)
    limparConfirmacao()
  }

  function escolherPelaGrade(chave: string, decendio: number) {
    setGrupoEscolhido(chave)
    setDataEscolhida(primeiroDiaDoDecendio(decendio, hoje))
    limparConfirmacao()
  }

  const semAvaliacao = !grupo
    ? 'Escolha o grupo da cultivar para conferir a data.'
    : 'Informe a data prevista de plantio para conferir.'

  return (
    <div className="space-y-6">
      <ContextoDoTalhao talhaoId={talhaoId} janela={janela} avaliacao={avaliacao} />

      <div className="border-border space-y-4 border-t pt-5">
        <EscolhaDoGrupo
          grupos={grupos}
          grupo={grupo}
          depois={depois}
          comPlanejarDepois={comPlanejarDepois}
          hoje={hoje}
          decendioDaDataEscolhida={decendioDaDataEscolhida}
          aoEscolherGrupo={escolherGrupo}
          aoPlanejarDepois={planejarDepois}
          aoEscolherPelaGrade={escolherPelaGrade}
        />

        {!depois && (
          <div className="space-y-2">
            <Label htmlFor={dataId}>Data prevista de plantio</Label>
            <Input
              id={dataId}
              type="date"
              value={data}
              onChange={(e) => mudarData(e.target.value)}
              className="sm:max-w-xs"
            />
          </div>
        )}
      </div>

      {!depois && (
        <div className="border-border space-y-3 border-t pt-5">
          <h3 className="text-corpo font-semibold">O que o ZARC diz desta data</h3>
          <AvaliacaoDoPlantio
            avaliacao={avaliacao}
            semAvaliacao={semAvaliacao}
            atualizando={atualizando}
            erro={erroDaConsulta}
            confirmouForaDaJanela={confirmou}
            aoConfirmar={setConfirmou}
            caixaRef={caixaRef}
          />
        </div>
      )}
    </div>
  )
}
