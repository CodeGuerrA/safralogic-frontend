import { useMemo, useState } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Download, Eye, FilePlus, Send } from 'lucide-react'
import { toast } from 'sonner'
import {
  baixarPdfRelatorio,
  listarCiclosDoTalhao,
  listarFazendas,
  listarProdutores,
  listarRelatorios,
  listarTalhoes,
} from '@/api/recursos'
import { ROTULO_TIPO_RELATORIO, type Produtor, type Relatorio } from '@/api/tipos'
import { contagemDaLista, formatarDataHora } from '@/lib/formatadores'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { Superficie } from '@/components/ui/superficie'
import { BotaoDaSecao } from '@/components/Secao'
import { EnviarRelatorioDialog } from '@/features/relatorios/EnviarRelatorioDialog'
import { GerarRelatorioDialog } from '@/features/relatorios/GerarRelatorioDialog'
import { AcoesLinha } from '@/components/AcoesLinha'
import { PreviewPdfDialog } from '@/features/talhoes/PreviewPdfDialog'
import { salvarBlobComoArquivo } from '@/lib/arquivo'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

/** Relatório com os nomes que vêm de outros recursos, cruzados antes de ir para a tabela. */
interface RelatorioNaTela extends Relatorio {
  rotulo: string
  talhao: string
  safra: string
}

export function RelatoriosPage() {
  const relatorios = useQuery({ queryKey: ['relatorios'], queryFn: listarRelatorios })
  const talhoes = useQuery({ queryKey: ['talhoes'], queryFn: listarTalhoes })
  const fazendas = useQuery({ queryKey: ['fazendas'], queryFn: listarFazendas })
  const produtores = useQuery({ queryKey: ['produtores'], queryFn: listarProdutores })
  const [previewAlvo, setPreviewAlvo] = useState<Relatorio | null>(null)
  const [envioAlvo, setEnvioAlvo] = useState<Relatorio | null>(null)
  const [gerarAberto, setGerarAberto] = useState(false)

  const fieldIdsComCiclo = useMemo(() => {
    const ids = new Set<number>()
    for (const r of relatorios.data ?? []) if (r.cycleId) ids.add(r.fieldId)
    return [...ids]
  }, [relatorios.data])

  const ciclosPorTalhao = useQueries({
    queries: fieldIdsComCiclo.map((fieldId) => ({
      queryKey: ['ciclos', String(fieldId)],
      queryFn: () => listarCiclosDoTalhao(fieldId),
    })),
  })

  const nomeTalhao = useMemo(() => {
    const mapa = new Map<number, string>()
    for (const t of talhoes.data ?? []) mapa.set(t.id, t.name)
    return mapa
  }, [talhoes.data])

  const nomeCiclo = useMemo(() => {
    const mapa = new Map<number, string>()
    for (const consulta of ciclosPorTalhao) {
      for (const c of consulta.data ?? []) mapa.set(c.id, c.name)
    }
    return mapa
  }, [ciclosPorTalhao])

  /** talhão → fazenda → produtor, pra prefiller o destinatário no envio. */
  const produtorDoTalhao = useMemo(() => {
    const fazendaPorId = new Map((fazendas.data ?? []).map((f) => [f.id, f]))
    const produtorPorId = new Map((produtores.data ?? []).map((p) => [p.id, p]))
    const mapa = new Map<number, Produtor | undefined>()
    for (const t of talhoes.data ?? []) {
      const fazenda = fazendaPorId.get(t.farmId)
      mapa.set(t.id, fazenda ? produtorPorId.get(fazenda.producerId) : undefined)
    }
    return mapa
  }, [talhoes.data, fazendas.data, produtores.data])

  /*
   * Nomes cruzados nos dados, como em fazendas e talhões: a busca da tabela compara o
   * valor de cada coluna, então "Safra Soja" e o nome do talhão também são buscáveis.
   */
  const linhas = useMemo<RelatorioNaTela[] | undefined>(
    () =>
      relatorios.data
        ?.map((r) => ({
          ...r,
          rotulo: ROTULO_TIPO_RELATORIO[r.type],
          talhao: nomeTalhao.get(r.fieldId) ?? 'Talhão removido',
          safra: (r.cycleId ? nomeCiclo.get(r.cycleId) : undefined) ?? '',
        }))
        // Do mais recente ao mais antigo, como todo histórico do portal.
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [relatorios.data, nomeTalhao, nomeCiclo],
  )

  const colunas = useMemo<ColumnDef<RelatorioNaTela, unknown>[]>(
    () => [
      {
        accessorKey: 'rotulo',
        header: 'Relatório',
        cell: ({ row }) => <span className="font-medium">{row.original.rotulo}</span>,
      },
      {
        accessorKey: 'talhao',
        header: 'Talhão',
      },
      {
        accessorKey: 'safra',
        header: 'Safra',
        meta: { celular: 'oculta' },
        cell: ({ row }) =>
          row.original.safra || <span className="text-muted-foreground">Sem safra</span>,
      },
      {
        accessorKey: 'createdAt',
        header: 'Gerado em',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatarDataHora(row.original.createdAt)}</span>
        ),
      },
      {
        accessorKey: 'generatedByName',
        header: 'Responsável',
        meta: { celular: 'oculta' },
      },
    ],
    [],
  )

  if (relatorios.error) {
    return (
      <EstadoErro
        titulo="Não deu para carregar os relatórios"
        erro={relatorios.error}
        aoTentarDeNovo={() => void relatorios.refetch()}
      />
    )
  }

  const total = relatorios.data?.length

  return (
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoPagina
        titulo="Documentação e relatórios"
        descricao={contagemDaLista(
          total,
          'relatório gerado',
          'relatórios gerados',
          'Nenhum relatório gerado ainda',
        )}
      />

      {/* A lista numa superfície: busca e o único botão verde na mesma linha. */}
      <Superficie className="p-4 sm:p-6">
        <TabelaDados
          dados={linhas}
          colunas={colunas}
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
          aoClicarLinha={setPreviewAlvo}
          acoes={(relatorio) => (
            <AcoesLinha
              descricao={`${ROTULO_TIPO_RELATORIO[relatorio.type]} de ${formatarDataHora(relatorio.createdAt)}`}
              acoesExtras={[
                {
                  rotulo: 'Ver PDF',
                  icone: Eye,
                  aoSelecionar: () => setPreviewAlvo(relatorio),
                },
                {
                  rotulo: 'Baixar PDF',
                  icone: Download,
                  aoSelecionar: () => void baixarEDisparar(relatorio),
                },
                {
                  rotulo: 'Enviar ao produtor',
                  icone: Send,
                  aoSelecionar: () => setEnvioAlvo(relatorio),
                },
              ]}
            />
          )}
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
        aoGerar={(relatorio) =>
          toast.success('Relatório gerado', {
            description: ROTULO_TIPO_RELATORIO[relatorio.type],
          })
        }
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
        nomeProdutor={
          envioAlvo ? (produtorDoTalhao.get(envioAlvo.fieldId)?.name ?? '') : ''
        }
        whatsappProdutor={
          envioAlvo ? (produtorDoTalhao.get(envioAlvo.fieldId)?.whatsapp ?? '') : ''
        }
        emailProdutor={
          envioAlvo ? (produtorDoTalhao.get(envioAlvo.fieldId)?.email ?? '') : ''
        }
      />
    </div>
  )
}

async function baixarEDisparar(relatorio: Relatorio) {
  salvarBlobComoArquivo(await baixarPdfRelatorio(relatorio.id), relatorio.fileName)
}
