import { useMemo } from 'react'
import { calcularCalagemSmp } from '@/api/recursos'
import { ROTULO_PH_ALVO, type PhAlvo } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import { CamposCalcario } from './CamposCalcario'
import { CLASSE_SUPERFICIE_PAINEL } from './PaineisAmostra'
import { Registrador } from './Registrador'
import { montarCalagemSmp } from './entradas'
import { avisoAtipico, textoFaixa, useFaixasPlausiveis } from './faixas'
import { leituraCalagemSmp } from './leituras'
import { CLASSE_GRUPO, CLASSE_LEGENDA, CLASSE_SELECT, type PropsPainel } from './painel'
import { usePainelAoVivo } from './usePainelAoVivo'

const PH_ALVOS: readonly PhAlvo[] = ['PH_5_5', 'PH_6_0', 'PH_6_5']

/**
 * Calagem pelo índice SMP, método oficial do RS e de SC. A dose vem da Tabela 5.2
 * do manual (2016), indexada pelo SMP e pelo pH desejado — não de fórmula —, e a
 * fita mostra a linha usada para o agrônomo conferir na tabela impressa.
 */
export function PainelCalagemSmp({
  talhaoId,
  uf,
  entradas,
  alterar,
  aoLer,
}: PropsPainel) {
  const montagem = useMemo(() => montarCalagemSmp(entradas, uf), [entradas, uf])
  const faixaSmp = useFaixasPlausiveis(entradas.unit).get('SMP_INDEX')
  usePainelAoVivo({
    chave: 'calagem-smp',
    talhaoId,
    montagem,
    calcular: calcularCalagemSmp,
    indisponivel: 'O histórico do talhão ainda não guarda a calagem pelo índice SMP.',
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
              onChange={(evento) => alterar({ targetPh: evento.target.value as PhAlvo })}
              aria-describedby="smp-ph-ajuda"
              className={CLASSE_SELECT}
            >
              {PH_ALVOS.map((ph) => (
                <option key={ph} value={ph}>
                  {ROTULO_PH_ALVO[ph]}
                </option>
              ))}
            </select>
            <p
              id="smp-ph-ajuda"
              className="text-muted-foreground text-xs leading-relaxed"
            >
              6,0 para soja, milho, trigo e feijão. Em plantio direto consolidado sem
              restrição na camada de 10–20 cm, o manual indica ¼ da dose indicada para pH
              6,0, em superfície e limitada a 5 t/ha (PRNT 100%); não aplicar com V de 65%
              ou mais e saturação por Al abaixo de 10% (Tabela 5.3).
            </p>
          </div>
        </div>
      </fieldset>
      <CamposCalcario entradas={entradas} alterar={alterar} erros={montagem.erros} />
    </div>
  )
}
