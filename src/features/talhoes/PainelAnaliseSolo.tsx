import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Calculator, Download, FileText, Stethoscope, Upload } from 'lucide-react'
import {
  listarAnalisesSolo,
  excluirAnaliseSolo,
  baixarPdfAnaliseSolo,
} from '@/api/recursos'
import type { AnaliseSolo, StatusExtracao } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { formatarData } from '@/lib/formatadores'
import { TabelaDados } from '@/components/TabelaDados'
import { AcoesLinha } from '@/components/AcoesLinha'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { UploadAnaliseSoloDialog } from './UploadAnaliseSoloDialog'
import { PreviewPdfDialog } from './PreviewPdfDialog'
import { DiagnosticoLaudoDialog } from './DiagnosticoLaudoDialog'
import { salvarBlobComoArquivo } from '@/lib/arquivo'

/** Situação da leitura do laudo pela IA e, quando já dá, o link para revisar. */
function CelulaLeitura({ analise }: { readonly analise: AnaliseSolo }) {
  const status = analise.extractionStatus
  if (!status) return <span className="text-muted-foreground">—</span>
  const leitura = LEITURA[status]
  const revisavel = status === 'EXTRACTED' || status === 'REVIEWED'
  return (
    <span className="inline-flex items-center gap-2">
      <Badge variant={leitura.variante}>{leitura.rotulo}</Badge>
      {revisavel && (
        <Link
          to={`/talhoes/${analise.fieldId}/laudos/${analise.id}/revisar`}
          onClick={(e) => e.stopPropagation()}
          className="text-primary hover:text-primary-hover text-sm font-medium underline-offset-4 hover:underline"
        >
          {status === 'REVIEWED' ? 'Rever' : 'Revisar'}
          <span className="sr-only"> a leitura de {analise.fileName}</span>
        </Link>
      )}
    </span>
  )
}

/** Fora do componente: não depende de nada da tela, só da linha. */
const COLUNA_LEITURA: ColumnDef<AnaliseSolo> = {
  accessorKey: 'extractionStatus',
  header: 'Leitura',
  cell: ({ row }) => <CelulaLeitura analise={row.original} />,
}

/** Situação da leitura automática, em texto — a cor só reforça. */
const LEITURA: Record<
  StatusExtracao,
  { rotulo: string; variante: 'default' | 'success' | 'warning' | 'destructive' }
> = {
  PENDING: { rotulo: 'Lendo', variante: 'default' },
  EXTRACTED: { rotulo: 'A revisar', variante: 'warning' },
  REVIEWED: { rotulo: 'Revisada', variante: 'success' },
  FAILED: { rotulo: 'Não lida', variante: 'destructive' },
}

interface PainelAnaliseSoloProps {
  readonly talhaoId: number
}

export function PainelAnaliseSolo({ talhaoId }: PainelAnaliseSoloProps) {
  const queryClient = useQueryClient()
  const analises = useQuery({
    queryKey: ['analises-solo', talhaoId],
    queryFn: () => listarAnalisesSolo(talhaoId),
  })

  const [uploadAberto, setUploadAberto] = useState(false)
  const [previewAlvo, setPreviewAlvo] = useState<AnaliseSolo | null>(null)
  const [diagnosticoAlvo, setDiagnosticoAlvo] = useState<AnaliseSolo | null>(null)
  const [exclusaoAlvo, setExclusaoAlvo] = useState<AnaliseSolo | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!exclusaoAlvo) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirAnaliseSolo(exclusaoAlvo.id)
      await queryClient.invalidateQueries({ queryKey: ['analises-solo', talhaoId] })
      setExclusaoAlvo(null)
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError ? error.message : 'Não foi possível excluir a análise.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  async function baixar(analise: AnaliseSolo) {
    const blob = await baixarPdfAnaliseSolo(analise.objectKey)
    salvarBlobComoArquivo(blob, analise.fileName)
  }

  const colunas = useMemo<ColumnDef<AnaliseSolo, unknown>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: 'Data',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatarData(row.original.createdAt.slice(0, 10))}
          </span>
        ),
      },
      {
        accessorKey: 'fileName',
        header: 'Arquivo',
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1.5">
            <FileText className="text-destructive-strong size-3.5 shrink-0" aria-hidden />
            {row.original.fileName}
          </span>
        ),
      },
      COLUNA_LEITURA,
    ],
    [],
  )

  return (
    <Card>
      <CardHeader className="mb-3 flex-wrap">
        <CardTitle>
          Análise de solo
          {!analises.isPending && (
            <span className="text-muted-foreground ml-1.5 font-normal">
              ({(analises.data ?? []).length})
            </span>
          )}
        </CardTitle>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/talhoes/${talhaoId}/calculadora`}
            className={buttonVariants({ variant: 'secondary', size: 'sm' })}
          >
            <Calculator aria-hidden />
            Calculadora
          </Link>
          <Button size="sm" onClick={() => setUploadAberto(true)}>
            <Upload aria-hidden />
            Enviar laudo
          </Button>
        </div>
      </CardHeader>

      <TabelaDados
        dados={analises.data}
        colunas={colunas}
        carregando={analises.isPending}
        placeholderBusca="Buscar por nome do arquivo..."
        aoClicarLinha={(analise) => setPreviewAlvo(analise)}
        acoes={(analise) => (
          <AcoesLinha
            descricao={analise.fileName}
            aoExcluir={() => setExclusaoAlvo(analise)}
            acoesExtras={[
              {
                rotulo: 'Baixar',
                icone: Download,
                aoSelecionar: () => void baixar(analise),
              },
              // Só laudo lido tem camada para diagnosticar (INT-02).
              ...(analise.extractionStatus === 'EXTRACTED' ||
              analise.extractionStatus === 'REVIEWED'
                ? [
                    {
                      rotulo: 'Gerar diagnóstico',
                      icone: Stethoscope,
                      aoSelecionar: () => setDiagnosticoAlvo(analise),
                    },
                  ]
                : []),
            ]}
          />
        )}
        vazio={{
          titulo: 'Nenhuma análise registrada',
          descricao: 'Faça o upload de um PDF de laudo para começar.',
          acao: (
            <Button onClick={() => setUploadAberto(true)}>
              <Upload aria-hidden />
              Enviar o primeiro
            </Button>
          ),
        }}
      />

      <UploadAnaliseSoloDialog
        aberto={uploadAberto}
        aoMudarAberto={setUploadAberto}
        fieldId={talhaoId}
        aoSalvar={() => {}}
      />

      <DiagnosticoLaudoDialog
        talhaoId={talhaoId}
        analise={diagnosticoAlvo}
        aoFechar={() => setDiagnosticoAlvo(null)}
      />

      <PreviewPdfDialog
        aberto={!!previewAlvo}
        aoMudarAberto={(aberto) => !aberto && setPreviewAlvo(null)}
        titulo={previewAlvo?.fileName ?? ''}
        aoBuscarBlob={() => baixarPdfAnaliseSolo(previewAlvo!.objectKey)}
      />

      <ConfirmacaoExclusao
        aberto={!!exclusaoAlvo}
        aoMudarAberto={(aberto) => !aberto && setExclusaoAlvo(null)}
        titulo="Excluir análise de solo"
        descricao={
          <>
            Esta análise de solo e o PDF armazenado serão removidos permanentemente.
            Deseja excluir <strong>{exclusaoAlvo?.fileName}</strong>?
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />
    </Card>
  )
}
