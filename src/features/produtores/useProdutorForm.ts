import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { criarProdutor, atualizarProdutor, type ProdutorPayload } from '@/api/recursos'
import type { Produtor } from '@/api/tipos'
import { formatarDocumento } from '@/lib/formatadores'

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Digite o nome completo do produtor ou da empresa.')
    .max(100, 'Use no máximo 100 caracteres: abrevie o nome da empresa, se precisar.'),
  email: z
    .string()
    .trim()
    .min(1, 'Digite o e-mail do produtor.')
    .pipe(
      z.email('Confira o e-mail: precisa ter @ e o domínio, como nome@fazenda.com.br.'),
    ),
  whatsapp: z.string().trim(),
  /*
   * Vazio é válido aqui porque na EDIÇÃO o campo nem existe: o documento é
   * guardado como hash irreversível (HMAC com pepper, por LGPD) e não há como
   * exibi-lo para o usuário conferir e reenviar. Na criação a obrigatoriedade
   * volta, via `superRefine` abaixo, que sabe em qual modo o formulário está.
   */
  documento: z.string().trim(),
})

type FormData = z.infer<typeof schema>

/**
 * Na criação o documento é obrigatório; na edição ele não é sequer pedido.
 *
 * Duas validações em vez de um campo opcional solto: assim criar sem CPF
 * continua sendo barrado na hora, e editar não cobra um dado que a tela não
 * tem como mostrar.
 */
function schemaPorModo(ehEdicao: boolean) {
  if (ehEdicao) return schema
  return schema.superRefine((valores, ctx) => {
    const digitos = valores.documento.replaceAll(/\D/g, '')
    if (digitos.length !== 11 && digitos.length !== 14) {
      ctx.addIssue({
        code: 'custom',
        path: ['documento'],
        message:
          digitos.length === 0
            ? 'Digite o CPF (11 números) ou o CNPJ (14 números).'
            : `Você digitou ${digitos.length} números. O CPF tem 11 e o CNPJ tem 14.`,
      })
    }
  })
}

/** O backend separa CPF de CNPJ (DocumentUtils); a tela tem um campo só e decide pelos dígitos. */
function documentoPorTipo(digitos: string, documento: string) {
  if (digitos.length === 11) return { cpf: documento }
  if (digitos.length === 14) return { cnpj: documento }
  return {}
}

/**
 * Cria ou edita produtor — mesmo hook para os dois modos (`produtor` presente
 * = edição), igual à decisão do modal único do legado.
 *
 * Documento é um campo só na tela (como no legado): a separação em CPF XOR
 * CNPJ que o backend exige (ver DocumentUtils) acontece no submit, pela
 * contagem de dígitos.
 */
export function useProdutorForm(
  produtor: Produtor | null,
  aberto: boolean,
  aoSucesso: (p: Produtor) => void,
) {
  const queryClient = useQueryClient()
  const [erroApi, setErroApi] = useState<string | null>(null)

  const form = useForm<FormData>({
    resolver: zodResolver(schemaPorModo(produtor != null)),
    defaultValues: {
      name: produtor?.name ?? '',
      email: produtor?.email ?? '',
      whatsapp: produtor?.whatsapp ?? '',
      // Nunca o documento do produtor: o que vem da API é a máscara
      // ("***.***.***-**"), que não é valor — preenchê-la fazia a validação
      // recusar qualquer edição, porque a máscara tem zero dígitos.
      documento: '',
    },
  })

  // Reabrir o modal para outro produtor (ou para "novo") precisa repovoar o
  // form. Depende de `aberto` também: o diálogo nunca desmonta (só o conteúdo
  // do Radix), então reabrir em "criar" manda `produtor=null` de novo — mesma
  // referência, o efeito não dispararia — e sobraria o texto de uma tentativa
  // anterior cancelada.
  useEffect(() => {
    form.reset({
      name: produtor?.name ?? '',
      email: produtor?.email ?? '',
      whatsapp: produtor?.whatsapp ?? '',
      documento: '',
    })
    setErroApi(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [produtor, aberto])

  const onSubmit = form.handleSubmit(async (valores) => {
    setErroApi(null)
    const digitos = valores.documento.replaceAll(/\D/g, '')
    const documento = formatarDocumento(valores.documento)

    /*
     * Sem documento, nenhum dos dois campos vai no corpo — o backend lê a
     * ausência como "manter o que já está gravado". Mandar string vazia faria
     * ele gerar o hash de vazio por cima do documento real.
     */
    const payload: ProdutorPayload = {
      name: valores.name,
      email: valores.email,
      whatsapp: valores.whatsapp || undefined,
      ...documentoPorTipo(digitos, documento),
    }

    try {
      const resultado = produtor
        ? await atualizarProdutor(produtor.id, payload)
        : await criarProdutor(payload)
      await queryClient.invalidateQueries({ queryKey: ['produtores'] })
      aoSucesso(resultado)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível salvar o produtor.',
      )
    }
  })

  return {
    register: form.register,
    control: form.control,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    alterado: form.formState.isDirty,
    onSubmit,
    erroApi,
  }
}
