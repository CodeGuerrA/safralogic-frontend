import { useEffect, useId, type InputHTMLAttributes } from 'react'
import { useForm, type UseFormRegisterReturn } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { ModalPadrao } from '@/components/ui/modal-padrao'

/*
 * Mesmos campos e regras do formulário real (useProdutorForm.ts); o que muda são as
 * mensagens, que dizem como corrigir em vez de só apontar o erro.
 */
const schema = z
  .object({
    nome: z.string().trim().min(2, 'Digite o nome completo do produtor ou da empresa.'),
    documento: z.string().trim(),
    whatsapp: z.string().trim(),
    email: z
      .string()
      .trim()
      .min(1, 'Digite o e-mail do produtor.')
      .pipe(
        z.email('Confira o e-mail: precisa ter @ e o domínio, como nome@fazenda.com.br.'),
      ),
  })
  .superRefine(({ documento }, ctx) => {
    const n = documento.replaceAll(/\D/g, '').length
    if (n === 11 || n === 14) return
    ctx.addIssue({
      code: 'custom',
      path: ['documento'],
      message:
        n === 0
          ? 'Digite o CPF (11 números) ou o CNPJ (14 números).'
          : `Você digitou ${n} números. O CPF tem 11 e o CNPJ tem 14.`,
    })
  })

type Dados = z.infer<typeof schema>

function Campo({
  rotulo,
  dica,
  erro,
  registro,
  ...props
}: {
  readonly rotulo: string
  readonly dica?: string
  readonly erro?: string
  readonly registro: UseFormRegisterReturn
} & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  const descricao = [dica && `${id}-dica`, erro && `${id}-erro`].filter(Boolean).join(' ')
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-corpo block font-medium">
        {rotulo}
      </label>
      {dica && (
        <p id={`${id}-dica`} className="text-meta text-muted-foreground">
          {dica}
        </p>
      )}
      <input
        id={id}
        aria-invalid={!!erro}
        aria-describedby={descricao || undefined}
        className={cn(
          'text-corpo bg-card rounded-controle focus-visible:ring-ring h-12 w-full border px-3 focus-visible:ring-2 focus-visible:outline-none',
          erro ? 'border-destructive border-2' : 'border-input',
        )}
        {...registro}
        {...props}
      />
      {erro && (
        <p id={`${id}-erro`} className="text-meta text-destructive-strong font-medium">
          {erro}
        </p>
      )}
    </div>
  )
}

export function CadastroProdutor({
  aberto,
  aoMudarAberto,
}: {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
}) {
  const form = useForm<Dados>({
    resolver: zodResolver(schema),
    defaultValues: { nome: '', documento: '', whatsapp: '', email: '' },
  })
  const { errors, isDirty } = form.formState

  useEffect(() => {
    if (aberto) form.reset()
  }, [aberto, form])

  const salvar = form.handleSubmit((dados) => {
    aoMudarAberto(false)
    toast.success('Produtor salvo', { description: dados.nome })
  })

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo="Cadastrar produtor"
      descricao="Depois do produtor vêm as fazendas e os talhões dele."
      rotuloPrincipal="Salvar produtor"
      aoEnviar={salvar}
      alterado={isDirty}
      oQueSePerde="o cadastro"
    >
      <Campo
        rotulo="Nome do produtor ou da empresa"
        autoComplete="name"
        erro={errors.nome?.message}
        registro={form.register('nome')}
      />
      <Campo
        rotulo="CPF ou CNPJ"
        dica="Só os números ou com pontos, tanto faz."
        inputMode="numeric"
        erro={errors.documento?.message}
        registro={form.register('documento')}
      />
      <Campo
        rotulo="WhatsApp (opcional)"
        dica="Com DDD, como (62) 98765-4321."
        inputMode="tel"
        autoComplete="tel"
        registro={form.register('whatsapp')}
      />
      <Campo
        rotulo="E-mail"
        type="email"
        autoComplete="email"
        erro={errors.email?.message}
        registro={form.register('email')}
      />
    </ModalPadrao>
  )
}
