import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CheckCircle2, TriangleAlert } from 'lucide-react'
import { definirSenhaPermanente } from '@/api/auth'
import { ApiError } from '@/api/client'
import { obterUserIdTrocaSenha, limparUserIdTrocaSenha } from '@/features/auth/trocaSenha'
import { PaginaPublica } from '@/components/layout/PaginaPublica'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/** Mesma regra do backend (UserSetPasswordRequest): maiúscula, minúscula, número, especial, 8+. */
const REGEX_SENHA_FORTE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/

const schema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'Mínimo de 8 caracteres.')
      .regex(
        REGEX_SENHA_FORTE,
        'Precisa de maiúscula, minúscula, número e um dos especiais @$!%*?&.',
      ),
    confirmarSenha: z.string().min(1, 'Confirme a nova senha.'),
  })
  .refine((dados) => dados.newPassword === dados.confirmarSenha, {
    message: 'As senhas não coincidem.',
    path: ['confirmarSenha'],
  })

type FormData = z.infer<typeof schema>

export function DefinirSenhaPage() {
  const navigate = useNavigate()
  const [userId] = useState(() => obterUserIdTrocaSenha())
  const [concluido, setConcluido] = useState(false)
  const [erroApi, setErroApi] = useState<string | null>(null)

  const { register, handleSubmit, formState } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  useEffect(() => {
    if (!concluido) return
    const t = setTimeout(() => navigate('/login', { replace: true }), 1500)
    return () => clearTimeout(t)
  }, [concluido, navigate])

  if (!userId) return <Navigate to="/login" replace />

  const onSubmit = handleSubmit(async (dados) => {
    setErroApi(null)
    try {
      await definirSenhaPermanente(userId, dados.newPassword)
      limparUserIdTrocaSenha()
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
      <PaginaPublica titulo="Senha definida">
        <div
          role="status"
          className="bg-success-subtle text-success-strong ring-success/20 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>Pronto! Faça login com sua nova senha.</span>
        </div>
      </PaginaPublica>
    )
  }

  return (
    <PaginaPublica
      titulo="Defina sua senha"
      subtitulo="Este é seu primeiro acesso — escolha uma senha definitiva para continuar."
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
          {formState.isSubmitting ? 'Salvando...' : 'Definir senha'}
        </Button>
      </form>
    </PaginaPublica>
  )
}
