import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { relatoriosOptions, type Relatorio } from '@/features/relatorios/data/relatorios'
import { useBuscaDosRelatorios } from '@/features/relatorios/useBuscaDosRelatorios'
import { useReferenciasDosRelatorios } from '@/features/relatorios/useReferenciasDosRelatorios'

/** Enquanto houver relatório em geração, a lista se atualiza nesse ritmo; parada quando não há. */
const INTERVALO_ACOMPANHAMENTO_MS = 2000

function temRelatorioEmGeracao(relatorios: Relatorio[] | undefined) {
  return relatorios?.some((r) => r.status === 'GENERATING') ?? false
}

/** `?pagina=` conta de 1 (como a pessoa lê); qualquer coisa que não seja um inteiro positivo vira a primeira. */
function paginaDaUrl(valor: string | null): number {
  const numero = Number(valor)
  return Number.isInteger(numero) && numero >= 1 ? numero - 1 : 0
}

/**
 * O histórico de relatórios inteiro: a busca e a página (as duas na URL, para sobreviver a recarregar e
 * voltar), a consulta ao servidor e as linhas com os nomes cruzados. `pagina` conta de 0, como o servidor.
 */
export function useHistoricoDosRelatorios() {
  const busca = useBuscaDosRelatorios()
  const [params, setParams] = useSearchParams()
  const pagina = paginaDaUrl(params.get('pagina'))

  const relatorios = useQuery({
    ...relatoriosOptions(busca.q, pagina),
    // O PDF é montado no servidor depois do 202: a lista acompanha até não sobrar nenhum em geração.
    refetchInterval: (query) =>
      temRelatorioEmGeracao(query.state.data?.itens)
        ? INTERVALO_ACOMPANHAMENTO_MS
        : false,
  })
  const referencias = useReferenciasDosRelatorios(relatorios.data?.itens)

  function irParaPagina(destino: number) {
    setParams((anterior) => {
      const proximo = new URLSearchParams(anterior)
      if (destino > 0) proximo.set('pagina', String(destino + 1))
      else proximo.delete('pagina')
      return proximo
    })
  }

  return {
    ...busca,
    pagina,
    irParaPagina,
    relatorios,
    ...referencias,
  }
}
