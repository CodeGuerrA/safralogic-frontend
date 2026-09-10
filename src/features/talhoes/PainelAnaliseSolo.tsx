import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Calculator, Download, FileText, Upload } from 'lucide-react'
import {
  listarAnalisesSolo,
  excluirAnaliseSolo,
  baixarPdfAnaliseSolo,
} from '@/api/recursos'
import type { AnaliseSolo } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { formatarData } from '@/lib/formatadores'
import { TabelaDados } from '@/components/TabelaDados'
import { AcoesLinha } from '@/components/AcoesLinha'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { UploadAnaliseSoloDialog } from './UploadAnaliseSoloDialog'
import { CalculadoraAgronomicaDialog } from './calculadora/CalculadoraAgronomicaDialog'
import { PreviewPdfDialog } from './PreviewPdfDialog'

interface PainelAnaliseSoloProps {
  readonly talhaoId: number
  /** UF da fazenda — o método de calagem muda por região, e o aviso depende dela. */
  readonly ufFazenda?: string | null
}

/** Baixa um Blob já obtido como arquivo, sem reabrir a requisição. */
function salvarBlobComoArquivo(blob: Blob, nomeArquivo: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nomeArquivo
  a.click()
  URL.revokeObjectURL(url)
}

export function PainelAnaliseSolo({ talhaoId, ufFazenda }: PainelAnaliseSoloProps) {
  const queryClient = useQueryClient()
  const analises = useQuery({
    queryKey: ['analises-solo', talhaoId],
    queryFn: () => listarAnalisesSolo(talhaoId),
  })

  const [uploadAberto, setUploadAberto] = useState(false)
  const [calculadoraAberta, setCalculadoraAberta] = useState(false)
  const [previewAlvo, setPreviewAlvo] = useState<AnaliseSolo | null>(null)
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
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setCalculadoraAberta(true)}
          >
            <Calculator aria-hidden />
            Calculadora
          </Button>
          <Button size="sm" onClick={() => setUploadAberto(true)}>
            <Upload aria-hidden />
            Enviar PDF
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
            acaoExtra={{
              rotulo: 'Baixar',
              icone: Download,
              aoSelecionar: () => void baixar(analise),
            }}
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

      <CalculadoraAgronomicaDialog
        ufFazenda={ufFazenda}
        aberto={calculadoraAberta}
        aoMudarAberto={setCalculadoraAberta}
        talhaoId={talhaoId}
      />

      <UploadAnaliseSoloDialog
        aberto={uploadAberto}
        aoMudarAberto={setUploadAberto}
        fieldId={talhaoId}
        aoSalvar={() => {}}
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
