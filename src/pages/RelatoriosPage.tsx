import { useState } from 'react'
import { FilePlus, Search } from 'lucide-react'
import {
  RELATORIOS_POR_PAGINA,
  TAMANHO_MAXIMO_DA_BUSCA,
  baixarPdfRelatorio,
  type Relatorio,
} from '@/features/relatorios/data/relatorios'
import { COLUNAS_DOS_RELATORIOS } from '@/features/relatorios/colunasDosRelatorios'
import { avisarPedido, useAcoesDoRelatorio } from '@/features/relatorios/acoesDoRelatorio'
import { useAvisoDeConclusao } from '@/features/relatorios/useAvisoDeConclusao'
import { useHistoricoDosRelatorios } from '@/features/relatorios/useHistoricoDosRelatorios'
import { Paginacao } from '@/components/Paginacao'
import { TabelaDados } from '@/components/TabelaDados'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EstadoErro } from '@/components/EstadoErro'
import { Superficie } from '@/components/ui/superficie'
import { BotaoDaSecao } from '@/components/Secao'
import { EnviarRelatorioDialog } from '@/features/relatorios/EnviarRelatorioDialog'
import { GerarRelatorioDialog } from '@/features/relatorios/GerarRelatorioDialog'
import { PreviewPdfDialog } from '@/features/talhoes/PreviewPdfDialog'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

const ID_DA_BUSCA = 'busca-dos-relatorios'

export function RelatoriosPage() {
  const {
    texto,
    setTexto,
    q,
    limpar,
    pagina,
    irParaPagina,
    relatorios,
    linhas,
    nomeTalhao,
    produtorDoTalhao,
  } = useHistoricoDosRelatorios()
  const [previewAlvo, setPreviewAlvo] = useState<Relatorio | null>(null)
  const [envioAlvo, setEnvioAlvo] = useState<Relatorio | null>(null)
  const [gerarAberto, setGerarAberto] = useState(false)

  useAvisoDeConclusao(relatorios.data?.itens, setPreviewAlvo)
  const acoesDaLinha = useAcoesDoRelatorio({ ver: setPreviewAlvo, enviar: setEnvioAlvo })

  const total = relatorios.data?.totalItens ?? 0
  // Pela página que veio na resposta: com `keepPreviousData` a tabela ainda mostra a anterior.
  const inicio = (relatorios.data?.pagina ?? pagina) * RELATORIOS_POR_PAGINA + 1
  const quantidade = linhas?.length ?? 0
  const rodape =
    quantidade > 0 ? (
      <div className="space-y-3">
        <p className="text-meta text-muted-foreground tabular-nums">
          Mostrando {inicio}–{inicio + quantidade - 1} de {total}
        </p>
        <Paginacao
          pagina={pagina}
          totalPaginas={relatorios.data?.totalPaginas ?? 0}
          aoAnterior={() => irParaPagina(Math.max(pagina - 1, 0))}
          aoProxima={() => irParaPagina(pagina + 1)}
        />
      </div>
    ) : null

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

      {/* A lista numa superfície: busca e o único botão verde na mesma linha, fora da tabela para o campo não perder o foco quando a lista esvazia. */}
      <Superficie className="space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:max-w-88">
            <Search
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2"
              aria-hidden
            />
            <label htmlFor={ID_DA_BUSCA} className="sr-only">
              Buscar por relatório, talhão ou safra
            </label>
            <Input
              id={ID_DA_BUSCA}
              type="search"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Buscar por relatório, talhão ou safra"
              maxLength={TAMANHO_MAXIMO_DA_BUSCA}
              className="text-corpo rounded-controle h-10 pl-10 max-lg:h-11"
            />
          </div>
          <div className="sm:ml-auto">
            <BotaoDaSecao
              acao={{
                rotulo: 'Gerar relatório',
                icone: FilePlus,
                aoClicar: () => setGerarAberto(true),
                principal: true,
              }}
            />
          </div>
        </div>
        <TabelaDados
          dados={linhas}
          colunas={COLUNAS_DOS_RELATORIOS}
          carregando={relatorios.isPending}
          porPagina={RELATORIOS_POR_PAGINA}
          rodape={rodape}
          // Só o pronto tem PDF para abrir; em geração ou com falha, o clique não leva a lugar nenhum.
          aoClicarLinha={(relatorio) =>
            relatorio.status === 'READY' && setPreviewAlvo(relatorio)
          }
          acoes={acoesDaLinha}
          vazio={
            q
              ? {
                  titulo: `Nenhum relatório encontrado para “${q}”.`,
                  descricao: 'Confira a grafia ou busque por outra parte do nome.',
                  acao: (
                    <Button variant="secondary" onClick={limpar}>
                      Limpar busca
                    </Button>
                  ),
                }
              : {
                  titulo: 'Nenhum relatório gerado ainda',
                  descricao:
                    'O relatório junta as visitas, as operações e as análises de um talhão num PDF para o produtor.',
                }
          }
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
