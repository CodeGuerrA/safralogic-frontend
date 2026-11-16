import type { ReactNode } from 'react'
import { FileText } from 'lucide-react'
import { ROTULO_TIPO_RELATORIO, type Relatorio } from '@/api/tipos'
import { EstadoErro } from '@/components/EstadoErro'
import { FormSection } from '@/components/ui/form-section'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Skeleton } from '@/components/ui/skeleton'
import { formatarDataHora } from '@/lib/formatadores'
import { IndicadorDeEtapas } from './IndicadorDeEtapas'
import { AvisoSemEmailDoProdutor } from './AvisoSemEmailDoProdutor'
import { EtapaMensagem } from './EtapaMensagem'
import { formatarTamanhoDoArquivo } from './modelosDeMensagem'
import { PreviaDoEmail } from './PreviaDoEmail'
import { useEnvioDoRelatorio } from './useEnvioDoRelatorio'

const ETAPAS = ['Relatório e destinatário', 'Mensagem', 'Prévia e envio'] as const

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
  const {
    etapa,
    voltar,
    modelo,
    assunto,
    mensagem,
    corpo,
    rascunho,
    previa,
    envio,
    erroDoEnvio,
    semEmail,
    faltam,
    desabilitado,
    alterado,
    editarAssunto,
    editarMensagem,
    escolherModelo,
    avancarOuEnviar,
  } = useEnvioDoRelatorio({ aberto, aoMudarAberto, relatorio, nomeTalhao })

  if (!relatorio) return null

  const tipo = ROTULO_TIPO_RELATORIO[relatorio.type]
  const dados = rascunho.data
  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo="Enviar relatório ao produtor"
      rotuloPrincipal={etapa === 3 ? 'Enviar e-mail' : 'Avançar'}
      aoEnviar={avancarOuEnviar}
      aoVoltar={etapa > 1 ? voltar : undefined}
      enviando={envio.isPending}
      avisoAoFecharEnviando={{
        titulo: 'Fechar durante o envio?',
        texto:
          'O e-mail pode já estar a caminho do produtor. Se fechar, você não verá a confirmação nem poderá corrigir um erro.',
      }}
      desabilitado={desabilitado}
      erro={erroDoEnvio}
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

          {semEmail && <AvisoSemEmailDoProdutor produtorId={produtorId} />}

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
        <EtapaMensagem
          modelo={modelo}
          assunto={assunto}
          mensagem={mensagem}
          aoEscolherModelo={escolherModelo}
          aoEditarAssunto={editarAssunto}
          aoEditarMensagem={editarMensagem}
        />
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
