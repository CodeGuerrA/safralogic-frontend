import { useState, type ReactNode } from 'react'
import type { PassoCalculo, ReferenciaMetodo } from '@/api/tipos'
import { Fita } from './Fita'
import { TeclasMetodo } from './TeclasMetodo'
import { Visor, type LeituraVisor } from './Visor'
import { METODOS, type MetodoId } from './metodos'

/** O que o painel do método ativo entrega ao instrumento a cada cálculo. */
export interface LeituraMetodo {
  readonly principal: LeituraVisor | null
  readonly secundarias: readonly LeituraVisor[]
  readonly pendencias: readonly string[]
  readonly desatualizado: boolean
  readonly erro: string | null
  readonly passos: readonly PassoCalculo[]
  readonly metodo: ReferenciaMetodo | null
  readonly acao?: ReactNode
}

const LEITURA_VAZIA: LeituraMetodo = {
  principal: null,
  secundarias: [],
  pendencias: [],
  desatualizado: false,
  erro: null,
  passos: [],
  metodo: null,
}

interface InstrumentoProps {
  /** Tecla do método de calagem da região; a calculadora abre nela quando existe. */
  readonly metodoDaRegiao: MetodoId | null
  /** Painel de entradas de cada método; devolve a leitura para o visor e a fita. */
  readonly painel: (
    metodo: MetodoId,
    aoLer: (leitura: LeituraMetodo) => void,
  ) => ReactNode
}

/**
 * O instrumento: visor e teclas no alto, o painel de entradas do método ativo
 * abaixo, e a fita ao lado, fixa ao rolar no desktop. No celular tudo empilha e
 * a fita vem depois das entradas.
 */
export function Instrumento({ metodoDaRegiao, painel }: InstrumentoProps) {
  const [ativo, setAtivo] = useState<MetodoId>(metodoDaRegiao ?? 'indices')
  const [leitura, setLeitura] = useState<LeituraMetodo>(LEITURA_VAZIA)
  const nomeDoMetodo = METODOS.find((m) => m.id === ativo)!

  function escolher(metodo: MetodoId) {
    setAtivo(metodo)
    setLeitura(LEITURA_VAZIA)
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7 xl:col-span-8">
        <Visor
          metodo={
            leitura.metodo?.name ?? `${nomeDoMetodo.rotulo}: ${nomeDoMetodo.descricao}`
          }
          principal={leitura.principal}
          secundarias={leitura.secundarias}
          pendencias={leitura.pendencias}
          desatualizado={leitura.desatualizado}
          erro={leitura.erro}
        />
        <TeclasMetodo ativo={ativo} sugerido={metodoDaRegiao} aoEscolher={escolher} />
        <div role="tabpanel" id={`painel-${ativo}`} aria-labelledby={`tecla-${ativo}`}>
          {painel(ativo, setLeitura)}
        </div>
      </div>
      <div className="lg:sticky lg:top-6 lg:col-span-5 xl:col-span-4">
        <Fita
          passos={leitura.passos}
          metodo={leitura.metodo}
          desatualizado={leitura.desatualizado}
          acao={leitura.acao}
        />
      </div>
    </div>
  )
}
