import type { AvaliacaoZarc, JanelaPlantio } from '@/api/tipos'
import { Dado } from '@/components/ResumoDaFicha'
import { textoDoNivelDeManejo } from './consequencia'
import { municipioEscrito, origemDoSolo, portariaEscrita, safraEscrita } from './janela'
import { ManejoDoTalhao } from './ManejoDoTalhao'

interface ContextoDoTalhaoProps {
  readonly talhaoId: number
  readonly janela: JanelaPlantio
  /** O nível de manejo do veredito da data escolhida, quando já há um. */
  readonly avaliacao: AvaliacaoZarc | undefined
}

function unicos(valores: readonly string[]): string[] {
  return [...new Set(valores)]
}

/** O que vale para o talhão antes de escolher: município, solo, cultura, manejo e a fonte da tábua. */
export function ContextoDoTalhao({ talhaoId, janela, avaliacao }: ContextoDoTalhaoProps) {
  const culturas = unicos(janela.crops.map((c) => c.crop)).join(', ')
  const safras = unicos(janela.crops.map((c) => safraEscrita(c.safra))).join(', ')
  const portarias = unicos(janela.crops.map((c) => portariaEscrita(c.ordinance))).join(
    ', ',
  )
  const solo = janela.crops[0]!.soilGroup.label

  return (
    <div>
      <h3 className="text-corpo mb-3 font-semibold">Talhão e zoneamento</h3>
      <dl>
        <Dado rotulo="Município">{municipioEscrito(janela)}</Dado>
        <Dado rotulo="Grupo de solo">
          {solo}
          <span className="text-meta text-muted-foreground block font-normal">
            {origemDoSolo(janela)}
          </span>
        </Dado>
        <Dado rotulo="Cultura">{culturas}</Dado>
        <ManejoDoTalhao
          talhaoId={talhaoId}
          janela={janela}
          nivelEscrito={avaliacao ? textoDoNivelDeManejo(avaliacao) : undefined}
        />
        <Dado rotulo="Fonte">
          {portarias}, {safras}
        </Dado>
      </dl>
    </div>
  )
}
