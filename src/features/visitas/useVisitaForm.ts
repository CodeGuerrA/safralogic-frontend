import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { Visita } from '@/api/tipos'
import { hojeIso } from '@/lib/datas'

const schema = z.object({
  title: z.string().trim().min(1, 'Dê um título à visita, como "Vistoria de pragas".'),
  date: z.string().min(1, 'Escolha a data da visita.'),
  diagnostico: z.string().trim(),
  atividades: z.string().trim(),
  proximasEtapas: z.string().trim(),
})

export type VisitaFormData = z.infer<typeof schema>

/**
 * Só os campos de texto — diagnósticos e fotos são estado à parte no diálogo
 * (arrays mutáveis, não cabem bem em RHF).
 *
 * Reseta em `[visita, aberto]`, não só `[visita]`: como o diálogo nunca
 * desmonta (só o conteúdo do Radix), reabrir para "criar" de novo manda
 * `visita=null` de novo — mesma referência, o efeito não dispararia — e
 * sobraria texto digitado de uma tentativa anterior cancelada. Achado na
 * verificação manual: abrir "Registrar visita", digitar, fechar sem salvar,
 * abrir de novo — o título antigo aparecia colado no novo.
 */
export function useVisitaForm(visita: Visita | null, aberto: boolean) {
  const valoresIniciais: VisitaFormData = {
    title: visita?.title ?? '',
    date: visita?.date ?? hojeIso(),
    diagnostico: visita?.diagnostico ?? '',
    atividades: visita?.atividades ?? '',
    proximasEtapas: visita?.proximasEtapas ?? '',
  }

  const form = useForm<VisitaFormData>({
    resolver: zodResolver(schema),
    defaultValues: valoresIniciais,
  })

  useEffect(() => {
    form.reset(valoresIniciais)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visita, aberto])

  return form
}
