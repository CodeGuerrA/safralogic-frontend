import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { FileText, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import {
  buscarPreviaEmailRelatorio,
  buscarRascunhoEmailRelatorio,
  enviarEmailRelatorio,
} from '@/api/recursos'
import { ROTULO_TIPO_RELATORIO, type Relatorio } from '@/api/tipos'
import { EstadoErro } from '@/components/EstadoErro'
import { buttonVariants } from '@/components/ui/button-variants'
import { FormSection } from '@/components/ui/form-section'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { formatarDataHora } from '@/lib/formatadores'
import { cn } from '@/lib/utils'
import { novaChaveDeEnvio } from './chaveDeEnvio'
import { IndicadorDeEtapas } from './IndicadorDeEtapas'
import { faltaEmailDoProdutor, mensagemDeErroDoEnvio } from './mensagemDeErroDoEnvio'
import {
  assuntoInicial,
  formatarTamanhoDoArquivo,
  MODELOS_DE_MENSAGEM,
  modeloPadrao,
  textoDoModelo,
  type IdModelo,
} from './modelosDeMensagem'
import { PreviaDoEmail } from './PreviaDoEmail'

const ETAPAS = ['Relatório e destinatário', 'Mensagem', 'Prévia e envio'] as const
const LIMITE_ASSUNTO = 150
const LIMITE_MENSAGEM = 5000

interface EnviarRelatorioDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly relatorio: Relatorio | null
  readonly nomeTalhao: string
  /** Para o link da ficha quando o produtor não tem e-mail. */
  readonly produtorId?: number
}

function Linha({ rotulo, children }: { readonly rotulo: string; readonly children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-0.5 min-[360px]:grid-cols-[8rem_minmax(0,1fr)] min-[360px]:gap-3">
      <dt className="text-meta text-muted-foreground min-[360px]:pt-0.5">{rotulo}</dt>
      <dd className="text-corpo min-h-6 break-words">{children}</dd>
    </div>
  )
}

/**
 * Envio do relatório ao produtor por e-mail, em três etapas: quem recebe e o que vai, a mensagem e a
 * prévia com o envio. O destinatário é sempre o produtor dono do relatório, resolvido no servidor: a
 * tela só o mostra. A prévia é o HTML real que o servidor envia.
 */
export function EnviarRelatorioDialog({
  aberto,
  aoMudarAberto,
  relatorio,
  nomeTalhao,
  produtorId,
}: EnviarRelatorioDialogProps) {
  const [etapa, setEtapa] = useState(1)
  const [modelo, setModelo] = useState<IdModelo>('visita')
  const [assunto, setAssunto] = useState('')
  const [mensagem, setMensagem] = useState('')
  // Uma chave por abertura: toda tentativa deste envio a reusa, e o servidor não manda o e-mail duas vezes.
  const [chaveDoEnvio, setChaveDoEnvio] = useState(novaChaveDeEnvio)

  /*
   * Começa do zero a cada abertura, durante a renderização e não num efeito: é o padrão do React para
   * estado que acompanha uma prop (react.dev, "You Might Not Need an Effect").
   */
  const [abertoAntes, setAbertoAntes] = useState(false)
  if (aberto !== abertoAntes) {
    setAbertoAntes(aberto)
    if (aberto && relatorio) {
      const inicial = modeloPadrao(relatorio.type)
      setEtapa(1)
      setChaveDoEnvio(novaChaveDeEnvio())
      setModelo(inicial)
      setAssunto(assuntoInicial(relatorio.type, nomeTalhao))
      setMensagem(textoDoModelo(inicial, nomeTalhao))
    }
  }

  const idRelatorio = relatorio?.id
  const rascunho = useQuery({
    queryKey: ['relatorio-email-rascunho', idRelatorio],
    queryFn: () => buscarRascunhoEmailRelatorio(idRelatorio!),
    enabled: aberto && idRelatorio !== undefined,
    retry: false,
    gcTime: 0,
  })

  const corpo = { subject: assunto.trim(), message: mensagem.trim() }
  const previa = useQuery({
    queryKey: ['relatorio-email-previa', idRelatorio, corpo.subject, corpo.message],
    queryFn: () => buscarPreviaEmailRelatorio(idRelatorio!, corpo),
    enabled: aberto && etapa === 3 && idRelatorio !== undefined,
    retry: false,
    gcTime: 0,
  })

  const envio = useMutation({
    mutationFn: () => enviarEmailRelatorio(idRelatorio!, corpo, chaveDoEnvio),
    onSuccess: (enviado) => {
      toast.success(`E-mail enviado para ${enviado.recipientName}`, {
        description: enviado.recipientEmail,
      })
      aoMudarAberto(false)
    },
  })

  if (!relatorio) return null

  const faltam = etapa === 2 ? Number(!corpo.subject) + Number(!corpo.message) : 0
  const semEmail = faltaEmailDoProdutor(rascunho.error)
  const desabilitado =
    (etapa === 1 && !rascunho.data) ||
    (etapa === 2 && faltam > 0) ||
    (etapa === 3 && (!previa.data || previa.isFetching))
  const alterado =
    etapa > 1 ||
    assunto !== assuntoInicial(relatorio.type, nomeTalhao) ||
    mensagem !== textoDoModelo(modeloPadrao(relatorio.type), nomeTalhao)

  function avancarOuEnviar() {
    if (etapa < 3) {
      setEtapa(etapa + 1)
      return
    }
    envio.mutate()
  }

  function escolherModelo(id: IdModelo) {
    setModelo(id)
    setMensagem(textoDoModelo(id, nomeTalhao))
  }

  const tipo = ROTULO_TIPO_RELATORIO[relatorio.type]
  const dados = rascunho.data
  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo="Enviar relatório ao produtor"
      rotuloPrincipal={etapa === 3 ? 'Enviar e-mail' : 'Avançar'}
      aoEnviar={avancarOuEnviar}
      aoVoltar={etapa > 1 ? () => setEtapa(etapa - 1) : undefined}
      enviando={envio.isPending}
      avisoAoFecharEnviando={{
        titulo: 'Fechar durante o envio?',
        texto:
          'O e-mail pode já estar a caminho do produtor. Se fechar, você não verá a confirmação nem poderá corrigir um erro.',
      }}
      desabilitado={desabilitado}
      erro={envio.isError ? mensagemDeErroDoEnvio(envio.error) : null}
      alterado={alterado}
      oQueSePerde="a mensagem"
      faltam={faltam}
      paraQue={etapa === 3 ? 'enviar o e-mail' : 'avançar'}
      resumo={{
        titulo: 'Resumo do envio',
        linhas: [
          {
            rotulo: 'Para',
            valor: dados ? `${dados.recipientName}, ${dados.recipientEmail}` : undefined,
            vazio: 'Buscando o produtor',
          },
          { rotulo: 'Relatório', valor: nomeTalhao ? `${tipo}, ${nomeTalhao}` : tipo, vazio: '' },
          {
            rotulo: 'Anexo',
            valor: dados
              ? `${dados.attachmentFileName} (PDF, ${formatarTamanhoDoArquivo(dados.attachmentSizeBytes)})`
              : undefined,
            vazio: 'Buscando o PDF',
          },
          { rotulo: 'Assunto', valor: corpo.subject, vazio: 'Escreva na etapa 2' },
        ],
      }}
    >
      <IndicadorDeEtapas etapas={ETAPAS} atual={etapa} />

      {etapa === 1 && (
        <FormSection
          number={1}
          title="Relatório e destinatário"
          description="O e-mail vai para o produtor dono deste relatório, com o PDF anexado."
        >
          {rascunho.isPending && (
            <div className="space-y-3" aria-busy="true" aria-label="Buscando o produtor e o PDF">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-6 w-3/5" />
            </div>
          )}

          {semEmail && (
            <div
              role="alert"
              className="bg-destructive-subtle text-destructive-strong border-destructive/20 text-corpo rounded-controle space-y-3 px-4 py-3 border"
            >
              <p className="flex items-start gap-2.5">
                <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
                <span>O produtor não tem e-mail cadastrado. Cadastre o e-mail na ficha dele para enviar.</span>
              </p>
              {produtorId !== undefined && (
                <Link
                  to={`/produtores/${produtorId}`}
                  className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full sm:w-auto')}
                >
                  Cadastrar o e-mail do produtor
                </Link>
              )}
            </div>
          )}

          {rascunho.isError && !semEmail && (
            <EstadoErro
              titulo="Não foi possível preparar o envio"
              erro={rascunho.error}
              aoTentarDeNovo={() => void rascunho.refetch()}
            />
          )}

          {dados && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h4 className="text-corpo font-semibold">O relatório</h4>
                <dl className="space-y-2">
                  <Linha rotulo="Tipo">{tipo}</Linha>
                  {dados.fieldName && <Linha rotulo="Talhão">{dados.fieldName}</Linha>}
                  <Linha rotulo="Fazenda">{dados.farmName}</Linha>
                  <Linha rotulo="Data">{formatarDataHora(relatorio.createdAt)}</Linha>
                  <Linha rotulo="Anexo">
                    <span className="rounded-controle border-border bg-muted/40 inline-flex max-w-full items-center gap-2 border px-3 py-1.5">
                      <FileText className="text-muted-foreground size-4 shrink-0" aria-hidden />
                      <span className="min-w-0 break-all">{dados.attachmentFileName}</span>
                      <span className="text-meta text-muted-foreground shrink-0">
                        PDF, {formatarTamanhoDoArquivo(dados.attachmentSizeBytes)}
                      </span>
                    </span>
                  </Linha>
                </dl>
              </div>
              <div className="border-border space-y-3 border-t pt-5">
                <h4 className="text-corpo font-semibold">Quem recebe</h4>
                <dl className="space-y-2">
                  <Linha rotulo="Nome">{dados.recipientName}</Linha>
                  <Linha rotulo="E-mail">{dados.recipientEmail}</Linha>
                </dl>
              </div>
            </div>
          )}
        </FormSection>
      )}

      {etapa === 2 && (
        <FormSection
          number={2}
          title="Mensagem"
          description="Escolha um modelo e ajuste o texto. A saudação e a sua assinatura entram sozinhas."
        >
          <div className="space-y-2">
            <p id="envio-modelo-rotulo" className="text-corpo font-medium">
              Modelo de mensagem
            </p>
            <div role="radiogroup" aria-labelledby="envio-modelo-rotulo" className="flex flex-wrap gap-2">
              {MODELOS_DE_MENSAGEM.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={modelo === item.id}
                  onClick={() => escolherModelo(item.id)}
                  className={cn(
                    'text-corpo rounded-controle min-h-11 border px-4 font-medium transition-colors',
                    modelo === item.id
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-input bg-card text-muted-foreground hover:bg-muted',
                  )}
                >
                  {item.rotulo}
                </button>
              ))}
            </div>
            <p className="text-meta text-muted-foreground">Trocar o modelo refaz o texto da mensagem.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="envio-assunto">Assunto</Label>
            <Input
              id="envio-assunto"
              value={assunto}
              maxLength={LIMITE_ASSUNTO}
              onChange={(e) => setAssunto(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="envio-mensagem">Mensagem</Label>
            <Textarea
              id="envio-mensagem"
              value={mensagem}
              maxLength={LIMITE_MENSAGEM}
              onChange={(e) => setMensagem(e.target.value)}
              className="field-sizing-content max-h-80 min-h-40"
            />
            <p className="text-meta text-muted-foreground text-right tabular-nums">
              {mensagem.length.toLocaleString('pt-BR')} de {LIMITE_MENSAGEM.toLocaleString('pt-BR')} caracteres
            </p>
          </div>
        </FormSection>
      )}

      {etapa === 3 && (
        <FormSection
          number={3}
          title="Prévia e envio"
          description="É assim que o produtor vai ver o e-mail. Confira e envie."
        >
          {dados && (
            <dl className="space-y-2">
              <Linha rotulo="Para">
                {dados.recipientName}, {dados.recipientEmail}
              </Linha>
              <Linha rotulo="Assunto">{corpo.subject}</Linha>
            </dl>
          )}
          {previa.isPending && (
            <Skeleton aria-label="Montando a prévia" className="h-[28rem] w-full" />
          )}
          {previa.isError && (
            <EstadoErro
              titulo="Não foi possível montar a prévia"
              erro={previa.error}
              aoTentarDeNovo={() => void previa.refetch()}
            />
          )}
          {previa.data && <PreviaDoEmail html={previa.data.html} />}
        </FormSection>
      )}
    </ModalPadrao>
  )
}
