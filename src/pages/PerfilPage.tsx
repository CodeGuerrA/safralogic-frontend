import type { ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/useAuth'
import { useEditarEmailForm } from '@/features/perfil/useEditarEmailForm'
import { useTrocarSenhaForm } from '@/features/perfil/useTrocarSenhaForm'
import { Superficie, SuperficieTitulo } from '@/components/ui/superficie'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

const PAPEIS: Record<string, string> = {
  AGRONOMO: 'Agrônomo',
  DEV: 'Desenvolvedor',
}

function ErroDoServidor({ texto }: { readonly texto: string }) {
  return (
    <div
      role="alert"
      className="bg-destructive-subtle text-destructive-strong ring-destructive/20 text-corpo rounded-controle flex items-start gap-2.5 px-4 py-3 ring-1"
    >
      <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
      <span>{texto}</span>
    </div>
  )
}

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
        <p id={`erro-${id}`} className="text-meta text-destructive-strong font-medium">
          {erro}
        </p>
      )}
    </div>
  )
}

export function PerfilPage() {
  const { user } = useAuth()
  const nome = user?.name || 'Usuário'
  const papel = PAPEIS[user?.role ?? ''] ?? user?.role ?? ''

  const email = useEditarEmailForm(user?.userId ?? '', user?.email ?? '', () =>
    toast.success('E-mail salvo'),
  )
  const senha = useTrocarSenhaForm(user?.userId ?? '', () =>
    toast.success('Senha trocada'),
  )

  /*
   * Dois formulários independentes, uma ação principal: o botão fica verde só no
   * formulário que tem alteração. Sem nada digitado, os dois são neutros.
   */
  return (
    <div className="w-full max-w-2xl space-y-8">
      <CabecalhoPagina
        titulo="Meu perfil"
        descricao={papel ? `${nome}, ${papel.toLowerCase()}` : nome}
      />

      {/* Uma superfície, cada formulário com a sua faixa de título, sem cartões soltos. */}
      <Superficie>
        <section>
          <SuperficieTitulo titulo="E-mail" />
          <form onSubmit={email.onSubmit} noValidate className="space-y-4 p-4 sm:p-6">
            {email.erroApi && <ErroDoServidor texto={email.erroApi} />}
            <Campo id="perfil-email" rotulo="E-mail" erro={email.errors.email?.message}>
              <Input
                id="perfil-email"
                type="email"
                autoComplete="email"
                invalid={!!email.errors.email}
                aria-describedby={email.errors.email ? 'erro-perfil-email' : undefined}
                {...email.register('email')}
              />
            </Campo>
            <Button
              type="submit"
              variant={email.alterado ? 'primary' : 'secondary'}
              loading={email.isSubmitting}
            >
              Salvar e-mail
            </Button>
          </form>
        </section>

        <section className="border-border border-t">
          <SuperficieTitulo titulo="Senha" />
          <form onSubmit={senha.onSubmit} noValidate className="space-y-4 p-4 sm:p-6">
            {senha.erroApi && <ErroDoServidor texto={senha.erroApi} />}
            <Campo
              id="perfil-senha-atual"
              rotulo="Senha atual"
              erro={senha.errors.currentPassword?.message}
            >
              <Input
                id="perfil-senha-atual"
                type="password"
                autoComplete="current-password"
                invalid={!!senha.errors.currentPassword}
                aria-describedby={
                  senha.errors.currentPassword ? 'erro-perfil-senha-atual' : undefined
                }
                {...senha.register('currentPassword')}
              />
            </Campo>
            <Campo
              id="perfil-senha-nova"
              rotulo="Nova senha"
              erro={senha.errors.newPassword?.message}
            >
              <Input
                id="perfil-senha-nova"
                type="password"
                autoComplete="new-password"
                invalid={!!senha.errors.newPassword}
                aria-describedby={
                  senha.errors.newPassword ? 'erro-perfil-senha-nova' : undefined
                }
                {...senha.register('newPassword')}
              />
            </Campo>
            <Campo
              id="perfil-senha-confirmar"
              rotulo="Confirmar nova senha"
              erro={senha.errors.confirmarSenha?.message}
            >
              <Input
                id="perfil-senha-confirmar"
                type="password"
                autoComplete="new-password"
                invalid={!!senha.errors.confirmarSenha}
                aria-describedby={
                  senha.errors.confirmarSenha ? 'erro-perfil-senha-confirmar' : undefined
                }
                {...senha.register('confirmarSenha')}
              />
            </Campo>
            <Button
              type="submit"
              variant={senha.alterado ? 'primary' : 'secondary'}
              loading={senha.isSubmitting}
            >
              Trocar senha
            </Button>
          </form>
        </section>
      </Superficie>
    </div>
  )
}
