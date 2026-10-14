import { useWatch } from 'react-hook-form'
import type { Produtor } from '@/api/tipos'
import { useProdutorForm } from './useProdutorForm'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { FormSection } from '@/components/ui/form-section'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface ProdutorFormDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  /** Presente = edição; ausente = criação. */
  readonly produtor?: Produtor | null
  readonly aoSalvar: (produtor: Produtor) => void
}

function digitosDoDocumento(documento: string | undefined) {
  return (documento ?? '').replaceAll(/\D/g, '').length
}

function documentoInformado(documento: string | undefined) {
  return digitosDoDocumento(documento) === 11 ? 'CPF informado' : 'CNPJ informado'
}

export function ProdutorFormDialog({
  aberto,
  aoMudarAberto,
  produtor = null,
  aoSalvar,
}: ProdutorFormDialogProps) {
  const { register, control, errors, isSubmitting, alterado, onSubmit, erroApi } =
    useProdutorForm(produtor, aberto, (resultado) => {
      aoMudarAberto(false)
      aoSalvar(resultado)
    })
  const [nome, documento, whatsapp, email] = useWatch({
    control,
    name: ['name', 'documento', 'whatsapp', 'email'],
  })

  const documentoCompleto = [11, 14].includes(digitosDoDocumento(documento))
  const faltam =
    (nome?.trim().length >= 2 ? 0 : 1) +
    (email?.trim() ? 0 : 1) +
    (produtor || documentoCompleto ? 0 : 1)

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo={produtor ? 'Editar produtor' : 'Cadastrar produtor'}
      descricao={
        produtor
          ? 'Atualize os dados do produtor.'
          : 'Produtores são a base do sistema: fazendas e talhões ficam vinculados a eles.'
      }
      rotuloPrincipal="Salvar produtor"
      aoEnviar={onSubmit}
      enviando={isSubmitting}
      erro={erroApi}
      alterado={alterado}
      oQueSePerde={produtor ? 'as alterações' : 'o cadastro'}
      faltam={faltam}
      paraQue="salvar o produtor"
      resumo={{
        titulo: 'Resumo do produtor',
        linhas: [
          { rotulo: 'Nome', valor: nome?.trim(), vazio: 'Digite o nome' },
          ...(produtor
            ? []
            : [
                {
                  rotulo: 'Documento',
                  valor: documentoCompleto ? documentoInformado(documento) : undefined,
                  vazio: 'Digite o CPF ou o CNPJ',
                },
              ]),
          { rotulo: 'WhatsApp', valor: whatsapp?.trim(), vazio: 'Sem WhatsApp' },
          { rotulo: 'E-mail', valor: email?.trim(), vazio: 'Digite o e-mail' },
          {
            rotulo: 'Depois de salvar',
            valor: 'O produtor aparece na lista e já pode receber fazendas.',
            vazio: '',
          },
        ],
      }}
    >
      <FormSection
        number={1}
        title="Quem é o produtor"
        description="O nome como aparece nos relatórios e o documento de quem responde pela produção."
      >
        <div className="space-y-2">
          <Label htmlFor="produtor-name">Nome</Label>
          <Input
            id="produtor-name"
            invalid={!!errors.name}
            aria-describedby={errors.name ? 'erro-produtor-name' : undefined}
            {...register('name')}
          />
          {errors.name && (
            <p id="erro-produtor-name" className="text-meta text-destructive-strong font-medium">
              {errors.name.message}
            </p>
          )}
        </div>

        {/*
          Só na criação. O documento é guardado como hash irreversível (HMAC
          com pepper, por LGPD), então não há como exibi-lo para conferência
          na edição — e o campo vinha preenchido com a máscara, que travava
          qualquer alteração de nome, e-mail ou WhatsApp.
        */}
        {!produtor && (
          <div className="space-y-2">
            <Label htmlFor="produtor-documento">CPF ou CNPJ</Label>
            <Input
              id="produtor-documento"
              inputMode="numeric"
              placeholder="000.000.000-00"
              invalid={!!errors.documento}
              aria-describedby={errors.documento ? 'erro-produtor-documento' : undefined}
              {...register('documento')}
            />
            {errors.documento && (
              <p
                id="erro-produtor-documento"
                className="text-meta text-destructive-strong font-medium"
              >
                {errors.documento.message}
              </p>
            )}
          </div>
        )}
      </FormSection>

      <FormSection
        number={2}
        title="Contato"
        description="Por onde o produtor recebe a recomendação e os relatórios."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="produtor-whatsapp">
              WhatsApp <span className="text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Input id="produtor-whatsapp" type="tel" inputMode="tel" {...register('whatsapp')} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="produtor-email">E-mail</Label>
            <Input
              id="produtor-email"
              type="email"
              invalid={!!errors.email}
              aria-describedby={errors.email ? 'erro-produtor-email' : undefined}
              {...register('email')}
            />
            {errors.email && (
              <p id="erro-produtor-email" className="text-meta text-destructive-strong font-medium">
                {errors.email.message}
              </p>
            )}
          </div>
        </div>
      </FormSection>
    </ModalPadrao>
  )
}
