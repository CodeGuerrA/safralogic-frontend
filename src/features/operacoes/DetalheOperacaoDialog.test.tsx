import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { DetalheOperacaoDialog } from './DetalheOperacaoDialog'
import type { Fazenda, Operacao, Produtor, Talhao } from '@/api/tipos'

const operacao: Operacao = {
  id: 500,
  fieldId: 100,
  cycleId: '900',
  type: 'SPRAYING',
  status: 'PENDING',
  date: '2026-08-20',
  hora: '06:30',
  produto: 'Herbicida X',
  dosagem: '2 L/ha',
  area: 50,
  equipamento: 'Uniport 3030',
  operador: 'João Silva',
  variedadeCultura: null,
  estimativaProdutividade: null,
  umidadeGraos: null,
  destino: null,
  completionNotes: null,
}

const talhao: Talhao = {
  id: 100,
  farmId: 10,
  name: 'Talhão Norte',
  area: 50,
  crop: 'Soja',
  soilType: 'Argiloso',
}

const fazenda: Fazenda = {
  id: 10,
  producerId: 1,
  name: 'Fazenda Boa Vista',
  city: 'Rio Verde',
  state: 'GO',
  fieldCount: 1,
  latitude: null,
  longitude: null,
}

const produtor: Produtor = {
  id: 1,
  name: 'João Batista Moreira',
  email: 'joao@fazenda.com.br',
  whatsapp: '',
  document: '',
}

function renderizar(props: Partial<Parameters<typeof DetalheOperacaoDialog>[0]> = {}) {
  return renderComProviders(
    <DetalheOperacaoDialog
      operacao={operacao}
      talhao={talhao}
      fazenda={fazenda}
      produtor={produtor}
      aoFechar={vi.fn()}
      aoEditar={vi.fn()}
      aoReabrir={vi.fn()}
      aoFinalizar={vi.fn()}
      aoExcluir={vi.fn()}
      {...props}
    />,
  )
}

describe('DetalheOperacaoDialog', () => {
  it('mostra a cadeia produtor / fazenda / talhao', () => {
    // O calendário é de todos os talhões: sem essa cadeia o usuário vê uma
    // operação e não sabe de quem nem de onde ela é.
    renderizar()

    expect(screen.getByText('João Batista Moreira')).toBeInTheDocument()
    expect(screen.getByText('Fazenda Boa Vista')).toBeInTheDocument()
    expect(screen.getByText('Talhão Norte')).toBeInTheDocument()
  })

  it('mostra data e hora em formato brasileiro', () => {
    renderizar()

    expect(screen.getByText(/20\/08\/2026/)).toBeInTheDocument()
    expect(screen.getByText(/06:30/)).toBeInTheDocument()
  })

  it('em pulverizacao, mostra produto e dosagem e nao os campos de colheita', () => {
    renderizar()

    expect(screen.getByText('Herbicida X')).toBeInTheDocument()
    expect(screen.getByText('2 L/ha')).toBeInTheDocument()
    expect(screen.queryByText(/umidade/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/destino/i)).not.toBeInTheDocument()
  })

  it('em colheita, mostra estimativa, umidade e destino', () => {
    renderizar({
      operacao: {
        ...operacao,
        type: 'HARVESTING',
        produto: null,
        dosagem: null,
        variedadeCultura: 'BRS 7280',
        estimativaProdutividade: 62,
        umidadeGraos: 13.5,
        destino: 'Armazém Central',
      },
    })

    expect(screen.getByText('Armazém Central')).toBeInTheDocument()
    expect(screen.getByText(/13[.,]5/)).toBeInTheDocument()
    expect(screen.getByText(/62/)).toBeInTheDocument()
  })

  it('omite os campos vazios em vez de mostrar linha em branco', () => {
    renderizar({
      operacao: { ...operacao, equipamento: null, operador: null, dosagem: null },
    })

    expect(screen.queryByText('Equipamento')).not.toBeInTheDocument()
    expect(screen.queryByText('Operador')).not.toBeInTheDocument()
    expect(screen.queryByText('Dosagem')).not.toBeInTheDocument()
  })

  it('marca visualmente a operacao ja concluida', () => {
    renderizar({ operacao: { ...operacao, status: 'COMPLETED' } })

    expect(screen.getByText(/conclu/i)).toBeInTheDocument()
  })

  it('editar e excluir avisam quem chamou', async () => {
    const aoEditar = vi.fn()
    const aoExcluir = vi.fn()
    const usuario = userEvent.setup()
    renderizar({ aoEditar, aoExcluir })

    await usuario.click(screen.getByRole('button', { name: /editar/i }))
    expect(aoEditar).toHaveBeenCalledOnce()

    await usuario.click(screen.getByRole('button', { name: /excluir/i }))
    expect(aoExcluir).toHaveBeenCalledOnce()
  })

  it('finalizada oferece reabrir no lugar de editar', async () => {
    const aoReabrir = vi.fn()
    renderizar({ operacao: { ...operacao, status: 'COMPLETED' }, aoReabrir })

    expect(screen.queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Reabrir operação/ }))
    expect(aoReabrir).toHaveBeenCalledOnce()
  })

  it('sem operacao selecionada, nao renderiza nada', () => {
    renderizar({ operacao: null })

    expect(screen.queryByText('Talhão Norte')).not.toBeInTheDocument()
  })

  it('pendente oferece Finalizar, que avisa quem chamou', async () => {
    const aoFinalizar = vi.fn()
    const usuario = userEvent.setup()
    renderizar({ aoFinalizar })

    await usuario.click(screen.getByRole('button', { name: 'Finalizar' }))

    expect(aoFinalizar).toHaveBeenCalledOnce()
  })

  it('finalizada mostra "O que foi feito" como rótulo e valor, sem Finalizar', () => {
    renderizar({
      operacao: {
        ...operacao,
        status: 'COMPLETED',
        completionNotes: 'Aplicado 2 L/ha em todo o talhão.',
      },
    })

    expect(screen.getByText('O que foi feito')).toBeInTheDocument()
    expect(screen.getByText('Aplicado 2 L/ha em todo o talhão.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Finalizar' })).not.toBeInTheDocument()
  })

  it('pendente reaberta não mostra o relato antigo', () => {
    renderizar({ operacao: { ...operacao, completionNotes: 'Relato antigo' } })

    expect(screen.queryByText('O que foi feito')).not.toBeInTheDocument()
  })
})
