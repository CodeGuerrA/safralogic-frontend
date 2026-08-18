import { useMemo, useState } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Download, Eye } from 'lucide-react'
import {
  baixarPdfRelatorio,
  listarCiclosDoTalhao,
  listarRelatorios,
  listarTalhoes,
} from '@/api/recursos'
import { ROTULO_TIPO_RELATORIO, type Relatorio } from '@/api/tipos'
import { formatarDataHora } from '@/lib/formatadores'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GerarRelatorioCard } from '@/features/relatorios/GerarRelatorioCard'
import { PreviewPdfDialog } from '@/features/talhoes/PreviewPdfDialog'

export function RelatoriosPage() {
  const relatorios = useQuery({ queryKey: ['relatorios'], queryFn: listarRelatorios })
  const talhoes = useQuery({ queryKey: ['talhoes'], queryFn: listarTalhoes })
  const [previewAlvo, setPreviewAlvo] = useState<Relatorio | null>(null)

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
        mensagem={relatorios.error.message}
        aoTentarDeNovo={() => void relatorios.refetch()}
      />
    )
  }

  return (
    <div className="space-y-5">
      <GerarRelatorioCard aoGerar={() => {}} />

      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {relatorios.data
            ? `${relatorios.data.length} relatório${relatorios.data.length === 1 ? '' : 's'}`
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
    </div>
  )
}

async function baixarEDisparar(relatorio: Relatorio) {
  const blob = await baixarPdfRelatorio(relatorio.id)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = relatorio.fileName
  link.click()
  URL.revokeObjectURL(url)
}
