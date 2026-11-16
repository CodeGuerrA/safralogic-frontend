import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { FormSection } from '@/components/ui/form-section'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useTrocarSenhaForm } from './useTrocarSenhaForm'

function Campo({
  id,
  rotulo,
  erro,
  children,
}: {
  readonly id: string
  readonly rotulo: string
  readonly erro?: string
  readonly children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
      {erro && (
        <p
          id={`erro-${id}`}
          role="alert"
          className="text-meta text-destructive-strong font-medium"
        >
          {erro}
        </p>
      )}
    </div>
  )
}

interface TrocarSenhaDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly userId: string
}

/**
 * Trocar a senha sem sair do que se está fazendo: a página "Meu perfil" saiu e esta
 * era a única função dela que se usava. Abre pelo menu da conta (pé do menu verde ou topo do celular).
 */
export function TrocarSenhaDialog({
  aberto,
  aoMudarAberto,
  userId,
}: TrocarSenhaDialogProps) {
  const senha = useTrocarSenhaForm(userId, () => {
    toast.success('Senha trocada')
    aoMudarAberto(false)
  })

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo="Trocar senha"
      rotuloPrincipal="Trocar senha"
      aoEnviar={senha.onSubmit}
      enviando={senha.isSubmitting}
      erro={senha.erroApi}
      alterado={senha.alterado}
      oQueSePerde="a nova senha"
      faltam={senha.situacao.faltam}
      paraQue="trocar a senha"
      resumo={{
        titulo: 'Resumo da troca',
        linhas: [
          {
            rotulo: 'Senha atual',
            valor: senha.situacao.atualPreenchida ? 'Preenchida' : undefined,
            vazio: 'Digite a senha que você usa hoje',
          },
          {
            rotulo: 'Nova senha',
            valor: senha.situacao.novaForte ? 'Forte o bastante' : undefined,
            vazio:
              'Mínimo de 8 caracteres, com letra maiúscula, minúscula, número e símbolo',
          },
          {
            rotulo: 'Confirmação',
            valor: senha.situacao.confere ? 'Confere com a nova senha' : undefined,
            vazio: 'Digite a nova senha de novo',
          },
        ],
      }}
    >
      <FormSection
        number={1}
        title="Sua senha de hoje"
        description="Para confirmar que é você quem está trocando."
      >
        <Campo
          id="trocar-senha-atual"
          rotulo="Senha atual"
          erro={senha.errors.currentPassword?.message}
        >
          <Input
            id="trocar-senha-atual"
            type="password"
            autoComplete="current-password"
            invalid={!!senha.errors.currentPassword}
            aria-describedby={
              senha.errors.currentPassword ? 'erro-trocar-senha-atual' : undefined
            }
            {...senha.register('currentPassword')}
          />
        </Campo>
      </FormSection>

      <FormSection
        number={2}
        title="Escolha a senha nova"
        description="Digite duas vezes, igual, para não errar."
      >
        <Campo
          id="trocar-senha-nova"
          rotulo="Nova senha"
          erro={senha.errors.newPassword?.message}
        >
          <Input
            id="trocar-senha-nova"
            type="password"
            autoComplete="new-password"
            invalid={!!senha.errors.newPassword}
            aria-describedby={
              senha.errors.newPassword ? 'erro-trocar-senha-nova' : undefined
            }
            {...senha.register('newPassword')}
          />
        </Campo>
        <Campo
          id="trocar-senha-confirmar"
          rotulo="Confirmar nova senha"
          erro={senha.errors.confirmarSenha?.message}
        >
          <Input
            id="trocar-senha-confirmar"
            type="password"
            autoComplete="new-password"
            invalid={!!senha.errors.confirmarSenha}
            aria-describedby={
              senha.errors.confirmarSenha ? 'erro-trocar-senha-confirmar' : undefined
            }
            {...senha.register('confirmarSenha')}
          />
        </Campo>
      </FormSection>
    </ModalPadrao>
  )
}
