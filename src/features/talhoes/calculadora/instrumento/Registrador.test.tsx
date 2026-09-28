import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Registrador, type RegistradorProps } from './Registrador'

function Controlado(
  props: Omit<RegistradorProps, 'valor' | 'aoMudar'> & { inicial?: string },
) {
  const [valor, setValor] = useState(props.inicial ?? '')
  return <Registrador {...props} valor={valor} aoMudar={setValor} />
}

describe('Registrador', () => {
  /* Campo de texto com teclado decimal: o type="number" recusa a vírgula conforme o navegador. */
  it('aceita a vírgula do laudo e diz a unidade no nome do campo', async () => {
    render(<Controlado id="ca" rotulo="Cálcio (Ca²⁺)" unidade="cmolc/dm³" />)

    const campo = screen.getByRole('textbox', { name: 'Cálcio (Ca²⁺) em cmolc/dm³' })
    expect(campo).toHaveAttribute('inputmode', 'decimal')
    await userEvent.type(campo, '2,5')
    expect(campo).toHaveValue('2,5')
  })

  it('mostra a faixa ao lado do rótulo e a liga ao campo', () => {
    render(<Controlado id="ca" rotulo="Cálcio" faixa="plausível até 40" />)

    expect(screen.getByRole('textbox', { name: 'Cálcio' })).toHaveAccessibleDescription(
      /plausível até 40/,
    )
  })

  /* Erro só depois de sair do campo: "2," no meio da digitação não é erro ainda. */
  it('erro aparece ao sair do campo, não durante a digitação', async () => {
    render(
      <Controlado
        id="prnt"
        rotulo="PRNT"
        erro="O PRNT deve ser maior que zero"
        inicial="0"
      />,
    )

    expect(screen.queryByText('O PRNT deve ser maior que zero')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('textbox', { name: 'PRNT' }))
    await userEvent.tab()

    const campo = screen.getByRole('textbox', { name: 'PRNT' })
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(campo).toHaveAccessibleDescription(/O PRNT deve ser maior que zero/)
  })

  /* Fora do plausível é aviso, não erro: o cálculo segue e quem decide é o agrônomo. */
  it('valor atípico mostra o aviso sem marcar o campo como inválido', () => {
    render(
      <Controlado
        id="k"
        rotulo="Potássio"
        inicial="117"
        atipico="Acima do plausível para solos (até 3). Confira o valor e a unidade do laudo."
      />,
    )

    const campo = screen.getByRole('textbox', { name: 'Potássio' })
    expect(campo).not.toHaveAttribute('aria-invalid')
    expect(campo).toHaveAccessibleDescription(/Acima do plausível para solos/)
  })
})
