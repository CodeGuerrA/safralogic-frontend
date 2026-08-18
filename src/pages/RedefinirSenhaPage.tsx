import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CheckCircle2, TriangleAlert } from 'lucide-react'
import { resetPassword } from '@/api/auth'
import { ApiError } from '@/api/client'
import { PaginaPublica } from '@/components/layout/PaginaPublica'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const schema = z
  .object({
    email: z.string().min(1, 'Informe seu e-mail.').email('E-mail inválido.'),
    code: z.string().regex(/^\d{6}$/, 'O código tem 6 dígitos.'),
    newPassword: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres.'),
    confirmarSenha: z.string().min(1, 'Confirme a nova senha.'),
  })
  .refine((dados) => dados.newPassword === dados.confirmarSenha, {
    message: 'As senhas não coincidem.',
    path: ['confirmarSenha'],
  })

type FormData = z.infer<typeof schema>

interface LocationState {
  email?: string
}

export function RedefinirSenhaPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as LocationState | null

  const [concluido, setConcluido] = useState(false)
  const [erroApi, setErroApi] = useState<string | null>(null)

  const { register, handleSubmit, formState, setValue } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: state?.email ?? '' },
  })

  useEffect(() => {
    if (state?.email) setValue('email', state.email)
  }, [state?.email, setValue])

  useEffect(() => {
    if (!concluido) return
    const t = setTimeout(() => navigate('/login', { replace: true }), 1500)
    return () => clearTimeout(t)
  }, [concluido, navigate])

  const onSubmit = handleSubmit(async (dados) => {
    setErroApi(null)
    try {
      await resetPassword(dados.email, dados.code, dados.newPassword)
      setConcluido(true)
    } catch (error) {
      setErroApi(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível conectar ao servidor. Verifique se o backend está no ar.',
      )
    }
  })

  if (concluido) {
    return (
      <PaginaPublica titulo="Senha redefinida">
        <div
          role="status"
          className="bg-success-subtle text-success-strong ring-success/20 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>Pronto! Redirecionando para o login...</span>
        </div>
      </PaginaPublica>
    )
  }

  return (
    <PaginaPublica
      titulo="Redefinir senha"
      subtitulo="Digite o código de 6 dígitos que enviamos por e-mail e escolha a nova senha."
    >
      {erroApi && (
        <div
          role="alert"
          className="bg-destructive-subtle text-destructive-strong ring-destructive/20 mb-5 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{erroApi}</span>
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            invalid={!!formState.errors.email}
            aria-describedby={formState.errors.email ? 'erro-email' : undefined}
            {...register('email')}
          />
          {formState.errors.email && (
            <p id="erro-email" className="text-destructive text-xs">
              {formState.errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="code">Código de 6 dígitos</Label>
          <Input
            id="code"
            inputMode="numeric"
            maxLength={6}
            autoComplete="one-time-code"
            invalid={!!formState.errors.code}
            aria-describedby={formState.errors.code ? 'erro-code' : undefined}
            {...register('code')}
          />
          {formState.errors.code && (
            <p id="erro-code" className="text-destructive text-xs">
              {formState.errors.code.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="newPassword">Nova senha</Label>
          <Input
            id="newPassword"
            type="password"
            autoComplete="new-password"
            invalid={!!formState.errors.newPassword}
            aria-describedby={formState.errors.newPassword ? 'erro-newPassword' : undefined}
            {...register('newPassword')}
          />
          {formState.errors.newPassword && (
            <p id="erro-newPassword" className="text-destructive text-xs">
              {formState.errors.newPassword.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmarSenha">Confirmar nova senha</Label>
          <Input
            id="confirmarSenha"
            type="password"
            autoComplete="new-password"
            invalid={!!formState.errors.confirmarSenha}
            aria-describedby={
              formState.errors.confirmarSenha ? 'erro-confirmarSenha' : undefined
            }
            {...register('confirmarSenha')}
          />
          {formState.errors.confirmarSenha && (
            <p id="erro-confirmarSenha" className="text-destructive text-xs">
              {formState.errors.confirmarSenha.message}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" loading={formState.isSubmitting} className="w-full">
          {formState.isSubmitting ? 'Redefinindo...' : 'Redefinir senha'}
        </Button>
      </form>
    </PaginaPublica>
  )
}
