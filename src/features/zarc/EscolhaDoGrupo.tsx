import { useId } from 'react'
import { useCelular } from '@/hooks/useCelular'
import { decendioDaData } from './decendios'
import { GradeDeDecendios, type GrupoDaGrade } from './GradeDeDecendios'
import { faixasDoGrupo } from './janela'
import { ReguaDeDecendios } from './ReguaDeDecendios'

interface EscolhaDoGrupoProps {
  readonly grupos: GrupoDaGrade[]
  /** O grupo em vigor (escolhido ou o do plano); indefinido enquanto nenhum vale. */
  readonly grupo: GrupoDaGrade | undefined
  /** "Planejar depois" está marcado. */
  readonly depois: boolean
  readonly comPlanejarDepois: boolean
  readonly hoje: string
  /** Decêndio da data escolhida; nulo enquanto a data não está completa. */
  readonly decendioDaDataEscolhida: number | null
  readonly aoEscolherGrupo: (chave: string) => void
  readonly aoPlanejarDepois: () => void
  readonly aoEscolherPelaGrade: (chave: string, decendio: number) => void
}

/**
 * A escolha do grupo da cultivar: a lista de opções e, abaixo, o risco por decêndio de cada grupo
 * (a régua do grupo no celular, a grade de todos os grupos em tela larga), onde também se escolhe.
 */
export function EscolhaDoGrupo({
  grupos,
  grupo,
  depois,
  comPlanejarDepois,
  hoje,
  decendioDaDataEscolhida,
  aoEscolherGrupo,
  aoPlanejarDepois,
  aoEscolherPelaGrade,
}: EscolhaDoGrupoProps) {
  const celular = useCelular()
  const nomeDoGrupoId = useId()

  return (
    <>
      <fieldset className="space-y-1">
        <legend id={nomeDoGrupoId} className="text-corpo mb-2 font-semibold">
          Grupo da cultivar
        </legend>
        {comPlanejarDepois && (
          <label className="hover:bg-muted rounded-controle flex min-h-11 cursor-pointer items-start gap-3 px-2 py-2.5">
            <input
              type="radio"
              name={nomeDoGrupoId}
              value="depois"
              checked={depois}
              onChange={aoPlanejarDepois}
              className="accent-primary mt-0.5 size-5 shrink-0 cursor-pointer"
            />
            <span className="min-w-0">
              <span className="text-corpo block font-medium">Planejar depois</span>
              <span className="text-meta text-muted-foreground block">
                A safra segue sem plano; ele pode ser feito pela janela de plantio do
                talhão.
              </span>
            </span>
          </label>
        )}
        {grupos.map((g) => (
          <label
            key={g.chave}
            className="hover:bg-muted rounded-controle flex min-h-11 cursor-pointer items-start gap-3 px-2 py-2.5"
          >
            <input
              type="radio"
              name={nomeDoGrupoId}
              value={g.chave}
              checked={grupo?.chave === g.chave}
              onChange={() => aoEscolherGrupo(g.chave)}
              className="accent-primary mt-0.5 size-5 shrink-0 cursor-pointer"
            />
            <span className="min-w-0">
              <span className="text-corpo block font-medium">{g.nome}</span>
              <span className="text-meta text-muted-foreground block">
                {faixasDoGrupo(g.ciclo)}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      {celular ? (
        grupo && (
          <ReguaDeDecendios
            riscos={grupo.ciclo.decendios}
            hoje={decendioDaData(hoje)}
            plantio={decendioDaDataEscolhida}
            rotuloDoPlantio="plantio previsto"
            comLegenda
          />
        )
      ) : (
        <GradeDeDecendios
          grupos={grupos}
          escolhido={grupo?.chave ?? null}
          decendioDaData={decendioDaDataEscolhida}
          aoEscolher={aoEscolherPelaGrade}
        />
      )}
    </>
  )
}
