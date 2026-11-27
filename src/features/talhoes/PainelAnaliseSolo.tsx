import { useMemo, useState, type ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Download, FileText, RefreshCw, Stethoscope, Upload } from 'lucide-react'
import { toast } from 'sonner'
import type { AnaliseSolo, Ciclo } from '@/api/tipos'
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
import {
  LEITURA_DO_LAUDO,
  ORDENACOES_DE_LAUDO,
  criarFiltrosDeLaudo,
} from './filtrosDeLaudo'
import { mensagemDoErro } from '@/data/erro-da-api'
import {
  baixarPdfAnaliseSolo,
  recusaDaLeitura,
  useLaudosDoTalhao,
  useExcluirLaudo,
  useLerLaudoDeNovo,
} from './data/laudo'

/** Situação da leitura do laudo pela IA e, quando já dá, o link para revisar. */
function CelulaLeitura({ analise }: { readonly analise: AnaliseSolo }) {
  const status = analise.extractionStatus
  if (!status) return <span className="text-muted-foreground">—</span>
  const leitura = LEITURA_DO_LAUDO[status]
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
  const analises = useLaudosDoTalhao(talhaoId)
  const lerDeNovo = useLerLaudoDeNovo(talhaoId)
  const excluir = useExcluirLaudo(talhaoId)

  const [verTodos, setVerTodos] = useState(false)
  const recortados = !!safra && !verTodos
  const laudos = recortados ? laudosDaSafra(analises.data, safra) : analises.data
  const filtros = useMemo(() => criarFiltrosDeLaudo(laudos), [laudos])

  const [uploadAberto, setUploadAberto] = useState(false)
  const [previewAlvo, setPreviewAlvo] = useState<AnaliseSolo | null>(null)
  const [diagnosticoAlvo, setDiagnosticoAlvo] = useState<AnaliseSolo | null>(null)
  const [releituraAlvo, setReleituraAlvo] = useState<AnaliseSolo | null>(null)
  const [exclusaoAlvo, setExclusaoAlvo] = useState<AnaliseSolo | null>(null)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!exclusaoAlvo) return
    setErroExclusao(null)
    try {
      await excluir.mutateAsync(exclusaoAlvo.id)
      setExclusaoAlvo(null)
      toast.success('Laudo excluído', { description: exclusaoAlvo.fileName })
    } catch (error) {
      setErroExclusao(mensagemDoErro(error, 'Não foi possível excluir o laudo.'))
    }
  }

  /** Laudo revisado só relê depois da confirmação (a leitura nova apaga as correções). */
  function pedirLeituraDeNovo(analise: AnaliseSolo) {
    if (analise.extractionStatus === 'REVIEWED') setReleituraAlvo(analise)
    else void enviarLeituraDeNovo(analise, false)
  }

  async function enviarLeituraDeNovo(analise: AnaliseSolo, force: boolean) {
    try {
      await lerDeNovo.mutateAsync({ analiseId: analise.id, force })
    } catch (error) {
      const recusa = recusaDaLeitura(error)
      if (recusa === 'EM_ANDAMENTO') {
        toast.warning('Este laudo já está sendo lido.')
      } else if (recusa === 'JA_REVISADO') {
        toast.warning('Este laudo foi revisado. Confira a lista e tente de novo.')
      } else {
        toast.error(mensagemDoErro(error, 'Não foi possível pedir a leitura do laudo.'))
      }
    } finally {
      setReleituraAlvo(null)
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
          <span className="inline-flex max-w-full min-w-0 items-center gap-2 font-medium md:max-w-40 xl:max-w-80">
            <FileText className="text-muted-foreground size-4 shrink-0" aria-hidden />
            <span className="truncate" title={row.original.fileName}>
              {row.original.fileName}
            </span>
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
          placeholderBusca="Buscar laudo"
          rotuloBusca="Buscar pelo nome do arquivo"
          chaveUrl="laudo"
          filtros={filtros}
          ordenacoes={ORDENACOES_DE_LAUDO}
          substantivo={{ singular: 'laudo', plural: 'laudos' }}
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
                // Laudo em leitura já está sendo lido; os outros (lido, revisado, não lido) podem ler de novo.
                ...(!somenteLeitura && analise.extractionStatus !== 'PENDING'
                  ? [
                      {
                        rotulo: 'Ler de novo',
                        icone: RefreshCw,
                        aoSelecionar: () => pedirLeituraDeNovo(analise),
                      },
                    ]
                  : []),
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
            titulo: recortados
              ? 'Nenhum laudo no período desta safra'
              : 'Nenhum laudo enviado',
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
        aberto={!!releituraAlvo}
        aoMudarAberto={(aberto) => !aberto && setReleituraAlvo(null)}
        titulo="Ler o laudo de novo?"
        descricao="Ler de novo apaga as correções que você fez neste laudo."
        aoConfirmar={() => releituraAlvo && void enviarLeituraDeNovo(releituraAlvo, true)}
        excluindo={lerDeNovo.isPending}
        rotuloConfirmar="Ler de novo"
        varianteConfirmar="primary"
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
        excluindo={excluir.isPending}
        erro={erroExclusao}
      />
    </Secao>
  )
}
