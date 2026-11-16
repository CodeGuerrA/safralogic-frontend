import { useMemo, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Download, FileText, Stethoscope, Upload } from 'lucide-react'
import { toast } from 'sonner'
import {
  listarAnalisesSolo,
  excluirAnaliseSolo,
  baixarPdfAnaliseSolo,
} from '@/api/recursos'
import type { AnaliseSolo, Ciclo, StatusExtracao } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { formatarData } from '@/lib/formatadores'
import { TabelaDados } from '@/components/TabelaDados'
import { AcoesLinha } from '@/components/AcoesLinha'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BotaoDaSecao, Secao, type AcaoDaSecao } from '@/components/Secao'
import { EstadoErro } from '@/components/EstadoErro'
import { UploadAnaliseSoloDialog } from './UploadAnaliseSoloDialog'
import { PreviewPdfDialog } from './PreviewPdfDialog'
import { DiagnosticoLaudoDialog } from './DiagnosticoLaudoDialog'
import { salvarBlobComoArquivo } from '@/lib/arquivo'
import { laudosDaSafra } from './safras'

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
  /** Na aba própria: o título fica com a aba e a ação da seção vira a principal (verde). */
  readonly emAba?: boolean
  /** Ação verde ao lado de "Enviar laudo" (a calculadora); com ela, enviar fica contornado. */
  readonly acaoPrincipal?: ReactNode
  /** Safra escolhida na ficha: a lista mostra os laudos do período dela. Sem safra, todos. */
  readonly safra?: Ciclo | null
  /** Safra encerrada escolhida: nada se grava (sem enviar, calculadora, excluir nem diagnóstico). */
  readonly somenteLeitura?: boolean
}

export function PainelAnaliseSolo({
  talhaoId,
  emAba = false,
  acaoPrincipal,
  safra = null,
  somenteLeitura = false,
}: PainelAnaliseSoloProps) {
  const queryClient = useQueryClient()
  const analises = useQuery({
    queryKey: ['analises-solo', talhaoId],
    queryFn: () => listarAnalisesSolo(talhaoId),
  })

  const [verTodos, setVerTodos] = useState(false)
  const recortados = !!safra && !verTodos
  const laudos = recortados ? laudosDaSafra(analises.data, safra) : analises.data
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
      toast.success('Laudo excluído', { description: exclusaoAlvo.fileName })
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError ? error.message : 'Não foi possível excluir o laudo.',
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
        accessorKey: 'fileName',
        header: 'Laudo',
        cell: ({ row }) => (
          <span className="inline-flex min-w-0 items-center gap-2 font-medium">
            <FileText className="text-muted-foreground size-4 shrink-0" aria-hidden />
            <span className="truncate">{row.original.fileName}</span>
          </span>
        ),
      },
      {
        accessorKey: 'createdAt',
        header: 'Enviado em',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatarData(row.original.createdAt.slice(0, 10))}
          </span>
        ),
      },
      COLUNA_LEITURA,
    ],
    [],
  )

  const enviar: AcaoDaSecao = {
    rotulo: 'Enviar laudo',
    icone: Upload,
    aoClicar: () => setUploadAberto(true),
    principal: emAba && !acaoPrincipal,
  }

  // Na aba, os botões vão para a linha da busca: uma faixa de controles só.
  return (
    <Secao
      titulo="Laudos"
      tituloOculto={emAba}
      extras={emAba || somenteLeitura ? undefined : acaoPrincipal}
      contagem={analises.isPending ? undefined : (laudos ?? []).length}
      acao={emAba || somenteLeitura ? undefined : enviar}
    >
      {analises.isError ? (
        <EstadoErro
          titulo="Não deu para carregar os laudos"
          erro={analises.error}
          aoTentarDeNovo={() => void analises.refetch()}
        />
      ) : (
        <TabelaDados
          dados={laudos}
          colunas={colunas}
          carregando={analises.isPending}
          placeholderBusca="Buscar pelo nome do arquivo"
          ferramentas={
            emAba &&
            !somenteLeitura && (
              <>
                <BotaoDaSecao acao={enviar} tamanho="md" />
                {acaoPrincipal}
              </>
            )
          }
          aoClicarLinha={(analise) => setPreviewAlvo(analise)}
          acoes={(analise) => (
            <AcoesLinha
              descricao={analise.fileName}
              aoExcluir={somenteLeitura ? undefined : () => setExclusaoAlvo(analise)}
              acoesExtras={[
                {
                  rotulo: 'Baixar',
                  icone: Download,
                  aoSelecionar: () => void baixar(analise),
                },
                // Só laudo lido tem camada para diagnosticar (INT-02).
                ...(!somenteLeitura &&
                (analise.extractionStatus === 'EXTRACTED' ||
                  analise.extractionStatus === 'REVIEWED')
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
            titulo: recortados ? 'Nenhum laudo no período desta safra' : 'Nenhum laudo enviado',
            descricao: recortados
              ? 'Os laudos deste talhão enviados em outras safras continuam guardados.'
              : 'Envie o PDF que o laboratório mandou: a leitura dele preenche a calculadora.',
            // Na aba, "Enviar laudo" já está no topo: o vazio não repete a ação.
            acao: recortados ? (
              <Button variant="secondary" onClick={() => setVerTodos(true)}>
                Ver todos os laudos
              </Button>
            ) : emAba || somenteLeitura ? undefined : (
              <Button variant="secondary" onClick={() => setUploadAberto(true)}>
                <Upload aria-hidden />
                Enviar o primeiro laudo
              </Button>
            ),
          }}
        />
      )}

      <UploadAnaliseSoloDialog
        aberto={uploadAberto}
        aoMudarAberto={setUploadAberto}
        fieldId={talhaoId}
        aoSalvar={(analise) =>
          toast.success('Laudo enviado', { description: analise.fileName })
        }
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
        titulo="Excluir laudo"
        descricao={
          <>
            Excluir <strong>{exclusaoAlvo?.fileName}</strong> apaga o PDF e a leitura
            dele. Não dá para desfazer.
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />
    </Secao>
  )
}
