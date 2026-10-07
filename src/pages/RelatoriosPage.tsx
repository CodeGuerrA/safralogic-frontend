import { useMemo, useState } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Download, Eye, Send } from 'lucide-react'
import {
  baixarPdfRelatorio,
  listarCiclosDoTalhao,
  listarFazendas,
  listarProdutores,
  listarRelatorios,
  listarTalhoes,
} from '@/api/recursos'
import { ROTULO_TIPO_RELATORIO, type Produtor, type Relatorio } from '@/api/tipos'
import { formatarDataHora, plural } from '@/lib/formatadores'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EnviarRelatorioDialog } from '@/features/relatorios/EnviarRelatorioDialog'
import { GerarRelatorioCard } from '@/features/relatorios/GerarRelatorioCard'
import { PreviewPdfDialog } from '@/features/talhoes/PreviewPdfDialog'
import { salvarBlobComoArquivo } from '@/lib/arquivo'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

export function RelatoriosPage() {
  const relatorios = useQuery({ queryKey: ['relatorios'], queryFn: listarRelatorios })
  const talhoes = useQuery({ queryKey: ['talhoes'], queryFn: listarTalhoes })
  const fazendas = useQuery({ queryKey: ['fazendas'], queryFn: listarFazendas })
  const produtores = useQuery({ queryKey: ['produtores'], queryFn: listarProdutores })
  const [previewAlvo, setPreviewAlvo] = useState<Relatorio | null>(null)
  const [envioAlvo, setEnvioAlvo] = useState<Relatorio | null>(null)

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

  const colunas = useMemo<ColumnDef<Relatorio, unknown>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: 'Gerado em',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatarDataHora(row.original.createdAt)}</span>
        ),
      },
      {
        accessorKey: 'type',
        header: 'Tipo',
        cell: ({ row }) => <Badge>{ROTULO_TIPO_RELATORIO[row.original.type]}</Badge>,
      },
      {
        id: 'talhao',
        header: 'Talhão',
        cell: ({ row }) => nomeTalhao.get(row.original.fieldId) ?? '—',
      },
      {
        id: 'safra',
        header: 'Safra',
        cell: ({ row }) =>
          row.original.cycleId ? (nomeCiclo.get(row.original.cycleId) ?? '—') : '—',
      },
      {
        accessorKey: 'generatedByName',
        header: 'Responsável',
      },
    ],
    [nomeTalhao, nomeCiclo],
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

  return (
    <div className="space-y-5">
      <CabecalhoPagina titulo="Documentação e relatórios" />
      <GerarRelatorioCard aoGerar={() => {}} />

      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {relatorios.data
            ? `${relatorios.data.length} relatório${plural(relatorios.data.length, '', 's')}`
            : 'Carregando...'}
        </p>
      </div>

      <TabelaDados
        dados={relatorios.data}
        colunas={colunas}
        carregando={relatorios.isPending}
        placeholderBusca="Buscar por tipo, talhão ou responsável..."
        acoes={(relatorio) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Visualizar"
              onClick={() => setPreviewAlvo(relatorio)}
            >
              <Eye className="size-4" aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Baixar"
              onClick={() => void baixarEDisparar(relatorio)}
            >
              <Download className="size-4" aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Enviar"
              onClick={() => setEnvioAlvo(relatorio)}
            >
              <Send className="size-4" aria-hidden />
            </Button>
          </div>
        )}
        vazio={{
          titulo: 'Nenhum relatório gerado até o momento',
          descricao: 'Gere o primeiro relatório preenchendo o formulário acima.',
        }}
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
        nomeProdutor={envioAlvo ? (produtorDoTalhao.get(envioAlvo.fieldId)?.name ?? '') : ''}
        whatsappProdutor={envioAlvo ? (produtorDoTalhao.get(envioAlvo.fieldId)?.whatsapp ?? '') : ''}
        emailProdutor={envioAlvo ? (produtorDoTalhao.get(envioAlvo.fieldId)?.email ?? '') : ''}
      />
    </div>
  )
}

async function baixarEDisparar(relatorio: Relatorio) {
  salvarBlobComoArquivo(await baixarPdfRelatorio(relatorio.id), relatorio.fileName)
}
