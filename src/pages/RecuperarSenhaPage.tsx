import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowRight, MailCheck, TriangleAlert } from 'lucide-react'
import { forgotPassword } from '@/api/auth'
import { ApiError } from '@/api/client'
import { PaginaPublica } from '@/components/layout/PaginaPublica'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const schema = z.object({
  email: z.string().min(1, 'Informe seu e-mail.').email('E-mail inválido.'),
})

type FormData = z.infer<typeof schema>

function mensagemErro(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Não foi possível conectar ao servidor. Verifique se o backend está no ar.'
  }
  if (error.status === 404) return 'E-mail não cadastrado.'
  if (error.status === 400) return 'Dados inválidos. Confira o e-mail informado.'
  return error.message
}

export function RecuperarSenhaPage() {
  const navigate = useNavigate()
  const [enviado, setEnviado] = useState(false)
  const [emailEnviado, setEmailEnviado] = useState('')
  const [erroApi, setErroApi] = useState<string | null>(null)

  const { register, handleSubmit, formState } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = handleSubmit(async (dados) => {
    setErroApi(null)
    try {
      await forgotPassword(dados.email)
      setEmailEnviado(dados.email)
      setEnviado(true)
    } catch (error) {
      setErroApi(mensagemErro(error))
    }
  })

  if (enviado) {
    return (
      <PaginaPublica titulo="Verifique seu e-mail">
        <div
          role="status"
          className="bg-success-subtle text-success-strong ring-success/20 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
        >
          <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>Se o e-mail estiver cadastrado, você receberá um código de recuperação.</span>
        </div>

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
            className="text-muted-foreground hover:text-foreground block text-center text-sm transition-colors"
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

        <Button type="submit" size="lg" loading={formState.isSubmitting} className="w-full">
          {formState.isSubmitting ? 'Enviando...' : 'Enviar código'}
        </Button>

        <Link
          to="/login"
          className="text-muted-foreground hover:text-foreground block text-center text-sm transition-colors"
        >
          Voltar para o login
        </Link>
      </form>
    </PaginaPublica>
  )
}
