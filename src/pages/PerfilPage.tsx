import { CheckCircle2, TriangleAlert } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { useEditarEmailForm } from '@/features/perfil/useEditarEmailForm'
import { useTrocarSenhaForm } from '@/features/perfil/useTrocarSenhaForm'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

const PAPEIS: Record<string, string> = {
  AGRONOMO: 'Agrônomo',
  DEV: 'Desenvolvedor',
}

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  const primeira = partes[0]?.[0] ?? ''
  const ultima = partes.length > 1 ? (partes.at(-1)?.[0] ?? '') : ''
  return (primeira + ultima).toUpperCase()
}

function Aviso({ tipo, texto }: { readonly tipo: 'sucesso' | 'erro'; readonly texto: string }) {
  const Icone = tipo === 'sucesso' ? CheckCircle2 : TriangleAlert
  return (
    <div
      role={tipo === 'sucesso' ? 'status' : 'alert'}
      className={
        tipo === 'sucesso'
          ? 'bg-success-subtle text-success-strong ring-success/20 mb-4 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1'
          : 'bg-destructive-subtle text-destructive-strong ring-destructive/20 mb-4 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1'
      }
    >
      <Icone className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{texto}</span>
    </div>
  )
}

export function PerfilPage() {
  const { user } = useAuth()
  const nome = user?.name || 'Usuário'
  const papel = PAPEIS[user?.role ?? ''] ?? user?.role ?? ''

  const email = useEditarEmailForm(user?.userId ?? '', user?.email ?? '', () => {})
  const senha = useTrocarSenhaForm(user?.userId ?? '')

  return (
    <div className="max-w-2xl space-y-5">
      <CabecalhoPagina titulo="Meu perfil" />
      <Card>
        <div className="flex items-center gap-4">
          <span className="bg-primary text-primary-foreground grid size-14 shrink-0 place-items-center rounded-full text-lg font-semibold">
            {iniciais(nome)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{nome}</p>
            <p className="text-muted-foreground text-sm">{papel}</p>
            <p className="text-muted-foreground truncate text-sm">{user?.email}</p>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>E-mail</CardTitle>
        </CardHeader>
        <CardContent>
          {email.sucesso && <Aviso tipo="sucesso" texto="E-mail atualizado." />}
          {email.erroApi && <Aviso tipo="erro" texto={email.erroApi} />}
          <form onSubmit={email.onSubmit} noValidate className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="perfil-email">E-mail</Label>
              <Input
                id="perfil-email"
                type="email"
                invalid={!!email.errors.email}
                aria-describedby={email.errors.email ? 'erro-perfil-email' : undefined}
                {...email.register('email')}
              />
              {email.errors.email && (
                <p id="erro-perfil-email" className="text-destructive text-xs">
                  {email.errors.email.message}
                </p>
              )}
            </div>
            <Button type="submit" loading={email.isSubmitting}>
              Salvar e-mail
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Segurança</CardTitle>
        </CardHeader>
        <CardContent>
          {senha.sucesso && <Aviso tipo="sucesso" texto="Senha alterada." />}
          {senha.erroApi && <Aviso tipo="erro" texto={senha.erroApi} />}
          <form onSubmit={senha.onSubmit} noValidate className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="perfil-senha-atual">Senha atual</Label>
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
              {senha.errors.currentPassword && (
                <p id="erro-perfil-senha-atual" className="text-destructive text-xs">
                  {senha.errors.currentPassword.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="perfil-senha-nova">Nova senha</Label>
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
              {senha.errors.newPassword && (
                <p id="erro-perfil-senha-nova" className="text-destructive text-xs">
                  {senha.errors.newPassword.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="perfil-senha-confirmar">Confirmar nova senha</Label>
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
              {senha.errors.confirmarSenha && (
                <p id="erro-perfil-senha-confirmar" className="text-destructive text-xs">
                  {senha.errors.confirmarSenha.message}
                </p>
              )}
            </div>

            <Button type="submit" loading={senha.isSubmitting}>
              Trocar senha
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
