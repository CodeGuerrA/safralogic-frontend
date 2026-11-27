import { useState, type ReactNode } from 'react'
import type { PassoCalculo, ReferenciaMetodo } from '@/api/tipos'
import { useTelaLarga } from '@/hooks/useTelaLarga'
import { BarraDoResultado } from './BarraDoResultado'
import { ComoAContaFoiFeita } from './ComoAContaFoiFeita'
import { EscolhaDoMetodo } from './EscolhaDoMetodo'
import { SalvarNoHistorico, type EstadoDoSalvar } from './SalvarNoHistorico'
import type { ItemDoResultado, LeituraVisor } from './tiposDoVisor'
import { Visor } from './Visor'
import { descricaoDoMetodo, type MetodoId } from './metodos'

/** O que o painel do método ativo entrega ao instrumento a cada cálculo. */
export interface LeituraMetodo {
  readonly principal: LeituraVisor | null
  readonly secundarias: readonly LeituraVisor[]
  readonly pendencias: readonly ItemDoResultado[]
  /** Quantos dados o método exige no total, para "Faltam 3 de 7". */
  readonly totalExigidos: number
  readonly corrigir: readonly ItemDoResultado[]
  readonly avisos: readonly string[]
  readonly desatualizado: boolean
  readonly erro: string | null
  /** Só existe quando o erro é de rede ou do servidor: chama o cálculo de novo. */
  readonly tentarDeNovo?: () => void
  readonly passos: readonly PassoCalculo[]
  readonly metodo: ReferenciaMetodo | null
  readonly salvar: EstadoDoSalvar | null
}

const LEITURA_VAZIA: LeituraMetodo = {
  principal: null,
  secundarias: [],
  pendencias: [],
  totalExigidos: 0,
  corrigir: [],
  avisos: [],
  desatualizado: false,
  erro: null,
  passos: [],
  metodo: null,
  salvar: null,
}

const SALVAR_INDISPONIVEL: EstadoDoSalvar = {
  podeSalvar: false,
  salvando: false,
  salvo: false,
  erro: null,
  aoSalvar: () => undefined,
}

interface InstrumentoProps {
  /** Métodos de calagem da região, o padrão primeiro; a calculadora abre nele. */
  readonly metodosDaRegiao: readonly MetodoId[]
  /** Origem dos teores, comum a todos os métodos, fixa ao trocar de método. */
  readonly origem?: ReactNode
  /** Painel de entradas de cada método; devolve a leitura para o resultado. */
  readonly renderPainel: (
    metodo: MetodoId,
    aoLer: (leitura: LeituraMetodo) => void,
  ) => ReactNode
}

function Secao({
  id,
  titulo,
  children,
}: {
  readonly id: string
  readonly titulo: string
  readonly children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="p-5 sm:p-6">
      <h2 id={id} className="text-destaque mb-4 font-semibold">
        {titulo}
      </h2>
      {children}
    </section>
  )
}

/**
 * A calculadora em quatro passos, na ordem da jornada: de onde vêm os teores, o que
 * calcular, os teores e o resultado. As entradas moram numa caixa só, com seções
 * separadas por filete. No computador (xl) o resultado fica numa coluna fixa ao lado
 * e acompanha a rolagem; abaixo disso ele vem depois dos teores, e uma barra fixa no
 * rodapé leva o número e o "Salvar no histórico" ao alcance do polegar.
 */
export function Instrumento({ metodosDaRegiao, origem, renderPainel }: InstrumentoProps) {
  const [ativo, setAtivo] = useState<MetodoId>(metodosDaRegiao[0] ?? 'indices')
  const [leitura, setLeitura] = useState<LeituraMetodo>(LEITURA_VAZIA)
  const telaLarga = useTelaLarga()
  const salvar = leitura.salvar ?? SALVAR_INDISPONIVEL
  const substantivo = ativo === 'indices' || ativo === 'balanco' ? 'teores' : 'dados'
  const temOQueMostrar =
    leitura.principal !== null ||
    leitura.pendencias.length > 0 ||
    leitura.corrigir.length > 0 ||
    leitura.erro !== null

  function escolher(metodo: MetodoId) {
    setAtivo(metodo)
    setLeitura(LEITURA_VAZIA)
  }

  return (
    <div className="pb-28 xl:pb-0">
      <div className="grid items-start gap-5 xl:grid-cols-12">
        <div className="bg-card border-border rounded-cartao divide-border divide-y border xl:col-span-7">
          {origem && (
            <Secao id="secao-origem" titulo="Origem dos teores">
              {origem}
            </Secao>
          )}
          <Secao id="secao-metodo" titulo="O que calcular">
            <EscolhaDoMetodo ativo={ativo} sugeridos={metodosDaRegiao} aoEscolher={escolher} />
          </Secao>
          <Secao
            id="secao-teores"
            titulo={ativo === 'gessagem' ? 'Dados do gesso' : 'Teores da camada 0–20 cm'}
          >
            {renderPainel(ativo, setLeitura)}
          </Secao>
        </div>

        <div className="space-y-4 xl:sticky xl:top-6 xl:col-span-5">
          <Visor
            metodo={leitura.metodo?.name ?? descricaoDoMetodo(ativo)}
            principal={leitura.principal}
            secundarias={leitura.secundarias}
            pendencias={leitura.pendencias}
            totalExigidos={leitura.totalExigidos}
            substantivo={substantivo}
            corrigir={leitura.corrigir}
            avisos={leitura.avisos}
            desatualizado={leitura.desatualizado}
            erro={leitura.erro}
            aoTentarDeNovo={leitura.tentarDeNovo}
          />
          {telaLarga && <SalvarNoHistorico {...salvar} />}
          <ComoAContaFoiFeita passos={leitura.passos} metodo={leitura.metodo} />
        </div>
      </div>

      {!telaLarga && (
        <BarraDoResultado
          principal={leitura.principal}
          faltam={leitura.pendencias.length}
          totalExigidos={leitura.totalExigidos}
          substantivo={substantivo}
          erro={leitura.erro}
          salvar={salvar}
          visivel={temOQueMostrar}
        />
      )}
    </div>
  )
}
