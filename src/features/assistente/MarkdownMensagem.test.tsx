import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MarkdownMensagem } from './MarkdownMensagem'

const TABELA = `| Cultura | Área | Produtividade | Safra |
|---|---|---|---|
| Soja | 1.234,5 ha | 62 sc/ha | 2025/26 |
| Milho | 120 ha | 2,5 t/ha | 2025/26 |`

describe('MarkdownMensagem', () => {
  afterEach(() => vi.useRealTimers())

  describe('escrita em andamento', () => {
    it('não mostra o negrito pela metade cru', () => {
      const { container } = render(<MarkdownMensagem texto="Resultado: **negri" emEscrita />)
      expect(container.querySelector('strong')).toHaveTextContent('negri')
      expect(container).not.toHaveTextContent('**')
    })

    it('mostra só o texto do link que ainda não fechou', () => {
      render(<MarkdownMensagem texto="Veja a [Embrapa](https://www.emb" emEscrita />)
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
      expect(screen.getByText(/Veja a Embrapa/)).toBeInTheDocument()
    })

    it('só o último bloco é fechado: o anterior continua como veio', () => {
      const { container } = render(<MarkdownMensagem texto={'Cálculo 3 * 4 * 5\n\nFim **abe'} emEscrita />)
      expect(container.querySelectorAll('strong')).toHaveLength(1)
    })

    it('com a resposta pronta, o texto não é alterado', () => {
      const { container } = render(<MarkdownMensagem texto="Sobrou **negri" />)
      expect(container.querySelector('strong')).toBeNull()
      expect(container).toHaveTextContent('**negri')
    })
  })

  describe('tabela', () => {
    it('alinha à direita só a coluna em que toda célula é número, cabeçalho junto', () => {
      render(<MarkdownMensagem texto={TABELA} />)
      expect(screen.getByRole('columnheader', { name: 'Área' })).toHaveStyle({ textAlign: 'right' })
      expect(screen.getByRole('cell', { name: '1.234,5 ha' })).toHaveStyle({ textAlign: 'right' })
      expect(screen.getByRole('cell', { name: '2,5 t/ha' })).toHaveStyle({ textAlign: 'right' })
      expect(screen.getByRole('columnheader', { name: 'Cultura' })).toHaveStyle({ textAlign: 'left' })
      expect(screen.getAllByRole('cell', { name: '2025/26' })[0]).toHaveStyle({ textAlign: 'left' })
      expect(screen.getByRole('cell', { name: 'Soja' })).toHaveStyle({ textAlign: 'left' })
    })

    it('coluna mista (número e texto) fica toda à esquerda', () => {
      render(<MarkdownMensagem texto={'| Item | Valor |\n|---|---|\n| A | 10 ha |\n| B | pendente |'} />)
      expect(screen.getByRole('cell', { name: '10 ha' })).toHaveStyle({ textAlign: 'left' })
      expect(screen.getByRole('columnheader', { name: 'Valor' })).toHaveStyle({ textAlign: 'left' })
    })

    it('coluna de CPF e coluna de ano ficam à esquerda', () => {
      render(
        <MarkdownMensagem
          texto={'| CPF | Ano | Área |\n|---|---|---|\n| 12345678909 | 2024 | 10 ha |\n| 98765432100 | 2025 | 20 ha |'}
        />,
      )
      expect(screen.getByRole('cell', { name: '12345678909' })).toHaveStyle({ textAlign: 'left' })
      expect(screen.getByRole('cell', { name: '2024' })).toHaveStyle({ textAlign: 'left' })
      expect(screen.getByRole('cell', { name: '10 ha' })).toHaveStyle({ textAlign: 'right' })
    })

    it('a tabela fica numa região rolável nomeada e alcançável pelo teclado', () => {
      render(<MarkdownMensagem texto={TABELA} />)
      expect(screen.getByRole('region', { name: 'Tabela' })).toHaveAttribute('tabindex', '0')
    })
  })

  describe('bloco de código', () => {
    it('mostra o rótulo da linguagem e o código com rolagem', () => {
      render(<MarkdownMensagem texto={'```json\n{"a": 1}\n```'} />)
      expect(screen.getByText('json')).toBeInTheDocument()
      const codigo = screen.getByLabelText('Código, json')
      expect(codigo).toHaveAttribute('tabindex', '0')
      expect(codigo).toHaveTextContent('{"a": 1}')
    })

    it('com a resposta ainda em escrita, o bloco de código não oferece Copiar', () => {
      const { rerender } = render(<MarkdownMensagem texto={'```sql\nSELECT 1'} emEscrita />)
      expect(screen.queryByRole('button', { name: /Copiar/ })).not.toBeInTheDocument()
      rerender(<MarkdownMensagem texto={'```sql\nSELECT 1;\n```'} />)
      expect(screen.getByRole('button', { name: 'Copiar código' })).toBeInTheDocument()
    })

    it('Copiar leva o código, mostra "Copiado" e volta a "Copiar" depois de 2 s', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      render(<MarkdownMensagem texto={'```sql\nSELECT 1;\n```'} />)

      await usuario.click(screen.getByRole('button', { name: 'Copiar código' }))

      expect(await navigator.clipboard.readText()).toBe('SELECT 1;')
      expect(screen.getByRole('button', { name: 'Copiado' })).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent('Copiado para a área de transferência.')

      act(() => vi.advanceTimersByTime(2000))
      expect(screen.getByRole('button', { name: 'Copiar código' })).toBeInTheDocument()
      expect(screen.getByRole('status')).toBeEmptyDOMElement()
    })
  })

  describe('títulos, avisos e links', () => {
    it('mantém os níveis de título', () => {
      render(<MarkdownMensagem texto={'## Produtividade\n\n### Soja\n\nTexto'} />)
      expect(screen.getByRole('heading', { level: 2, name: 'Produtividade' })).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 3, name: 'Soja' })).toBeInTheDocument()
    })

    it('a citação vira aviso (nota) com o texto', () => {
      render(<MarkdownMensagem texto={'> Atenção: confira a carência antes de aplicar.'} />)
      expect(screen.getByRole('note')).toHaveTextContent('Atenção: confira a carência antes de aplicar.')
    })

    it('link externo abre em outra aba, com rel seguro, ícone decorativo e aviso para leitor de tela', () => {
      const { container } = render(<MarkdownMensagem texto="Veja [a Conab](https://www.conab.gov.br/x)." />)
      const link = screen.getByRole('link', { name: /a Conab/ })
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      expect(link).toHaveAccessibleName('a Conab (abre em nova aba)')
      expect(container.querySelector('a svg')).toHaveAttribute('aria-hidden', 'true')
    })

    it('não deixa HTML cru nem javascript: virarem elemento ou link', () => {
      const { container } = render(
        <MarkdownMensagem texto={'<img src=x onerror=alert(1)> [clique](javascript:alert(1))'} />,
      )
      expect(container.querySelector('img')).toBeNull()
      expect(container.querySelector('a')?.getAttribute('href') ?? '').not.toContain('javascript')
    })
  })

  describe('fontes', () => {
    const FONTES = `## Fontes e Referências

- [Embrapa Soja](https://www.embrapa.br/soja)
- [Conab](https://www.conab.gov.br/safras)`

    it('transforma a lista em chips com o nome e o domínio', () => {
      render(<MarkdownMensagem texto={FONTES} />)
      const chip = screen.getByRole('link', { name: /Embrapa Soja/ })
      expect(chip).toHaveAttribute('href', 'https://www.embrapa.br/soja')
      expect(chip).toHaveAttribute('rel', 'noopener noreferrer')
      expect(within(chip).getByText('Embrapa Soja')).toBeInTheDocument()
      expect(within(chip).getByText('embrapa.br')).toBeInTheDocument()
    })

    it('lista fora da seção de fontes continua lista comum, sem domínio ao lado', () => {
      render(<MarkdownMensagem texto={'## Passos\n\n- [Embrapa](https://embrapa.br)'} />)
      expect(screen.getByRole('link', { name: /Embrapa/ })).toBeInTheDocument()
      expect(screen.queryByText('embrapa.br')).not.toBeInTheDocument()
    })

    it('título de adubo ("Fontes de potássio") não vira chips', () => {
      render(<MarkdownMensagem texto={'## Fontes de potássio\n\n- [Cloreto](https://cloreto.com.br)'} />)
      expect(screen.queryByText('cloreto.com.br')).not.toBeInTheDocument()
    })

    it('item sem link deixa a lista de fontes como lista normal, sem chip', () => {
      render(
        <MarkdownMensagem
          texto={'## Fontes\n\n- [Conab](https://conab.gov.br)\n- Manual de adubação, 2023'}
        />,
      )
      expect(screen.queryByText('conab.gov.br')).not.toBeInTheDocument()
      expect(screen.getByText('Manual de adubação, 2023').tagName).toBe('LI')
    })

    it('endereço inválido na seção de fontes aparece como texto, sem link', () => {
      render(<MarkdownMensagem texto={'## Fontes\n\n- [Fonte ruim](javascript:alert(1))'} />)
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
      expect(screen.getByText('Fonte ruim')).toBeInTheDocument()
    })

    it('durante a escrita o último bloco é lista comum; os chips vêm quando termina', () => {
      const texto = '## Fontes\n\n- [Embrapa Soja](https://www.embrapa.br/soja)'
      const { rerender } = render(<MarkdownMensagem texto={texto} emEscrita />)
      expect(screen.queryByText('embrapa.br')).not.toBeInTheDocument()
      rerender(<MarkdownMensagem texto={texto} />)
      expect(screen.getByText('embrapa.br')).toBeInTheDocument()
    })
  })
})
