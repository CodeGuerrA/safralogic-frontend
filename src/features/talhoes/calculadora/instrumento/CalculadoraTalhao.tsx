import { useCallback, useState } from 'react'
import type { CamadaAnalise, MetodoGesso, PadroesDaCultura } from '@/api/tipos'
import { SeletorAnaliseExtraida } from '../SeletorAnaliseExtraida'
import { Instrumento } from './Instrumento'
import { PainelBalanco, PainelIndices } from './PaineisAmostra'
import { PainelCalagem } from './PainelCalagem'
import { PainelCalagemMg } from './PainelCalagemMg'
import { PainelCalagemSmp } from './PainelCalagemSmp'
import { PainelGessagem } from './PainelGessagem'
import { comoDigitado, entradasIniciais, type EntradasCalculadora } from './entradas'
import type { MetodoId } from './metodos'
import { UNIDADE_DO_K_DO_LAUDO } from './potassio'
import type { PropsPainel } from './painel'

interface CalculadoraTalhaoProps {
  readonly talhaoId: number
  readonly areaTalhao: number | null
  readonly uf: string | null
  readonly metodosDaRegiao: readonly MetodoId[]
  /** O manual de gesso da região (SP: Boletim 100); nulo quando a região não tem um. */
  readonly gessoDaRegiao?: MetodoGesso | null
  /** O que a cultura do talhão preenche (CALC-09); nulo quando a consulta falhou. */
  readonly padroesDaCultura?: PadroesDaCultura | null
}

const PAINEIS: Record<MetodoId, (props: PropsPainel) => React.ReactNode> = {
  indices: PainelIndices,
  balanco: PainelBalanco,
  calagem: PainelCalagem,
  'calagem-smp': PainelCalagemSmp,
  'calagem-mg': PainelCalagemMg,
  gessagem: PainelGessagem,
}

/**
 * Os teores de uma camada do laudo extraído. Todos os campos do laudo são
 * reescritos, inclusive os ausentes (em branco): escolher outro laudo não pode
 * deixar o alumínio do anterior misturado com o cálcio do novo. O backend já
 * entrega em cmolc/dm³ e argila em %, então aqui nada é convertido.
 */
function teoresDaCamada(camada: CamadaAnalise): Partial<EntradasCalculadora> {
  return {
    unit: 'CMOLC_DM3',
    calcium: comoDigitado(camada.calcium),
    magnesium: comoDigitado(camada.magnesium),
    potassium: comoDigitado(camada.potassium),
    potassiumUnit: UNIDADE_DO_K_DO_LAUDO,
    sodium: comoDigitado(camada.sodium),
    aluminum: comoDigitado(camada.aluminum),
    potentialAcidity: comoDigitado(camada.potentialAcidity),
    smpIndex: comoDigitado(camada.smpIndex),
    clayContent: comoDigitado(camada.clayPercent),
    clayUnit: 'PERCENT',
    // A calagem de MG usa a argila da mesma camada dos teores (0–20 cm em geral).
    limingClayContent: comoDigitado(camada.clayPercent),
    limingClayUnit: 'PERCENT',
  }
}

/**
 * A calculadora do talhão: um estado só para as entradas dos cinco métodos, o
 * laudo extraído no alto (fixo ao trocar de tecla) e o painel do método ativo.
 */
export function CalculadoraTalhao({
  talhaoId,
  areaTalhao,
  uf,
  metodosDaRegiao,
  gessoDaRegiao = null,
  padroesDaCultura = null,
}: CalculadoraTalhaoProps) {
  const [entradas, setEntradas] = useState(() =>
    entradasIniciais(areaTalhao, gessoDaRegiao, padroesDaCultura),
  )
  // A camada do laudo carregada: o histórico registra de onde vieram os teores (CALC-11).
  const [camadaLaudoId, setCamadaLaudoId] = useState<number | null>(null)
  const alterar = useCallback(
    (mudanca: Partial<EntradasCalculadora>) =>
      setEntradas((atuais) => ({ ...atuais, ...mudanca })),
    [],
  )

  return (
    <Instrumento
      metodosDaRegiao={metodosDaRegiao}
      origem={
        <SeletorAnaliseExtraida
          idPrefixo="calculadora"
          talhaoId={talhaoId}
          aoEscolherCamada={(camada) => {
            setCamadaLaudoId(camada.id)
            alterar(teoresDaCamada(camada))
          }}
        />
      }
      renderPainel={(metodo, aoLer) => {
        const Painel = PAINEIS[metodo]
        return (
          <Painel
            talhaoId={talhaoId}
            camadaLaudoId={camadaLaudoId}
            uf={uf}
            entradas={entradas}
            alterar={alterar}
            aoLer={aoLer}
            gessoDaRegiao={gessoDaRegiao}
            padroesDaCultura={padroesDaCultura}
          />
        )
      }}
    />
  )
}
