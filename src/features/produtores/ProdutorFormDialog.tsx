import type { Produtor } from '@/api/tipos'
import { useProdutorForm } from './useProdutorForm'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface ProdutorFormDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  /** Presente = edição; ausente = criação. */
  readonly produtor?: Produtor | null
  readonly aoSalvar: (produtor: Produtor) => void
}

export function ProdutorFormDialog({
  aberto,
  aoMudarAberto,
  produtor = null,
  aoSalvar,
}: ProdutorFormDialogProps) {
  const { register, errors, isSubmitting, alterado, onSubmit, erroApi } = useProdutorForm(
    produtor,
    aberto,
    (resultado) => {
      aoMudarAberto(false)
      aoSalvar(resultado)
    },
  )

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
            placeholder="000.000.000-00"
            invalid={!!errors.documento}
            aria-describedby={errors.documento ? 'erro-produtor-documento' : undefined}
            {...register('documento')}
          />
          {errors.documento && (
            <p id="erro-produtor-documento" className="text-meta text-destructive-strong font-medium">
              {errors.documento.message}
            </p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="produtor-whatsapp">WhatsApp</Label>
        <Input id="produtor-whatsapp" {...register('whatsapp')} />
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
    </ModalPadrao>
  )
}
