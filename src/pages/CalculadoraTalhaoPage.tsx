import { tituloDaCalculadora } from '@/features/talhoes/calculadora/tituloDaCalculadora'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { History } from 'lucide-react'
import {
  padroesDaCulturaOptions,
  regiaoManualOptions,
} from '@/features/talhoes/data/calculadora-do-talhao'
import { EstadoErro } from '@/components/EstadoErro'
import { buttonVariants } from '@/components/ui/button-variants'
import { Skeleton } from '@/components/ui/skeleton'
import { CalculadoraTalhao } from '@/features/talhoes/calculadora/instrumento/CalculadoraTalhao'
import { teclasDaRegiao } from '@/features/talhoes/calculadora/instrumento/metodos'
import {
  CabecalhoDoTalhao,
  TalhaoNaoEncontrado,
} from '@/features/talhoes/calculadora/PaginaDoTalhao'
import { useTalhaoComFazenda } from '@/features/talhoes/useTalhaoComFazenda'

/**
 * Calculadora agronômica do talhão, em página própria (saiu do modal de abas):
 * o trabalho é longo, vai do laudo à dose, e merece a tela inteira e um link. O
 * histórico fica na página dele, para a calculadora ocupar o espaço só com a
 * conta. A UF da fazenda escolhe a tecla do método da região (regra no backend,
 * /agro-calculations/regions/{uf}), e a cultura do talhão preenche o alvo da
 * calagem e o ciclo do gesso pelo manual da região (/agro-calculations/crop-defaults).
 */
export function CalculadoraTalhaoPage() {
  const { id } = useParams<{ id: string }>()
  const talhaoId = Number(id)
  const { talhao, fazenda, carregando, naoEncontrado, erro, tentarDeNovo } =
    useTalhaoComFazenda(talhaoId)
  const uf = fazenda?.state ?? null

  const regiao = useQuery(regiaoManualOptions(uf))

  const cultura = talhao?.crop ?? null
  // Espera a fazenda também: sem ela a UF sai nula e a consulta erraria a região.
  const padroes = useQuery(padroesDaCulturaOptions(uf, cultura, !!talhao && !carregando))

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para abrir a calculadora"
        erro={erro}
        aoTentarDeNovo={tentarDeNovo}
      />
    )
  }

  if (naoEncontrado) return <TalhaoNaoEncontrado />

  // O instrumento abre na tecla da região e com o alvo da cultura: espera os dois para
  // não abrir vazio e pular. Se a consulta da cultura falhar, abre sem preencher.
  const esperandoRegiao =
    carregando || (!!uf && regiao.isPending) || (!!talhao && padroes.isPending)

  return (
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoDoTalhao
        talhaoId={talhaoId}
        talhao={talhao}
        fazenda={fazenda}
        trilha={[{ rotulo: 'Calculadora' }]}
        titulo={tituloDaCalculadora(talhao?.name)}
        acao={
          <Link
            to={`/talhoes/${talhaoId}/calculadora/historico`}
            className={buttonVariants({ variant: 'secondary', size: 'sm' })}
          >
            <History aria-hidden />
            Histórico de cálculos
          </Link>
        }
      />

      {esperandoRegiao || !talhao ? (
        <div className="grid gap-5 xl:grid-cols-12" aria-busy="true">
          <Skeleton className="rounded-cartao h-[32rem] w-full xl:col-span-7" />
          <Skeleton className="rounded-cartao h-64 w-full xl:col-span-5" />
        </div>
      ) : (
        <CalculadoraTalhao
          key={talhao.id}
          talhaoId={talhao.id}
          areaTalhao={talhao.area}
          uf={uf}
          metodosDaRegiao={teclasDaRegiao(regiao.data)}
          gessoDaRegiao={regiao.data?.gypsumMethod}
          padroesDaCultura={padroes.data}
        />
      )}
    </div>
  )
}
