import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { CELULAR, COMPUTADOR } from './telas'

/*
 * Protótipo do UI-04 (/prototipo, só em desenvolvimento). Roda em uma largura de
 * celular e uma de computador: o protótipo é para aprovação visual, não precisa
 * das 9 larguras da suíte de responsividade.
 */
const LARGURAS = [CELULAR, COMPUTADOR]
const PAGINAS = [
  { rota: '', titulo: 'Guia de identidade' },
  { rota: 'lista', titulo: 'Produtores' },
  { rota: 'ficha', titulo: 'Talhão 12 — Soja' },
  // Abre com o modal aberto: o Radix esconde o fundo, então título e varredura são do modal.
  { rota: 'formulario', titulo: 'Cadastrar produtor', noModal: true },
  {
    rota: 'documento',
    titulo: 'Recomendação de calagem do Talhão 12, safra de soja 2025/26',
  },
  { rota: 'painel', titulo: 'Agendamento' },
]

test.skip(
  ({ viewport }) => !LARGURAS.includes(viewport?.width ?? 0),
  `protótipo roda só em ${CELULAR} e ${COMPUTADOR}`,
)

/** Coleta erro de página e de console desde já; ler `erros` no fim do teste. */
function vigiarErros(page: Page) {
  const erros: string[] = []
  page.on('pageerror', (e) => erros.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') erros.push(m.text())
  })
  return erros
}

async function abrir(page: Page, rota: string) {
  await page.goto(`/prototipo/${rota}`)
  await page.waitForLoadState('networkidle')
}

test.describe('protótipo: cada página', () => {
  for (const { rota, titulo, noModal } of PAGINAS) {
    test(`renderiza /prototipo/${rota}`, async ({ page }) => {
      const erros = vigiarErros(page)
      await abrir(page, rota)

      const cabecalho = noModal
        ? page.getByRole('dialog', { name: titulo })
        : page.getByRole('heading', { level: 1, name: titulo })
      await expect(cabecalho).toBeVisible()

      const larguras = await page.evaluate(() => {
        const main = document.querySelector('main') ?? document.documentElement
        return {
          pagina:
            document.documentElement.scrollWidth - document.documentElement.clientWidth,
          conteudo: main.scrollWidth - main.clientWidth,
        }
      })
      expect(larguras, 'sem rolagem horizontal').toEqual({ pagina: 0, conteudo: 0 })

      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      const graves = violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)
      expect(graves, 'AA').toEqual([])
      expect(erros).toEqual([])
    })

    test(`todos os botões e links de /prototipo/${rota}`, async ({ page }, info) => {
      test.slow()
      const CLICAVEIS = noModal
        ? '[role=dialog] button:visible'
        : 'main button:visible, main a[href]:visible, header button:visible, header a[href]:visible, nav a[href]:visible'
      await abrir(page, rota)
      const total = await page.locator(CLICAVEIS).count()
      expect(total, 'a página tem controles').toBeGreaterThan(0)

      const semAcao: string[] = []
      for (let i = 0; i < total; i++) {
        const erros = vigiarErros(page)
        await abrir(page, rota)
        const alvo = page.locator(CLICAVEIS).nth(i)
        if (await alvo.isDisabled().catch(() => false)) continue
        const rotulo =
          (await alvo.getAttribute('aria-label')) ||
          (await alvo.innerText()).replaceAll(/\s+/g, ' ').trim()

        const antes = await page.evaluate(() => location.href + document.body.innerHTML)
        await alvo.click()
        await page.waitForTimeout(250)
        const depois = await page.evaluate(() => location.href + document.body.innerHTML)
        if (antes === depois) semAcao.push(rotulo)

        if (
          await page
            .getByRole('dialog')
            .isVisible()
            .catch(() => false)
        ) {
          await page.keyboard.press('Escape')
          const descartar = page.getByRole('button', { name: 'Descartar' })
          if (await descartar.isVisible().catch(() => false)) await descartar.click()
        }
        expect(erros, `clique em "${rotulo}"`).toEqual([])
      }
      await info.attach('sem ação no protótipo (só visual)', {
        body: JSON.stringify(semAcao, null, 2),
        contentType: 'application/json',
      })
    })
  }
})

test.describe('protótipo: menu (UI-01)', () => {
  test('gaveta no celular fecha com Esc e toque fora e devolve o foco', async ({
    page,
  }, info) => {
    test.skip(info.project.use.viewport?.width !== CELULAR, 'gaveta é do celular')
    await abrir(page, 'ficha')
    const menu = page.getByRole('button', { name: 'Abrir menu' })

    await menu.click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(menu).toBeFocused()

    await menu.click()
    await page.mouse.click(380, 400)
    await expect(page.getByRole('dialog')).toBeHidden()

    await menu.click()
    await page.getByRole('dialog').getByRole('link', { name: 'Produtores' }).click()
    await expect(page).toHaveURL(/\/prototipo\/lista$/)
    await expect(page.getByRole('dialog')).toBeHidden()
  })

  test('menu recolhido tem nome acessível, dica no Tab e é lembrado', async ({
    page,
  }, info) => {
    test.skip(
      info.project.use.viewport?.width !== COMPUTADOR,
      'menu lateral é do computador',
    )
    await abrir(page, 'ficha')
    await page.getByRole('button', { name: 'Recolher menu' }).click()
    await expect(page.getByRole('link', { name: 'Fazendas', exact: true })).toBeVisible()

    await page.reload()
    await expect(page.getByRole('button', { name: 'Expandir menu' })).toBeVisible()

    await page.getByRole('link', { name: 'Agendamento' }).focus()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('tooltip')).toHaveText('Produtores')

    await page.getByRole('button', { name: 'Expandir menu' }).click()
    await expect(page.getByRole('link', { name: 'Fazendas', exact: true })).toContainText(
      'Fazendas',
    )
  })

  test('sem "Módulo N" no topo e agrupado em Cadastros e Conhecimento', async ({
    page,
  }, info) => {
    test.skip(
      info.project.use.viewport?.width !== COMPUTADOR,
      'menu lateral é do computador',
    )
    await abrir(page, 'lista')
    await expect(page.getByText(/Módulo \d/)).toHaveCount(0)
    const menu = page.getByRole('navigation', { name: 'Navegação principal' })
    await expect(menu.getByText('Cadastros')).toBeVisible()
    await expect(menu.getByText('Conhecimento')).toBeVisible()
  })
})

test.describe('protótipo: modal padrão (UI-03)', () => {
  test('erro sob o campo, descarte protegido, tela cheia no celular e confirmação', async ({
    page,
  }, info) => {
    const erros = vigiarErros(page)
    await abrir(page, 'formulario')
    const modal = page.getByRole('dialog', { name: 'Cadastrar produtor' })
    await expect(modal).toBeVisible()

    const caixa = await modal.boundingBox()
    if (info.project.use.viewport?.width === CELULAR) {
      expect(caixa).toMatchObject({ x: 0, y: 0, width: CELULAR })
    } else {
      expect(caixa?.width).toBeLessThanOrEqual(512)
    }

    await page.getByRole('button', { name: 'Salvar produtor' }).click()
    const nome = page.getByLabel('Nome do produtor ou da empresa')
    await expect(nome).toHaveAttribute('aria-invalid', 'true')
    await expect(nome).toHaveAccessibleDescription(
      'Digite o nome completo do produtor ou da empresa.',
    )
    await expect(nome).toBeFocused()

    await page.getByLabel('CPF ou CNPJ').fill('123.456.789')
    await page.getByRole('button', { name: 'Salvar produtor' }).click()
    await expect(page.getByLabel('CPF ou CNPJ')).toHaveAccessibleDescription(
      /Você digitou 9 números\. O CPF tem 11 e o CNPJ tem 14\./,
    )

    const alerta = page.getByRole('alertdialog', { name: 'Descartar o cadastro?' })
    await page.keyboard.press('Escape')
    await expect(alerta).toBeVisible()
    await page.getByRole('button', { name: 'Continuar editando' }).click()
    await expect(page.getByLabel('CPF ou CNPJ')).toHaveValue('123.456.789')

    await page.getByRole('button', { name: 'Fechar' }).click()
    await expect(alerta).toBeVisible()
    await page.getByRole('button', { name: 'Descartar' }).click()
    await expect(modal).toBeHidden()

    await page.getByRole('button', { name: 'Cadastrar produtor' }).click()
    await expect(page.getByLabel('CPF ou CNPJ')).toHaveValue('')
    await page.getByRole('button', { name: 'Cancelar' }).click()
    await expect(modal).toBeHidden()
    await expect(alerta).toBeHidden()

    await page.getByRole('button', { name: 'Cadastrar produtor' }).click()
    await page.getByLabel('Nome do produtor ou da empresa').fill('Maria Aparecida Nunes')
    await page.getByLabel('CPF ou CNPJ').fill('98765432100')
    await page.getByLabel('E-mail').fill('maria@fazenda.com.br')
    await page.getByRole('button', { name: 'Salvar produtor' }).click()
    await expect(modal).toBeHidden()
    await expect(page.getByText('Produtor salvo')).toBeVisible()
    expect(erros).toEqual([])
  })
})

test.describe('protótipo: lista', () => {
  test('os quatro estados dizem o próximo passo', async ({ page }) => {
    await abrir(page, 'lista')
    await expect(page.getByRole('link', { name: /João Batista Moreira/ })).toBeVisible()

    await page.getByRole('button', { name: 'Vazio' }).click()
    await expect(page.getByText('Nenhum produtor cadastrado')).toBeVisible()
    await page.getByRole('button', { name: 'Cadastrar o primeiro produtor' }).click()
    await expect(page.getByRole('dialog', { name: 'Cadastrar produtor' })).toBeVisible()
    await page.keyboard.press('Escape')

    await page.getByRole('button', { name: 'Carregando' }).click()
    await expect(
      page.getByRole('list', { name: 'Carregando produtores' }),
    ).toHaveAttribute('aria-busy', 'true')

    await page.getByRole('button', { name: 'Erro' }).click()
    await expect(page.getByText('Não deu para carregar os produtores')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
  })

  test('busca filtra, avisa quando não acha e limpa', async ({ page }) => {
    await abrir(page, 'lista')
    const busca = page.getByRole('searchbox', { name: 'Buscar produtor' })
    await busca.fill('maria')
    await expect(page.getByRole('link', { name: /Maria Aparecida Nunes/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /João Batista Moreira/ })).toHaveCount(0)

    await busca.fill('zzz')
    await expect(page.getByText('Nenhum produtor com “zzz”')).toBeVisible()
    await page.getByRole('button', { name: 'Limpar busca' }).click()
    await expect(busca).toHaveValue('')
    await expect(page.getByRole('link', { name: /João Batista Moreira/ })).toBeVisible()
  })

  test('paginação começa sem "Anterior"', async ({ page }) => {
    await abrir(page, 'lista')
    const paginacao = page.getByRole('navigation', { name: 'Paginação' })
    await expect(paginacao.getByRole('button', { name: 'Anterior' })).toBeDisabled()
    await expect(paginacao.getByRole('button', { name: 'Próxima' })).toBeEnabled()
  })
})

test.describe('protótipo: navegação entre páginas', () => {
  test('a barra do protótipo abre cada página', async ({ page }) => {
    await abrir(page, '')
    const barra = page.getByRole('navigation', { name: 'Páginas do protótipo' })
    for (const [rotulo, titulo] of [
      ['Lista', 'Produtores'],
      ['Ficha', 'Talhão 12 — Soja'],
      ['Documento', /Recomendação de calagem/],
      ['Painel', 'Agendamento'],
      ['Identidade', 'Guia de identidade'],
    ] as const) {
      await barra.getByRole('link', { name: rotulo, exact: true }).click()
      await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible()
    }
  })

  test('item de menu sem protótipo próprio explica o motivo', async ({ page }, info) => {
    test.skip(
      info.project.use.viewport?.width !== COMPUTADOR,
      'menu lateral é do computador',
    )
    await abrir(page, 'lista')
    await page.getByRole('link', { name: 'Fazendas', exact: true }).click()
    await expect(
      page.getByRole('heading', { name: 'Esta tela não tem protótipo próprio' }),
    ).toBeVisible()
  })
})
