import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Visita } from '@/api/tipos'
import { VisitaFormDialog } from './VisitaFormDialog'

const visitaFinalizada: Visita = {
  id: 801,
  fieldId: 100,
  cycleId: 900,
  title: 'Monitoramento de pragas',
  date: '2026-08-17',
  horaInicio: '06:50:00',
  dataFim: '2026-08-17',
  horaFim: '08:00:00',
  diagnostico: '',
  atividades: 'Inspeção geral.',
  proximasEtapas: '',
  fotos: [],
  status: 'FINALIZED',
  diagnosticItems: [],
  createdAt: '2026-08-17T06:50:00',
  updatedAt: '2026-08-17T08:00:00',
}

describe('VisitaFormDialog (UI-03)', () => {
  it('título diz a ação e Esc com algo digitado pergunta antes de descartar', async () => {
    const aoMudarAberto = vi.fn()
    const usuario = userEvent.setup()
    renderComProviders(
      <VisitaFormDialog
        aberto
        aoMudarAberto={aoMudarAberto}
        fieldId={100}
        aoSalvar={vi.fn()}
      />,
    )
    expect(screen.getByRole('dialog', { name: 'Registrar visita' })).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Título'), 'Vistoria')
    await usuario.keyboard('{Escape}')

    expect(
      await screen.findByRole('alertdialog', { name: 'Descartar a visita?' }),
    ).toBeInTheDocument()
    expect(aoMudarAberto).not.toHaveBeenCalled()
  })

  it('visita finalizada é só leitura: sem "Salvar visita" e fecha sem perguntar', async () => {
    const aoMudarAberto = vi.fn()
    const usuario = userEvent.setup()
    renderComProviders(
      <VisitaFormDialog
        aberto
        aoMudarAberto={aoMudarAberto}
        visita={visitaFinalizada}
        fieldId={100}
        aoSalvar={vi.fn()}
      />,
    )

    expect(
      screen.queryByRole('button', { name: 'Salvar visita' }),
    ).not.toBeInTheDocument()
    await usuario.keyboard('{Escape}')

    expect(aoMudarAberto).toHaveBeenCalledWith(false)
  })
})
