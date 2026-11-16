import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, MailCheck } from 'lucide-react'
import { ApiError } from '@/api/client'
import { pedirTrocaDeEmail, type TrocaDeEmailPendente } from '@/api/users'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { campoEmail } from '@/schemas/validacoes'

const schema = z.object({
  email: campoEmail(),
  senha: z.string().min(1, 'Digite a sua senha atual.'),
})
type FormData = z.infer<typeof schema>

const EMAIL_EM_USO = 'Este e-mail já está em uso'
const EMAIL_IGUAL = 'Este já é o e-mail da conta.'
const EMAIL_INVALIDO = 'Confira o e-mail digitado.'
const SENHA_INCORRETA = 'Senha incorreta. Confira e tente de novo.'

interface TrocarEmailDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly userId: string
  /** Chamado quando o servidor aceitou o pedido; o e-mail só muda depois da confirmação. */
  readonly aoPedir: (pendente: TrocaDeEmailPendente) => void
}

function MensagemDeErro({ id, texto }: { readonly id: string; readonly texto: string }) {
  return (
    <p id={id} role="alert" className="text-meta text-destructive-strong font-medium">
      {texto}
    </p>
  )
}

/**
 * Pedir a troca do e-mail da própria conta. Exige a senha atual (reautenticação) e NÃO troca nada
 * na hora: o servidor manda um link ao e-mail novo e outro ao atual, e só troca quando os dois
 * confirmam. Depois do envio a janela vira o aviso do que acontece agora. O 409 (e-mail de outra conta), o 400 de e-mail
 * e o de senha aparecem junto do campo certo, com o foco nele; outro erro vai no topo.
 */
export function TrocarEmailDialog({
  aberto,
  aoMudarAberto,
  userId,
  aoPedir,
}: TrocarEmailDialogProps) {
  const [erroApi, setErroApi] = useState<string | null>(null)
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [enviadoPara, setEnviadoPara] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', senha: '' },
  })

  const enviar = handleSubmit(async ({ email, senha }) => {
    setErroApi(null)
    try {
      const pendente = await pedirTrocaDeEmail(userId, {
        newEmail: email,
        currentPassword: senha,
      })
      aoPedir(pendente)
      setEnviadoPara(pendente.pendingEmail)
      reset()
    } catch (error) {
      const codigo = (error as ApiError | undefined)?.details as { code?: string } | undefined
      if (error instanceof ApiError && codigo?.code === 'EMAIL_CHANGE_WRONG_PASSWORD') {
        setError('senha', { message: SENHA_INCORRETA }, { shouldFocus: true })
      } else if (error instanceof ApiError && codigo?.code === 'EMAIL_UNCHANGED') {
        setError('email', { message: EMAIL_IGUAL }, { shouldFocus: true })
      } else if (error instanceof ApiError && error.status === 409) {
        setError('email', { message: EMAIL_EM_USO }, { shouldFocus: true })
      } else if (error instanceof ApiError && error.status === 400) {
        setError('email', { message: EMAIL_INVALIDO }, { shouldFocus: true })
      } else if (error instanceof ApiError && error.status === 429) {
        setErroApi('Muitas tentativas. Espere um minuto e tente de novo.')
      } else {
        setErroApi(
          error instanceof ApiError ? error.message : 'Não foi possível pedir a troca do e-mail.',
        )
      }
    }
  })

  function mudarAberto(proximo: boolean) {
    if (!proximo) {
      reset()
      setErroApi(null)
      setMostrarSenha(false)
      setEnviadoPara(null)
    }
    aoMudarAberto(proximo)
  }

  if (enviadoPara) {
    return (
      <ModalPadrao aberto={aberto} aoMudarAberto={mudarAberto} titulo="Trocar e-mail">
        <output className="bg-success-subtle text-success-strong ring-success/20 text-corpo rounded-controle flex items-start gap-2.5 px-4 py-3 ring-1">
          <MailCheck className="mt-1 size-4 shrink-0" aria-hidden />
          <span>
            Enviamos um link para <strong className="break-all">{enviadoPara}</strong> e outro
            para o seu e-mail de agora. O e-mail só muda depois que os dois confirmarem.
          </span>
        </output>
        <p className="text-corpo text-muted-foreground">
          Os links valem por 1 hora, em qualquer ordem. Até os dois confirmarem, você
          continua entrando com o e-mail de agora. Se não foi você, use o &quot;Não fui eu&quot;
          do e-mail que enviamos para o endereço de agora.
        </p>
      </ModalPadrao>
    )
  }

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={mudarAberto}
      titulo="Trocar e-mail"
      rotuloPrincipal="Enviar links de confirmação"
      aoEnviar={enviar}
      enviando={isSubmitting}
      erro={erroApi}
      alterado={isDirty}
      oQueSePerde="o novo e-mail"
    >
      <div className="space-y-2">
        <Label htmlFor="trocar-email-novo">Novo e-mail</Label>
        <Input
          id="trocar-email-novo"
          type="email"
          autoComplete="email"
          invalid={!!errors.email}
          aria-describedby={errors.email ? 'erro-trocar-email-novo' : undefined}
          {...register('email')}
        />
        {errors.email?.message && (
          <MensagemDeErro id="erro-trocar-email-novo" texto={errors.email.message} />
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="trocar-email-senha">Senha atual</Label>
        <div className="relative">
          <Input
            id="trocar-email-senha"
            type={mostrarSenha ? 'text' : 'password'}
            autoComplete="current-password"
            className="pr-12"
            invalid={!!errors.senha}
            aria-describedby={errors.senha ? 'erro-trocar-email-senha' : undefined}
            {...register('senha')}
          />
          <button
            type="button"
            onClick={() => setMostrarSenha((atual) => !atual)}
            aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
            aria-pressed={mostrarSenha}
            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-0 grid size-11 -translate-y-1/2 place-items-center rounded transition-colors"
          >
            {mostrarSenha ? (
              <EyeOff className="size-4" aria-hidden />
            ) : (
              <Eye className="size-4" aria-hidden />
            )}
          </button>
        </div>
        {errors.senha?.message && (
          <MensagemDeErro id="erro-trocar-email-senha" texto={errors.senha.message} />
        )}
        <p className="text-meta text-muted-foreground">
          Pedimos a senha para confirmar que é você. Os links de confirmação vão para o
          e-mail novo e para o de agora.
        </p>
      </div>
    </ModalPadrao>
  )
}
