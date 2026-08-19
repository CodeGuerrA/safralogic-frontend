import { useState } from 'react'

/**
 * Estado dos modais de criar/editar + confirmar exclusão de um recurso.
 *
 * O mesmo par de modais se repete em toda tela de recurso (produtor, fazenda,
 * e depois talhão) — só o conteúdo do form muda. Extraído para não reescrever
 * "abrir pra criar / abrir pra editar / abrir a confirmação" a cada tela.
 */
export function useCrudDialogs<T>() {
  const [formAberto, setFormAberto] = useState(false)
  const [itemForm, setItemForm] = useState<T | null>(null)
  const [itemExclusao, setItemExclusao] = useState<T | null>(null)

  return {
    formAberto,
    itemForm,
    aoMudarFormAberto: setFormAberto,
    abrirCriar: () => {
      setItemForm(null)
      setFormAberto(true)
    },
    abrirEditar: (item: T) => {
      setItemForm(item)
      setFormAberto(true)
    },
    itemExclusao,
    abrirExclusao: (item: T) => setItemExclusao(item),
    aoMudarExclusaoAberta: (aberto: boolean) => {
      if (!aberto) setItemExclusao(null)
    },
  }
}
