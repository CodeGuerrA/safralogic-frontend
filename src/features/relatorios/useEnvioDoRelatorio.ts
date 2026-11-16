import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  buscarPreviaEmailRelatorio,
  buscarRascunhoEmailRelatorio,
  enviarEmailRelatorio,
} from '@/api/recursos'
import type { Relatorio } from '@/api/tipos'
import { novaChaveDeEnvio } from './chaveDeEnvio'
import { faltaEmailDoProdutor, mensagemDeErroDoEnvio } from './mensagemDeErroDoEnvio'
import { assuntoInicial, modeloPadrao, textoDoModelo, type IdModelo } from './modelosDeMensagem'

/** O corpo que vai ao servidor: assunto e mensagem sem espaços nas pontas. */
export function corpoDoEnvio(assunto: string, mensagem: string) {
  return { subject: assunto.trim(), message: mensagem.trim() }
}

interface UseEnvioDoRelatorioParams {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly relatorio: Relatorio | null
  readonly nomeTalhao: string
}

/**
 * O estado e as regras do envio do relatório por e-mail: etapa, modelo, texto, as duas consultas
 * (destinatário e prévia), o envio e a chave de idempotência. O modal só desenha as etapas.
 *
 * A chave vale para um texto: toda tentativa do mesmo texto a reusa, e o servidor não manda o e-mail duas
 * vezes; quando a pessoa edita o texto (inclusive trocando o modelo), a chave é nova, porque o servidor
 * recusa a mesma chave com outro texto (422).
 */
export function useEnvioDoRelatorio({ aberto, aoMudarAberto, relatorio, nomeTalhao }: UseEnvioDoRelatorioParams) {
  const [etapa, setEtapa] = useState(1)
  const [modelo, setModelo] = useState<IdModelo>('visita')
  const [assunto, setAssunto] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [chaveDoEnvio, setChaveDoEnvio] = useState(novaChaveDeEnvio)

  /*
   * Começa do zero a cada abertura, durante a renderização e não num efeito: é o padrão do React para
   * estado que acompanha uma prop (react.dev, "You Might Not Need an Effect").
   */
  const [abertoAntes, setAbertoAntes] = useState(false)
  if (aberto !== abertoAntes) {
    setAbertoAntes(aberto)
    if (aberto && relatorio) {
      const inicial = modeloPadrao(relatorio.type)
      setEtapa(1)
      setChaveDoEnvio(novaChaveDeEnvio())
      setModelo(inicial)
      setAssunto(assuntoInicial(relatorio.type, nomeTalhao))
      setMensagem(textoDoModelo(inicial, nomeTalhao))
    }
  }

  const idRelatorio = relatorio?.id
  const rascunho = useQuery({
    queryKey: ['relatorio-email-rascunho', idRelatorio],
    queryFn: () => buscarRascunhoEmailRelatorio(idRelatorio!),
    enabled: aberto && idRelatorio !== undefined,
    retry: false,
    gcTime: 0,
  })

  const corpo = corpoDoEnvio(assunto, mensagem)
  const previa = useQuery({
    queryKey: ['relatorio-email-previa', idRelatorio, corpo.subject, corpo.message],
    queryFn: () => buscarPreviaEmailRelatorio(idRelatorio!, corpo),
    enabled: aberto && etapa === 3 && idRelatorio !== undefined,
    retry: false,
    gcTime: 0,
  })

  const envio = useMutation({
    mutationFn: () => enviarEmailRelatorio(idRelatorio!, corpo, chaveDoEnvio),
    onSuccess: (enviado) => {
      toast.success(`E-mail enviado para ${enviado.recipientName}`, {
        description: enviado.recipientEmail,
      })
      aoMudarAberto(false)
    },
  })

  const faltam = etapa === 2 ? Number(!corpo.subject) + Number(!corpo.message) : 0
  const desabilitado =
    (etapa === 1 && !rascunho.data) ||
    (etapa === 2 && faltam > 0) ||
    (etapa === 3 && (!previa.data || previa.isFetching))
  const alterado =
    !!relatorio &&
    (etapa > 1 ||
      assunto !== assuntoInicial(relatorio.type, nomeTalhao) ||
      mensagem !== textoDoModelo(modeloPadrao(relatorio.type), nomeTalhao))

  function editarAssunto(valor: string) {
    setAssunto(valor)
    setChaveDoEnvio(novaChaveDeEnvio())
  }

  function editarMensagem(valor: string) {
    setMensagem(valor)
    setChaveDoEnvio(novaChaveDeEnvio())
  }

  function escolherModelo(id: IdModelo) {
    setModelo(id)
    editarMensagem(textoDoModelo(id, nomeTalhao))
  }

  function avancarOuEnviar() {
    if (etapa < 3) {
      setEtapa(etapa + 1)
      return
    }
    envio.mutate()
  }

  return {
    etapa,
    voltar: () => setEtapa(etapa - 1),
    modelo,
    assunto,
    mensagem,
    corpo,
    rascunho,
    previa,
    envio,
    erroDoEnvio: envio.isError ? mensagemDeErroDoEnvio(envio.error) : null,
    semEmail: faltaEmailDoProdutor(rascunho.error),
    faltam,
    desabilitado,
    alterado,
    editarAssunto,
    editarMensagem,
    escolherModelo,
    avancarOuEnviar,
  }
}
