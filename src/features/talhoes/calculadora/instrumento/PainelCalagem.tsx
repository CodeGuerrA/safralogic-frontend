import { useMemo } from 'react'
import { calcularCalagem, salvarCalagem } from '@/api/recursos'
import { CamposAmostra } from './CamposAmostra'
import { CamposCalcario } from './CamposCalcario'
import { OrigemDaCultura } from './OrigemDaCultura'
import { CLASSE_PAINEL } from './PaineisAmostra'
import { Registrador } from './Registrador'
import { montarCalagem } from './entradas'
import { leituraCalagem } from './leituras'
import { origemPelaCultura } from './origemPelaCultura'
import { CLASSE_GRUPO, CLASSE_LEGENDA, type PropsPainel } from './painel'
import { usePainelAoVivo } from './usePainelAoVivo'

/** Calagem pela saturação por bases: amostra, V2 da cultura, calcário e aplicação. */
export function PainelCalagem({
  talhaoId,
  camadaLaudoId,
  uf,
  entradas,
  alterar,
  aoLer,
  padroesDaCultura,
}: PropsPainel) {
  const montagem = useMemo(() => montarCalagem(entradas, uf), [entradas, uf])
  const origemV2 = origemPelaCultura(
    padroesDaCultura,
    'targetBaseSaturation',
    entradas.targetBaseSaturation,
  )
  const { erroDoPotassio } = usePainelAoVivo({
    chave: 'calagem',
    talhaoId,
    camadaLaudoId,
    montagem,
    calcular: calcularCalagem,
    salvar: salvarCalagem,
    ler: leituraCalagem,
    aoLer,
  })
  return (
    <div className={CLASSE_PAINEL}>
      <CamposAmostra
        entradas={entradas}
        alterar={alterar}
        erros={montagem.erros}
        erroDoPotassio={erroDoPotassio}
      />
      <fieldset className={CLASSE_GRUPO}>
        <legend className={CLASSE_LEGENDA}>Cultura</legend>
        <div className="max-w-sm">
          <Registrador
            id="calagem-v2"
            rotulo="Saturação desejada (V2)"
            unidade="%"
            faixa="de 0 a 100"
            valor={entradas.targetBaseSaturation}
            aoMudar={(valor) => alterar({ targetBaseSaturation: valor })}
            erro={montagem.erros.targetBaseSaturation}
            ajuda={
              origemV2 ? (
                <OrigemDaCultura origem={origemV2} />
              ) : (
                '50% para grãos no Cerrado. No RS e em SC, 65, 75 ou 85% conforme o pH de referência da cultura.'
              )
            }
          />
        </div>
      </fieldset>
      <CamposCalcario entradas={entradas} alterar={alterar} erros={montagem.erros} />
    </div>
  )
}
