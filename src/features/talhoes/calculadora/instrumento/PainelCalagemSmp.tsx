import { useMemo } from 'react'
import { calcularCalagemSmp, salvarCalagemSmp } from '@/api/recursos'
import { ROTULO_PH_ALVO, type PhAlvo } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import { CamposCalcario } from './CamposCalcario'
import { OrigemDaCultura } from './OrigemDaCultura'
import { CLASSE_SUPERFICIE_PAINEL } from './PaineisAmostra'
import { Registrador } from './Registrador'
import { montarCalagemSmp } from './entradas'
import { avisoAtipico, textoFaixa, useFaixasPlausiveis } from './faixas'
import { leituraCalagemSmp } from './leituras'
import { origemPelaCultura } from './origemPelaCultura'
import {
  CLASSE_GRUPO,
  CLASSE_LEGENDA,
  CLASSE_SELECT,
  ROTULO_UNIDADE_CATION,
  type PropsPainel,
} from './painel'
import { usePainelAoVivo } from './usePainelAoVivo'

const PH_ALVOS: readonly PhAlvo[] = ['PH_5_5', 'PH_6_0', 'PH_6_5']

/**
 * Calagem pelo índice SMP, método oficial do RS e de SC. A dose vem da Tabela 5.2
 * do manual (2016), indexada pelo SMP e pelo pH desejado — não de fórmula —, e a
 * fita mostra a linha usada para o agrônomo conferir na tabela impressa.
 */
export function PainelCalagemSmp({
  talhaoId,
  camadaLaudoId,
  uf,
  entradas,
  alterar,
  aoLer,
  padroesDaCultura,
}: PropsPainel) {
  const montagem = useMemo(() => montarCalagemSmp(entradas, uf), [entradas, uf])
  const origemPh = origemPelaCultura(padroesDaCultura, 'targetPh', entradas.targetPh)
  const faixas = useFaixasPlausiveis(entradas.unit)
  const faixaSmp = faixas.get('SMP_INDEX')
  const faixaAluminio = faixas.get('ALUMINUM')
  const unidadeTeores = ROTULO_UNIDADE_CATION[entradas.unit]
  usePainelAoVivo({
    chave: 'calagem-smp',
    talhaoId,
    camadaLaudoId,
    montagem,
    calcular: calcularCalagemSmp,
    salvar: salvarCalagemSmp,
    ler: leituraCalagemSmp,
    aoLer,
  })
  return (
    <div className={CLASSE_SUPERFICIE_PAINEL}>
      <fieldset className={CLASSE_GRUPO}>
        <legend className={CLASSE_LEGENDA}>Laudo e cultura</legend>
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Registrador
            id="smp-indice"
            rotulo="Índice SMP"
            exemplo="5,7"
            valor={entradas.smpIndex}
            aoMudar={(valor) => alterar({ smpIndex: valor })}
            faixa={textoFaixa(faixaSmp)}
            erro={montagem.erros.smpIndex}
            atipico={avisoAtipico(entradas.smpIndex, faixaSmp)}
            ajuda="Consta no laudo dos laboratórios do RS e de SC. A Tabela 5.2 vai de 4,4 ou menos até 7,1."
          />
          <div className="space-y-1.5">
            <Label htmlFor="smp-ph">pH em água desejado</Label>
            <select
              id="smp-ph"
              value={entradas.targetPh}
              onChange={(evento) =>
                alterar({ targetPh: evento.target.value as PhAlvo | '' })
              }
              aria-describedby="smp-ph-ajuda"
              className={CLASSE_SELECT}
            >
              <option value="">Escolha pela cultura (Tabela 5.1)</option>
              {PH_ALVOS.map((ph) => (
                <option key={ph} value={ph}>
                  {ROTULO_PH_ALVO[ph]}
                </option>
              ))}
            </select>
            <p
              id="smp-ph-ajuda"
              className="text-muted-foreground space-y-1 text-xs leading-relaxed"
            >
              <OrigemDaCultura origem={origemPh} />
              <span className="block">
                {origemPh ? '' : '6,0 para soja, milho, trigo e feijão. '}Em plantio
                direto consolidado sem restrição na camada de 10–20 cm, o manual indica ¼
                da dose indicada para pH 6,0, em superfície e limitada a 5 t/ha (PRNT
                100%); não aplicar com V de 65% ou mais e saturação por Al abaixo de 10%
                (Tabela 5.3).
              </span>
            </p>
          </div>
        </div>
      </fieldset>
      <fieldset className={CLASSE_GRUPO}>
        <legend className={CLASSE_LEGENDA}>Solo pouco tamponado</legend>
        <p className="text-muted-foreground text-xs leading-relaxed">
          Opcionais. Com SMP acima de 6,3, em solo arenoso ou pobre em matéria orgânica, a
          tabela pode subestimar a dose; com a MO e o Al, sai também a dose pelas equações
          do manual (item 5.2.1), ao lado da tabela, para você decidir.
        </p>
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Registrador
            id="smp-mo"
            rotulo="Matéria orgânica (MO)"
            unidade="%"
            faixa="de 0 a 100"
            exemplo="opcional"
            valor={entradas.organicMatter}
            aoMudar={(valor) => alterar({ organicMatter: valor })}
            erro={montagem.erros.organicMatter}
            ajuda="Em %, como no laudo do RS e de SC. Em g/dm³, divida por 10."
          />
          <Registrador
            id="smp-al"
            rotulo="Alumínio (Al³⁺)"
            unidade={unidadeTeores}
            exemplo="opcional"
            valor={entradas.aluminum}
            aoMudar={(valor) => alterar({ aluminum: valor })}
            faixa={textoFaixa(faixaAluminio)}
            erro={montagem.erros.aluminum}
            atipico={avisoAtipico(entradas.aluminum, faixaAluminio, unidadeTeores)}
            ajuda="O mesmo Al dos teores do laudo, na unidade deles."
          />
        </div>
      </fieldset>
      <CamposCalcario entradas={entradas} alterar={alterar} erros={montagem.erros} />
    </div>
  )
}
