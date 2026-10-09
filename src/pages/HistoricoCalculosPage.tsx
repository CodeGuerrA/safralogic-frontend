import { Link, useParams } from 'react-router-dom'
import { Calculator } from 'lucide-react'
import { EstadoErro } from '@/components/EstadoErro'
import { buttonVariants } from '@/components/ui/button-variants'
import { HistoricoCalculos } from '@/features/talhoes/calculadora/HistoricoCalculos'
import {
  CabecalhoDoTalhao,
  TalhaoNaoEncontrado,
} from '@/features/talhoes/calculadora/PaginaDoTalhao'
import { useTalhaoComFazenda } from '@/features/talhoes/useTalhaoComFazenda'

/**
 * Histórico de cálculos do talhão, em página própria: separado da calculadora
 * para ela não dividir o espaço com a lista. Cada registro guarda a metodologia
 * do dia em que foi salvo.
 */
export function HistoricoCalculosPage() {
  const { id } = useParams<{ id: string }>()
  const talhaoId = Number(id)
  const { talhao, fazenda, naoEncontrado, erro, tentarDeNovo } =
    useTalhaoComFazenda(talhaoId)
  const calculadora = `/talhoes/${talhaoId}/calculadora`

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para abrir o histórico"
        erro={erro}
        aoTentarDeNovo={tentarDeNovo}
      />
    )
  }

  if (naoEncontrado) return <TalhaoNaoEncontrado />

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <CabecalhoDoTalhao
        talhaoId={talhaoId}
        talhao={talhao}
        fazenda={fazenda}
        trilha={[{ rotulo: 'Calculadora', para: calculadora }, { rotulo: 'Histórico' }]}
        titulo="Histórico de cálculos"
        descricao={
          talhao && (
            <>
              {talhao.name}. Os cálculos salvos, do mais recente ao mais antigo, com o
              método e o manual usados em cada um.
            </>
          )
        }
        acao={
          <Link
            to={calculadora}
            className={buttonVariants({ variant: 'secondary', size: 'sm' })}
          >
            <Calculator aria-hidden />
            Abrir a calculadora
          </Link>
        }
      />
      <HistoricoCalculos talhaoId={talhaoId} />
    </div>
  )
}
