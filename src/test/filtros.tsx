/* eslint-disable react/only-export-components -- helper de teste, Fast Refresh não se aplica */
import { act, screen, within } from '@testing-library/react'
import type userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router-dom'

/** Escolhe uma opção num seletor da barra de filtros (o do celular fica na gaveta fechada). */
export async function escolher(
  usuario: ReturnType<typeof userEvent.setup>,
  seletor: RegExp,
  opcao: RegExp,
  posicao = 0,
) {
  await usuario.click(screen.getAllByRole('combobox', { name: seletor })[posicao]!)
  await usuario.click(await screen.findByRole('option', { name: opcao }))
}

/** Nomes das opções de um seletor, para conferir o que aparece e o que não aparece. */
export async function opcoesDe(
  usuario: ReturnType<typeof userEvent.setup>,
  seletor: RegExp,
) {
  await usuario.click(screen.getAllByRole('combobox', { name: seletor })[0]!)
  const nomes = (await screen.findAllByRole('option')).map((o) => o.textContent ?? '')
  await usuario.keyboard('{Escape}')
  return nomes
}

/** Texto da 1ª coluna de cada linha de dados da tabela (a `indice`-ésima da página). */
export function primeiraColuna(indice = 0) {
  const tabela = screen.getAllByRole('table')[indice]!
  return within(tabela)
    .getAllByRole('row')
    .slice(1)
    .map((l) => within(l).getAllByRole('cell')[0]!.textContent ?? '')
}

export function UrlAtual() {
  return <p data-testid="url">{useLocation().search}</p>
}

/** A busca só filtra 300 ms depois da última tecla: o teste espera um pouco mais que isso. */
export async function esperarBusca() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 350))
  })
}

/** Tira todos os filtros: o botão "Limpar filtros" (2 ou mais ativos) ou a ficha do único filtro. */
export async function limparFiltros(usuario: ReturnType<typeof userEvent.setup>) {
  const botao = screen.queryAllByRole('button', { name: /^limpar filtros$/i })[0]
  if (botao) return usuario.click(botao)
  for (const ficha of screen.getAllByRole('button', { name: /^remover filtro/i })) {
    await usuario.click(ficha)
  }
}
