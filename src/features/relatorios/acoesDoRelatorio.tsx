import { Download, Eye, RotateCcw, Send } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError } from '@/data/erro-da-api'
import {
  MOTIVO_FALHA_RELATORIO,
  ROTULO_TIPO_RELATORIO,
  baixarPdfRelatorio,
  useGerarRelatorio,
  type Relatorio,
} from '@/features/relatorios/data/relatorios'
import {
  mensagemDeErroDoPedido,
  pedidoRepetido,
} from '@/features/relatorios/pedidoDeRelatorio'
import { AcoesLinha } from '@/components/AcoesLinha'
import { salvarBlobComoArquivo } from '@/lib/arquivo'
import { formatarDataHora } from '@/lib/formatadores'

/** O pedido foi aceito (202): o PDF fica pronto depois, e o aviso de conclusão fecha o ciclo. */
export function avisarPedido(relatorio: Relatorio) {
  toast.info('Gerando o relatório', {
    description: `${ROTULO_TIPO_RELATORIO[relatorio.type]}. Avisamos aqui quando o PDF ficar pronto.`,
  })
}

/** Entre a lista e o clique o relatório pode ter mudado: o 409 do backend já diz o motivo. */
async function baixarEDisparar(relatorio: Relatorio) {
  try {
    salvarBlobComoArquivo(await baixarPdfRelatorio(relatorio.id), relatorio.fileName)
  } catch (error) {
    toast.error(
      error instanceof ApiError ? error.message : 'Não foi possível baixar o PDF.',
    )
  }
}

interface AoFazer {
  readonly ver: () => void
  readonly enviar: () => void
  readonly pedirDeNovo: () => void
}

/** O que cada situação deixa fazer: o PDF só existe pronto; repetir só ajuda quando a falha não é dos dados. */
function acoesPorSituacao(relatorio: Relatorio, aoFazer: AoFazer) {
  if (relatorio.status === 'READY') {
    return [
      { rotulo: 'Ver PDF', icone: Eye, aoSelecionar: aoFazer.ver },
      {
        rotulo: 'Baixar PDF',
        icone: Download,
        aoSelecionar: () => void baixarEDisparar(relatorio),
      },
      { rotulo: 'Enviar ao produtor', icone: Send, aoSelecionar: aoFazer.enviar },
    ]
  }
  const motivo = relatorio.failureCode
    ? MOTIVO_FALHA_RELATORIO[relatorio.failureCode]
    : undefined
  if (relatorio.status === 'FAILED' && motivo?.repetir) {
    return [
      { rotulo: 'Pedir de novo', icone: RotateCcw, aoSelecionar: aoFazer.pedirDeNovo },
    ]
  }
  return []
}

/**
 * As ações da linha de um relatório: ver, baixar, enviar ao produtor e pedir de novo. Ver e enviar
 * abrem diálogos da página; baixar e pedir de novo acontecem aqui, com o aviso de cada resultado.
 */
export function useAcoesDoRelatorio(aoAbrir: {
  readonly ver: (relatorio: Relatorio) => void
  readonly enviar: (relatorio: Relatorio) => void
}) {
  const gerar = useGerarRelatorio()

  async function pedirDeNovo(relatorio: Relatorio) {
    try {
      await gerar.mutateAsync(pedidoRepetido(relatorio))
      avisarPedido(relatorio)
    } catch (error) {
      toast.error(mensagemDeErroDoPedido(error))
    }
  }

  return function acoesDaLinha(relatorio: Relatorio) {
    const extras = acoesPorSituacao(relatorio, {
      ver: () => aoAbrir.ver(relatorio),
      enviar: () => aoAbrir.enviar(relatorio),
      pedirDeNovo: () => void pedirDeNovo(relatorio),
    })
    if (extras.length === 0) return null
    return (
      <AcoesLinha
        descricao={`${ROTULO_TIPO_RELATORIO[relatorio.type]} de ${formatarDataHora(relatorio.createdAt)}`}
        acoesExtras={extras}
      />
    )
  }
}
