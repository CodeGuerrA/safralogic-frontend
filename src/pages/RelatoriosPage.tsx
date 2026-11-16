import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FilePlus } from 'lucide-react'
import {
  baixarPdfRelatorio,
  relatoriosOptions,
  type Relatorio,
} from '@/features/relatorios/data/relatorios'
import { COLUNAS_DOS_RELATORIOS } from '@/features/relatorios/colunasDosRelatorios'
import { avisarPedido, useAcoesDoRelatorio } from '@/features/relatorios/acoesDoRelatorio'
import { useAvisoDeConclusao } from '@/features/relatorios/useAvisoDeConclusao'
import { useReferenciasDosRelatorios } from '@/features/relatorios/useReferenciasDosRelatorios'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { Superficie } from '@/components/ui/superficie'
import { BotaoDaSecao } from '@/components/Secao'
import { EnviarRelatorioDialog } from '@/features/relatorios/EnviarRelatorioDialog'
import { GerarRelatorioDialog } from '@/features/relatorios/GerarRelatorioDialog'
import { PreviewPdfDialog } from '@/features/talhoes/PreviewPdfDialog'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

/** Enquanto houver relatório em geração, a lista se atualiza nesse ritmo; parada quando não há. */
const INTERVALO_ACOMPANHAMENTO_MS = 2000

function temRelatorioEmGeracao(relatorios: Relatorio[] | undefined) {
  return relatorios?.some((r) => r.status === 'GENERATING') ?? false
}

export function RelatoriosPage() {
  const relatorios = useQuery({
    ...relatoriosOptions(),
    // O PDF é montado no servidor depois do 202: a lista acompanha até não sobrar nenhum em geração.
    refetchInterval: (query) =>
      temRelatorioEmGeracao(query.state.data) ? INTERVALO_ACOMPANHAMENTO_MS : false,
  })
  const [previewAlvo, setPreviewAlvo] = useState<Relatorio | null>(null)
  const [envioAlvo, setEnvioAlvo] = useState<Relatorio | null>(null)
  const [gerarAberto, setGerarAberto] = useState(false)

  useAvisoDeConclusao(relatorios.data, setPreviewAlvo)
  const { linhas, nomeTalhao, produtorDoTalhao } = useReferenciasDosRelatorios(
    relatorios.data,
  )
  const acoesDaLinha = useAcoesDoRelatorio({ ver: setPreviewAlvo, enviar: setEnvioAlvo })

  if (relatorios.error) {
    return (
      <EstadoErro
        titulo="Não deu para carregar os relatórios"
        erro={relatorios.error}
        aoTentarDeNovo={() => void relatorios.refetch()}
      />
    )
  }

  return (
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoPagina titulo="Documentação e relatórios" />

      {/* A lista numa superfície: busca e o único botão verde na mesma linha. */}
      <Superficie className="p-4 sm:p-6">
        <TabelaDados
          dados={linhas}
          colunas={COLUNAS_DOS_RELATORIOS}
          carregando={relatorios.isPending}
          porPagina={20}
          ferramentas={
            <BotaoDaSecao
              acao={{
                rotulo: 'Gerar relatório',
                icone: FilePlus,
                aoClicar: () => setGerarAberto(true),
                principal: true,
              }}
            />
          }
          placeholderBusca="Buscar por relatório, talhão ou safra"
          // Só o pronto tem PDF para abrir; em geração ou com falha, o clique não leva a lugar nenhum.
          aoClicarLinha={(relatorio) =>
            relatorio.status === 'READY' && setPreviewAlvo(relatorio)
          }
          acoes={acoesDaLinha}
          vazio={{
            titulo: 'Nenhum relatório gerado ainda',
            descricao:
              'O relatório junta as visitas, as operações e as análises de um talhão num PDF para o produtor.',
          }}
        />
      </Superficie>

      <GerarRelatorioDialog
        aberto={gerarAberto}
        aoMudarAberto={setGerarAberto}
        aoGerar={avisarPedido}
      />

      <PreviewPdfDialog
        aberto={!!previewAlvo}
        aoMudarAberto={(aberto) => !aberto && setPreviewAlvo(null)}
        titulo={previewAlvo?.fileName ?? ''}
        aoBuscarBlob={() => baixarPdfRelatorio(previewAlvo!.id)}
      />

      <EnviarRelatorioDialog
        aberto={!!envioAlvo}
        aoMudarAberto={(aberto) => !aberto && setEnvioAlvo(null)}
        relatorio={envioAlvo}
        nomeTalhao={envioAlvo ? (nomeTalhao.get(envioAlvo.fieldId) ?? '') : ''}
        produtorId={envioAlvo ? produtorDoTalhao.get(envioAlvo.fieldId)?.id : undefined}
      />
    </div>
  )
}
