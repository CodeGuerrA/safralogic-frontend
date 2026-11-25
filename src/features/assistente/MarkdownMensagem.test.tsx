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
    it('alinha à direita a coluna numérica, com o cabeçalho, e à esquerda o texto e a safra', () => {
      render(<MarkdownMensagem texto={TABELA} />)
      expect(screen.getByRole('columnheader', { name: 'Área' })).toHaveClass('text-right')
      expect(screen.getByRole('cell', { name: '1.234,5 ha' })).toHaveClass('text-right')
      expect(screen.getByRole('cell', { name: '2,5 t/ha' })).toHaveClass('text-right')
      expect(screen.getByRole('columnheader', { name: 'Cultura' })).toHaveClass('text-left')
      expect(screen.getAllByRole('cell', { name: '2025/26' })[0]).not.toHaveClass('text-right')
      expect(screen.getByRole('cell', { name: 'Soja' })).not.toHaveClass('text-right')
    })

    it('usa algarismos de largura fixa, texto legível e cabeçalho preso no topo', () => {
      render(<MarkdownMensagem texto={TABELA} />)
      const tabela = screen.getByRole('table')
      expect(tabela).toHaveClass('tabular-nums', 'text-sm')
      expect(tabela).not.toHaveClass('text-xs')
      expect(screen.getByRole('columnheader', { name: 'Área' })).toHaveClass('sticky', 'top-0')
      const caixa = screen.getByRole('region', { name: 'Tabela' })
      expect(caixa).toHaveClass('overflow-auto')
      expect(caixa).toHaveAttribute('tabindex', '0')
    })
  })

  describe('bloco de código', () => {
    it('mostra o rótulo da linguagem e o código com rolagem', () => {
      render(<MarkdownMensagem texto={'```json\n{"a": 1}\n```'} />)
      expect(screen.getByText('json')).toBeInTheDocument()
      const codigo = screen.getByLabelText('Código, json')
      expect(codigo).toHaveClass('overflow-x-auto')
      expect(codigo).toHaveTextContent('{"a": 1}')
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
    it('o título de seção é maior que o corpo e o de assunto fica no meio', () => {
      render(<MarkdownMensagem texto={'## Produtividade\n\n### Soja\n\nTexto'} />)
      expect(screen.getByRole('heading', { level: 2 })).toHaveClass('text-lg')
      expect(screen.getByRole('heading', { level: 3 })).toHaveClass('text-base')
    })

    it('a citação vira aviso legível, sem itálico', () => {
      render(<MarkdownMensagem texto={'> Atenção: confira a carência antes de aplicar.'} />)
      const aviso = screen.getByRole('note')
      expect(aviso).toHaveTextContent('Atenção: confira a carência antes de aplicar.')
      expect(aviso).not.toHaveClass('italic')
      expect(aviso).toHaveClass('bg-muted', 'text-foreground')
    })

    it('link externo abre em outra aba, com rel seguro e o ícone', () => {
      const { container } = render(<MarkdownMensagem texto="Veja [a Conab](https://www.conab.gov.br/x)." />)
      const link = screen.getByRole('link', { name: /a Conab/ })
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      expect(container.querySelector('a svg')).toHaveClass('size-3.5')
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
      expect(chip).toHaveClass('border', 'rounded-lg')
      expect(chip).not.toHaveClass('rounded-full')
    })

    it('lista fora da seção de fontes continua lista comum', () => {
      render(<MarkdownMensagem texto={'## Passos\n\n- [Embrapa](https://embrapa.br)'} />)
      expect(screen.getByRole('link', { name: /Embrapa/ })).toHaveClass('underline')
    })

    it('item sem link deixa a lista de fontes como lista normal, sem chip', () => {
      render(
        <MarkdownMensagem
          texto={'## Fontes\n\n- [Conab](https://conab.gov.br)\n- Manual de adubação, 2023'}
        />,
      )
      expect(screen.getByRole('link', { name: /Conab/ })).toHaveClass('underline')
      expect(screen.getByText('Manual de adubação, 2023').tagName).toBe('LI')
    })
  })
})
