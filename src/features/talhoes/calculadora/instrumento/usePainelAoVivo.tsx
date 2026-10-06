import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/client'
import type { LeituraMetodo } from './Instrumento'
import type { LeituraResultado } from './leituras'
import {
  ROTULO_CAMPO,
  ROTULO_PENDENCIA,
  type CampoNumerico,
  type Montagem,
} from './entradas'
import { SalvarNoHistorico } from './SalvarNoHistorico'
import { useCalculoAoVivo } from './useCalculoAoVivo'

interface UsePainelAoVivoParams<TEntrada, TResultado> {
  readonly chave: string
  readonly talhaoId: number
  /** Camada do laudo de onde vieram os teores; vai junto ao salvar (CALC-11). */
  readonly camadaLaudoId?: number | null
  readonly montagem: Montagem<TEntrada>
  readonly calcular: (entrada: TEntrada) => Promise<TResultado>
  readonly salvar: (
    talhaoId: number,
    entrada: TEntrada,
    camadaLaudoId?: number | null,
  ) => Promise<unknown>
  readonly ler: (resultado: TResultado) => LeituraResultado
  readonly aoLer: (leitura: LeituraMetodo) => void
}

/** Só o erro da API tem mensagem pensada para o usuário; o resto ganha a genérica. */
function mensagemDaGravacao(erro: unknown) {
  return erro instanceof ApiError
    ? erro.message
    : 'Não foi possível salvar o cálculo no histórico.'
}

/**
 * O ciclo de cada painel do instrumento: montar a entrada, calcular ao vivo,
 * salvar no histórico e entregar a leitura ao visor e à fita. Cada método só
 * diz como montar, como calcular e como ler — o resto é igual para todos.
 */
export function usePainelAoVivo<TEntrada, TResultado>({
  chave,
  talhaoId,
  camadaLaudoId = null,
  montagem,
  calcular,
  salvar,
  ler,
  aoLer,
}: UsePainelAoVivoParams<TEntrada, TResultado>) {
  const queryClient = useQueryClient()
  const { resultado, desatualizado, erro } = useCalculoAoVivo({
    chave,
    entrada: montagem.entrada,
    calcular,
  })

  // O cenário salvo é identificado pela entrada: mudar qualquer valor reabilita o botão.
  const cenario = montagem.entrada === null ? null : JSON.stringify(montagem.entrada)
  const [cenarioSalvo, setCenarioSalvo] = useState<string | null>(null)
  const gravacao = useMutation({
    mutationFn: (entrada: TEntrada) => salvar(talhaoId, entrada, camadaLaudoId),
    onSuccess: (_, entrada) => {
      setCenarioSalvo(JSON.stringify(entrada))
      void queryClient.invalidateQueries({ queryKey: ['calculos-agronomicos', talhaoId] })
    },
  })
  const { reset } = gravacao
  useEffect(() => reset(), [cenario, reset])

  const salvo = cenario !== null && cenario === cenarioSalvo
  // Só com o número atualizado na tela: o que se grava é o que se leu.
  const pronto = resultado !== null && !desatualizado && erro === null
  const erroGravacao = gravacao.error ? mensagemDaGravacao(gravacao.error) : null
  const { mutate, isPending } = gravacao

  const leitura = useMemo<LeituraMetodo>(() => {
    const lido = resultado === null ? null : ler(resultado)
    return {
      principal: lido?.principal ?? null,
      secundarias: lido?.secundarias ?? [],
      avisos: lido?.avisos ?? [],
      passos: lido?.passos ?? [],
      metodo: lido?.metodo ?? null,
      pendencias: montagem.pendencias.map((campo) => ROTULO_PENDENCIA[campo]),
      corrigir: (Object.keys(montagem.erros) as CampoNumerico[]).map(
        (campo) => ROTULO_CAMPO[campo],
      ),
      desatualizado,
      erro,
      acao: (
        <SalvarNoHistorico
          podeSalvar={pronto && !salvo && !isPending}
          salvando={isPending}
          salvo={salvo}
          erro={erroGravacao}
          aoSalvar={() => {
            if (montagem.entrada !== null) mutate(montagem.entrada)
          }}
          linkHistorico={`/talhoes/${talhaoId}/calculadora/historico`}
        />
      ),
    }
  }, [
    resultado,
    ler,
    montagem,
    desatualizado,
    erro,
    pronto,
    salvo,
    isPending,
    erroGravacao,
    mutate,
    talhaoId,
  ])

  useEffect(() => aoLer(leitura), [leitura, aoLer])
}
