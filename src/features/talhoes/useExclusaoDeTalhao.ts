import { useState } from 'react'
import { ApiError } from '@/data/erro-da-api'
import {
  useAtualizarTalhoes,
  useExcluirTalhao,
  useRestaurarTalhao,
  type Talhao,
} from '@/features/talhoes/data/lista'
import { avisarExclusaoComDesfazer, DESCRICAO_TALHAO_RESTAURADO } from '@/lib/desfazerExclusao'

/**
 * O fluxo de excluir um talhão da lista: exclui, fecha a confirmação, avisa com "Desfazer" (que restaura
 * e atualiza a lista) e guarda o erro do servidor para a confirmação mostrar.
 */
export function useExclusaoDeTalhao(talhao: Talhao | null, aoConcluir: () => void) {
  const excluir = useExcluirTalhao()
  const restaurar = useRestaurarTalhao()
  const atualizarTalhoes = useAtualizarTalhoes()
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!talhao) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluir.mutateAsync(talhao.id)
      aoConcluir()
      const { id, name } = talhao
      avisarExclusaoComDesfazer({
        titulo: 'Talhão excluído',
        descricao: name,
        restaurar: () => restaurar.mutateAsync(id),
        aoRestaurar: atualizarTalhoes,
        tituloRestaurado: 'Talhão restaurado',
        descricaoRestaurado: DESCRICAO_TALHAO_RESTAURADO,
      })
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError ? error.message : 'Não foi possível excluir o talhão.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  return { excluindo, erroExclusao, confirmarExclusao }
}
