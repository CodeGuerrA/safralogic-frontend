import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { campoEmail } from '@/schemas/validacoes'
import { ArrowRight, MailCheck, TriangleAlert } from 'lucide-react'
import { ApiError } from '@/data/erro-da-api'
import { useRecuperarSenha } from '@/features/auth/data/senha'
import { PaginaPublica } from '@/components/layout/PaginaPublica'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const schema = z.object({
  email: campoEmail(),
})

type FormData = z.infer<typeof schema>

function mensagemErro(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'O servidor não respondeu. Confira a internet e tente de novo; se continuar, avise o suporte.'
  }
  if (error.status === 404) return 'Não há conta com esse e-mail. Confira se digitou o mesmo do cadastro.'
  if (error.status === 400) return 'Confira o e-mail digitado.'
  return error.message
}

export function RecuperarSenhaPage() {
  const navigate = useNavigate()
  const recuperar = useRecuperarSenha()
  const [enviado, setEnviado] = useState(false)
  const [emailEnviado, setEmailEnviado] = useState('')
  const [erroApi, setErroApi] = useState<string | null>(null)

  const { register, handleSubmit, formState } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = handleSubmit(async (dados) => {
    setErroApi(null)
    try {
      await recuperar.mutateAsync(dados.email)
      setEmailEnviado(dados.email)
      setEnviado(true)
    } catch (error) {
      setErroApi(mensagemErro(error))
    }
  })

  if (enviado) {
    return (
      <PaginaPublica titulo="Verifique seu e-mail">
        <output className="bg-success-subtle text-success-strong ring-success/20 text-corpo rounded-controle flex items-start gap-2.5 px-4 py-3 ring-1">
          <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>Se o e-mail estiver cadastrado, você receberá um código de recuperação.</span>
        </output>

        <div className="mt-6 space-y-3">
          <Button
            className="w-full"
            onClick={() => navigate('/redefinir-senha', { state: { email: emailEnviado } })}
          >
            Já tenho o código
            <ArrowRight className="opacity-80" aria-hidden />
          </Button>
          <Link
            to="/login"
            className="text-meta text-muted-foreground hover:text-foreground block text-center font-medium transition-colors max-lg:flex max-lg:min-h-11 max-lg:items-center max-lg:justify-center"
          >
            Voltar para o login
          </Link>
        </div>
      </PaginaPublica>
    )
  }

  return (
    <PaginaPublica
      titulo="Recuperar senha"
      subtitulo="Informe seu e-mail cadastrado para receber um código de recuperação."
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
            <p id="erro-email" className="text-meta text-destructive-strong font-medium">
              {formState.errors.email.message}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" loading={formState.isSubmitting} className="w-full">
          {formState.isSubmitting ? 'Enviando...' : 'Enviar código'}
        </Button>

        <Link
          to="/login"
          className="text-meta text-muted-foreground hover:text-foreground block text-center font-medium transition-colors max-lg:flex max-lg:min-h-11 max-lg:items-center max-lg:justify-center"
        >
          Voltar para o login
        </Link>
      </form>
    </PaginaPublica>
  )
}
