import { useMemo, useState } from 'react'
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Download, Eye, FilePlus, LoaderCircle, RotateCcw, Send } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import {
  baixarPdfRelatorio,
  gerarRelatorio,
  listarCiclosDoTalhao,
  listarFazendas,
  listarProdutores,
  listarRelatorios,
  listarTalhoes,
} from '@/api/recursos'
import {
  MOTIVO_FALHA_RELATORIO,
  ROTULO_SITUACAO_RELATORIO,
  ROTULO_TIPO_RELATORIO,
  type Produtor,
  type Relatorio,
} from '@/api/tipos'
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
import { Badge } from '@/components/ui/badge'
import { mensagemDeErroDoPedido, pedidoRepetido } from '@/features/relatorios/pedidoDeRelatorio'
import { useAvisoDeConclusao } from '@/features/relatorios/useAvisoDeConclusao'

/** Enquanto houver relatório em geração, a lista se atualiza nesse ritmo; parada quando não há. */
const INTERVALO_ACOMPANHAMENTO_MS = 2000

function temRelatorioEmGeracao(relatorios: Relatorio[] | undefined) {
  return relatorios?.some((r) => r.status === 'GENERATING') ?? false
}

/** Relatório com os nomes que vêm de outros recursos, cruzados antes de ir para a tabela. */
interface RelatorioNaTela extends Relatorio {
  rotulo: string
  talhao: string
  safra: string
}

export function RelatoriosPage() {
  const queryClient = useQueryClient()
  const relatorios = useQuery({
    queryKey: ['relatorios'],
    queryFn: listarRelatorios,
    // O PDF é montado no servidor depois do 202: a lista acompanha até não sobrar nenhum em geração.
    refetchInterval: (query) =>
      temRelatorioEmGeracao(query.state.data) ? INTERVALO_ACOMPANHAMENTO_MS : false,
  })
  const talhoes = useQuery({ queryKey: ['talhoes'], queryFn: listarTalhoes })
  const fazendas = useQuery({ queryKey: ['fazendas'], queryFn: listarFazendas })
  const produtores = useQuery({ queryKey: ['produtores'], queryFn: listarProdutores })
  const [previewAlvo, setPreviewAlvo] = useState<Relatorio | null>(null)
  const [envioAlvo, setEnvioAlvo] = useState<Relatorio | null>(null)
  const [gerarAberto, setGerarAberto] = useState(false)

  useAvisoDeConclusao(relatorios.data, setPreviewAlvo)

  async function pedirDeNovo(relatorio: Relatorio) {
    try {
      await gerarRelatorio(pedidoRepetido(relatorio))
      await queryClient.invalidateQueries({ queryKey: ['relatorios'] })
      avisarPedido(relatorio)
    } catch (error) {
      toast.error(mensagemDeErroDoPedido(error))
    }
  }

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
        accessorKey: 'status',
        header: 'Situação',
        cell: ({ row }) => <SituacaoRelatorio relatorio={row.original} />,
      },
      {
        accessorKey: 'createdAt',
        header: 'Pedido em',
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
          // Só o pronto tem PDF para abrir; em geração ou com falha, o clique não leva a lugar nenhum.
          aoClicarLinha={(relatorio) => relatorio.status === 'READY' && setPreviewAlvo(relatorio)}
          acoes={(relatorio) => {
            const extras = acoesDoRelatorio(relatorio, {
              ver: () => setPreviewAlvo(relatorio),
              enviar: () => setEnvioAlvo(relatorio),
              pedirDeNovo: () => void pedirDeNovo(relatorio),
            })
            if (extras.length === 0) return null
            return (
              <AcoesLinha
                descricao={`${ROTULO_TIPO_RELATORIO[relatorio.type]} de ${formatarDataHora(relatorio.createdAt)}`}
                acoesExtras={extras}
              />
            )
          }}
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

/** O pedido foi aceito (202): o PDF fica pronto depois, e o aviso de conclusão fecha o ciclo. */
function avisarPedido(relatorio: Relatorio) {
  toast.info('Gerando o relatório', {
    description: `${ROTULO_TIPO_RELATORIO[relatorio.type]}. Avisamos aqui quando o PDF ficar pronto.`,
  })
}

/** O que cada situação deixa fazer: o PDF só existe pronto; repetir só ajuda quando a falha não é dos dados. */
function acoesDoRelatorio(
  relatorio: Relatorio,
  aoFazer: { ver: () => void; enviar: () => void; pedirDeNovo: () => void },
) {
  if (relatorio.status === 'READY') {
    return [
      { rotulo: 'Ver PDF', icone: Eye, aoSelecionar: aoFazer.ver },
      { rotulo: 'Baixar PDF', icone: Download, aoSelecionar: () => void baixarEDisparar(relatorio) },
      { rotulo: 'Enviar ao produtor', icone: Send, aoSelecionar: aoFazer.enviar },
    ]
  }
  const motivo = relatorio.failureCode ? MOTIVO_FALHA_RELATORIO[relatorio.failureCode] : undefined
  if (relatorio.status === 'FAILED' && motivo?.repetir) {
    return [{ rotulo: 'Pedir de novo', icone: RotateCcw, aoSelecionar: aoFazer.pedirDeNovo }]
  }
  return []
}

function SituacaoRelatorio({ relatorio }: { readonly relatorio: Relatorio }) {
  const rotulo = ROTULO_SITUACAO_RELATORIO[relatorio.status]
  if (relatorio.status === 'READY') return <Badge variant="success">{rotulo}</Badge>
  if (relatorio.status === 'GENERATING') {
    return (
      <Badge variant="warning">
        <LoaderCircle className="size-3.5 motion-safe:animate-spin" aria-hidden />
        {rotulo}
      </Badge>
    )
  }
  return (
    <span className="flex flex-col items-start gap-1">
      <Badge variant="destructive">{rotulo}</Badge>
      {relatorio.failureCode && (
        <span className="text-muted-foreground text-xs">
          {MOTIVO_FALHA_RELATORIO[relatorio.failureCode].texto}
        </span>
      )}
    </span>
  )
}

/** Entre a lista e o clique o relatório pode ter mudado: o 409 do backend já diz o motivo. */
async function baixarEDisparar(relatorio: Relatorio) {
  try {
    salvarBlobComoArquivo(await baixarPdfRelatorio(relatorio.id), relatorio.fileName)
  } catch (error) {
    toast.error(error instanceof ApiError ? error.message : 'Não foi possível baixar o PDF.')
  }
}
