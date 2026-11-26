import { useMemo } from 'react'
import {
  calcularBalancoCations,
  calcularIndicesFertilidade,
  salvarBalancoCations,
  salvarIndicesFertilidade,
} from '@/api/recursos'
import { CamposAmostra } from './CamposAmostra'
import { montarAmostra } from './entradas'
import { leituraBalanco, leituraIndices } from './leituras'
import type { PropsPainel } from './painel'
import { usePainelAoVivo } from './usePainelAoVivo'

/** Corpo do painel: a superfície branca é do instrumento, junto com o laudo. */
export const CLASSE_PAINEL = 'space-y-5'

/** Índices do complexo sortivo: só a amostra, sem calcário nem cultura. */
export function PainelIndices({
  talhaoId,
  camadaLaudoId,
  entradas,
  alterar,
  aoLer,
}: PropsPainel) {
  const montagem = useMemo(() => montarAmostra(entradas), [entradas])
  const { erroDoPotassio } = usePainelAoVivo({
    chave: 'indices',
    talhaoId,
    camadaLaudoId,
    montagem,
    calcular: calcularIndicesFertilidade,
    salvar: salvarIndicesFertilidade,
    ler: leituraIndices,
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
    </div>
  )
}

/** Balanço de cátions: a mesma amostra, lida como relações e participação na CTC. */
export function PainelBalanco({
  talhaoId,
  camadaLaudoId,
  entradas,
  alterar,
  aoLer,
}: PropsPainel) {
  const montagem = useMemo(() => montarAmostra(entradas), [entradas])
  const { erroDoPotassio } = usePainelAoVivo({
    chave: 'balanco',
    talhaoId,
    camadaLaudoId,
    montagem,
    calcular: calcularBalancoCations,
    salvar: salvarBalancoCations,
    ler: leituraBalanco,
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
    </div>
  )
}
