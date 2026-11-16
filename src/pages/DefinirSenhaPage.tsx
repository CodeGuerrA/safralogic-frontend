import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { campoConfirmacaoSenha, campoSenhaForte, SENHAS_DIFERENTES, senhasConferem } from '@/schemas/validacoes'
import { CheckCircle2, TriangleAlert } from 'lucide-react'
import { ApiError } from '@/data/erro-da-api'
import { useDefinirSenhaPermanente } from '@/features/auth/data/senha'
import {
  limparTrocaSenha,
  obterSenhaTemporaria,
  obterUserIdTrocaSenha,
} from '@/features/auth/trocaSenha'
import { PaginaPublica } from '@/components/layout/PaginaPublica'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const schema = z
  .object({
    // Prova de posse da conta (SEC-03): o backend recusa a troca sem ela.
    temporaryPassword: z.string().min(1, 'Digite a senha temporária que chegou por e-mail.'),
    newPassword: campoSenhaForte(),
    confirmarSenha: campoConfirmacaoSenha(),
  })
  .refine(senhasConferem, SENHAS_DIFERENTES)

type FormData = z.infer<typeof schema>

export function DefinirSenhaPage() {
  const navigate = useNavigate()
  const definir = useDefinirSenhaPermanente()
  const [userId] = useState(() => obterUserIdTrocaSenha())
  const [concluido, setConcluido] = useState(false)
  const [erroApi, setErroApi] = useState<string | null>(null)
  // Vinda do login, a senha temporária já é conhecida (só em memória) e o campo fica oculto.
  const [pedirSenhaTemporaria, setPedirSenhaTemporaria] = useState(
    () => !obterSenhaTemporaria(),
  )

  const { register, handleSubmit, formState, setValue } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { temporaryPassword: obterSenhaTemporaria() ?? '' },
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
      await definir.mutateAsync({
        userId,
        temporaryPassword: dados.temporaryPassword,
        newPassword: dados.newPassword,
      })
      limparTrocaSenha()
      setConcluido(true)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setValue('temporaryPassword', '')
        setPedirSenhaTemporaria(true)
        setErroApi(
          'A senha temporária não confere. Digite a senha que chegou por e-mail ou entre de novo pelo login.',
        )
        return
      }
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
        <output className="bg-success-subtle text-success-strong ring-success/20 text-corpo rounded-controle flex items-start gap-2.5 px-4 py-3 ring-1">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>Pronto! Faça login com sua nova senha.</span>
        </output>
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
          className="bg-destructive-subtle text-destructive-strong ring-destructive/20 text-corpo rounded-controle mb-5 flex items-start gap-2.5 px-4 py-3 ring-1"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{erroApi}</span>
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {pedirSenhaTemporaria && (
          <div className="space-y-2">
            <Label htmlFor="temporaryPassword">Senha temporária (a do e-mail)</Label>
            <Input
              id="temporaryPassword"
              type="password"
              autoComplete="current-password"
              invalid={!!formState.errors.temporaryPassword}
              aria-describedby={
                formState.errors.temporaryPassword ? 'erro-temporaryPassword' : undefined
              }
              {...register('temporaryPassword')}
            />
            {formState.errors.temporaryPassword && (
              <p
                id="erro-temporaryPassword"
                className="text-meta text-destructive-strong font-medium"
              >
                {formState.errors.temporaryPassword.message}
              </p>
            )}
          </div>
        )}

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
            <p id="erro-newPassword" className="text-meta text-destructive-strong font-medium">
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
            <p id="erro-confirmarSenha" className="text-meta text-destructive-strong font-medium">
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
