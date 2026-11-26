import { expect, test, type Page } from '@playwright/test'

/*
 * Assistente de IA contra a stack local REAL: backend em http://localhost:8092, front em
 * http://localhost:5173, Keycloak local. Sem modo demo, sem mock de rede e sem token falso.
 * Chama o modelo de verdade: cada cenário gasta mensagens da cota do usuário de teste.
 *
 * Variáveis de ambiente (a senha nunca vai para arquivo, para log nem para mensagem de erro):
 *   E2E_USUARIO              usuário do Keycloak local (obrigatório)
 *   E2E_SENHA                senha dele (obrigatória)
 *   E2E_PORTA=5173           o CORS do backend local só libera a 5173; com a 5180 padrão do projeto o login falha
 *   E2E_API_URL              opcional, padrão http://localhost:8092/api/v1
 *   E2E_ASSISTENTE_MODO      "limite" liga só o cenário 4 (os outros se desligam); sem ele, só os cenários 1 a 3
 *   E2E_ASSISTENTE_LIMITE    limite por hora com que o backend subiu, padrão 2 (só no modo "limite")
 *
 * Rodada normal (cenários 1 a 3), com o backend no limite padrão de 60 mensagens por hora:
 *   E2E_PORTA=5173 E2E_USUARIO=... E2E_SENHA=... \
 *     npx playwright test e2e/assistente-stack-real.spec.ts --project=w1440
 *
 * Cenário 4, limite por hora. O application.properties lê `safralogic.ai.limit.messages-per-hour-per-user`
 * (AiLimitProperties, @ConfigurationPropertiesScan), então a variável de ambiente do contêiner
 * SAFRALOGIC_AI_LIMIT_MESSAGES_PER_HOUR_PER_USER vale. O docker-compose.yml, porém, lista as variáveis do
 * backend uma a uma e NÃO repassa essa: exportar no terminal não basta. Suba com um arquivo de sobreposição
 * (fora do repositório, ou apague depois):
 *
 *   # limite-ia.yml
 *   services:
 *     backend:
 *       environment:
 *         SAFRALOGIC_AI_LIMIT_MESSAGES_PER_HOUR_PER_USER: "2"
 *
 *   docker compose -f docker-compose.yml -f limite-ia.yml up -d backend
 *   E2E_ASSISTENTE_MODO=limite E2E_ASSISTENTE_LIMITE=2 E2E_PORTA=5173 E2E_USUARIO=... E2E_SENHA=... \
 *     npx playwright test e2e/assistente-stack-real.spec.ts --project=w1440
 *   docker compose up -d backend     # volta ao limite padrão (60) e zera os baldes em memória
 *
 * Os baldes da cota ficam em memória no backend (BucketAiUserQuota, 1 hora por pessoa): reiniciar o
 * contêiner os zera. Por isso as duas rodadas são separadas: com limite 2, os cenários 1 a 3 estourariam a cota.
 *
 * Só roda no projeto w1440 (o assistente é o painel lateral do computador) e em série, porque a tarefa em
 * espera é uma só por pessoa. Nenhum dado é criado: o cadastro do cenário 1 nunca é confirmado.
 */

const USUARIO = process.env.E2E_USUARIO
const SENHA = process.env.E2E_SENHA
const API = process.env.E2E_API_URL ?? 'http://localhost:8092/api/v1'
const MODO_LIMITE = process.env.E2E_ASSISTENTE_MODO === 'limite'
const LIMITE = Number(process.env.E2E_ASSISTENTE_LIMITE ?? 2)

/** O modelo e as ferramentas levam tempo de verdade: espera por condição, com teto largo. */
const RESPOSTA_MS = 120_000

test.describe.configure({ mode: 'serial' })

// oxlint-disable-next-line no-empty-pattern -- o Playwright exige desestruturar o primeiro argumento
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== 'w1440', 'o assistente real roda só no projeto w1440 (rode com --project=w1440)')
  test.skip(!USUARIO || !SENHA, 'defina E2E_USUARIO e E2E_SENHA (usuário do Keycloak local)')
  info.setTimeout(300_000)
})

async function entrar(page: Page) {
  await page.goto('/login')
  await page.getByLabel('Usuário').fill(USUARIO!)
  await page.locator('#password').fill(SENHA!)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 30_000 })
}

async function abrirAssistente(page: Page) {
  await entrar(page)
  await page.getByRole('complementary').getByRole('button', { name: 'Assistente', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Fechar assistente' })).toBeVisible()
}

const respostas = (page: Page) => page.getByRole('group', { name: 'Ações da resposta' })

/** Manda a mensagem e espera a resposta terminar: surge mais um bloco de "Ações da resposta". */
async function perguntar(page: Page, texto: string) {
  const antes = await respostas(page).count()
  await page.getByLabel('Mensagem para o assistente').fill(texto)
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(respostas(page)).toHaveCount(antes + 1, { timeout: RESPOSTA_MS })
}

/** O bloco da última resposta (o pai do grupo de ações, como nos outros e2e do assistente). */
const ultimaResposta = (page: Page) => respostas(page).last().locator('xpath=..')

function tokenDaSessao(page: Page) {
  return page.evaluate(() => sessionStorage.getItem('safraLogic_access_token'))
}

async function apiGet<T>(page: Page, caminho: string): Promise<T | null> {
  const token = await tokenDaSessao(page)
  const res = await page.request.get(`${API}${caminho}`, { headers: { Authorization: `Bearer ${token}` } })
  return res.ok() ? ((await res.json()) as T) : null
}

/** A API devolve array puro ou página do Spring, conforme o endpoint. */
const itens = <T>(dados: T[] | { content: T[] } | null): T[] => (Array.isArray(dados) ? dados : (dados?.content ?? []))

test.describe('assistente na stack real', () => {
  test.skip(MODO_LIMITE, 'rodada do limite por hora: só o cenário 4 vale (E2E_ASSISTENTE_MODO=limite)')

  test('1. retomar o assunto: o cartão volta à coleta do talhão e o descarte limpa no fim', async ({ page }) => {
    const nome = `Teste E2E ${Date.now()}`
    await abrirAssistente(page)
    try {
      await perguntar(page, `Quero cadastrar um talhão novo chamado ${nome}.`)
      await perguntar(page, 'Mudando de assunto: qual a melhor época de plantio da soja em Mato Grosso?')

      const cartao = page.getByRole('region', { name: 'Tarefa em espera' })
      await expect(cartao).toBeVisible({ timeout: 10_000 })
      await expect(cartao.getByRole('heading', { name: /Você estava em:.*talh/i })).toBeVisible()
      await expect(cartao.getByRole('group', { name: 'Já informado' }).getByText(nome)).toBeVisible()

      const resumo = page.waitForResponse(
        (r) => r.url().endsWith('/ai/suspended-task/resume') && r.request().method() === 'POST',
      )
      const antes = await respostas(page).count()
      await cartao.getByRole('button', { name: 'Retomar' }).click()
      expect((await resumo).ok()).toBe(true)
      await expect(cartao).toHaveCount(0)
      await expect(respostas(page)).toHaveCount(antes + 1, { timeout: RESPOSTA_MS })

      // Voltou à coleta do talhão sem pedir de novo o que já foi dito: cobra o que falta (fazenda, área).
      const texto = await ultimaResposta(page).innerText()
      expect(texto).toMatch(/fazenda|área|hectare|talh/i)
      expect(texto).not.toMatch(/qual (é )?o nome do talh/i)

      // Descartar no fim, para não deixar lixo: muda de assunto de novo, o cartão volta e o botão encerra.
      await perguntar(page, 'Outra pergunta: qual a faixa de pH ideal do solo para soja?')
      await expect(cartao).toBeVisible({ timeout: 10_000 })
      await cartao.getByRole('button', { name: 'Descartar' }).click()
      await expect(cartao).toHaveCount(0)
    } finally {
      // Rede de segurança sem custo de modelo: esquece qualquer tarefa em espera que tenha sobrado.
      const token = await tokenDaSessao(page)
      if (token)
        await page.request.delete(`${API}/ai/suspended-task`, { headers: { Authorization: `Bearer ${token}` } })
    }
  })

  test('2. resposta organizada: a comparação sai em tabela ou em rótulo e valor, sem markdown cru', async ({ page }) => {
    await abrirAssistente(page)
    await perguntar(page, 'Compare calcário dolomítico e calcítico em uma tabela.')

    const resposta = ultimaResposta(page)
    const texto = await resposta.innerText()
    expect(texto).not.toMatch(/\|\s*:?-{3,}/)
    expect(texto).not.toMatch(/^\s*\|.*\|\s*$/m)

    const tabelas = await resposta.locator('table').count()
    const rotuloValor = texto.split('\n').filter((linha) => /^[^:\n]{2,40}:\s*\S/.test(linha.trim())).length
    expect(tabelas > 0 || rotuloValor >= 2, 'esperava table ou ao menos 2 linhas "rótulo: valor"').toBe(true)

    // No painel estreito nada passa da janela do chat nem cria rolagem horizontal da página.
    const medidas = await page.evaluate(() => {
      const log = document.querySelector('[role="log"]')!.getBoundingClientRect()
      const fora = Array.from(document.querySelectorAll('[role="log"] table')).some((t) => {
        const r = t.closest('[role="region"]')?.getBoundingClientRect() ?? t.getBoundingClientRect()
        return r.left < log.left - 1 || r.right > log.right + 1
      })
      return { fora, rolagemX: document.documentElement.scrollWidth > document.documentElement.clientWidth }
    })
    expect(medidas).toEqual({ fora: false, rolagemX: false })
  })

  test('3. calagem em linguagem natural: a resposta traz t/ha com vírgula decimal', async ({ page }) => {
    await entrar(page)
    // Acha, pela API com o token da sessão, um talhão do usuário que tenha laudo com camadas. Nada é criado.
    const talhoes = itens(await apiGet<{ id: number; identification?: string; name?: string }[]>(page, '/fields?size=200'))
    let alvo: string | null = null
    for (const talhao of talhoes) {
      const laudos = itens(await apiGet<{ id: number }[]>(page, `/fields/${talhao.id}/soil-analyses`))
      for (const laudo of laudos) {
        if (itens(await apiGet<unknown[]>(page, `/soil-analyses/${laudo.id}/layers`)).length > 0) {
          alvo = talhao.identification ?? talhao.name ?? null
          break
        }
      }
      if (alvo) break
    }
    test.skip(!alvo, 'o usuário de teste não tem talhão com laudo extraído (o teste não cria dado)')

    await page.getByRole('complementary').getByRole('button', { name: 'Assistente', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Fechar assistente' })).toBeVisible()
    await perguntar(page, `Quanto calcário o talhão ${alvo} precisa?`)

    const texto = await ultimaResposta(page).innerText()
    expect(texto, 'esperava t/ha com vírgula decimal (pt-BR)').toMatch(/\d+,\d+\s*t\/ha/i)
    expect(texto, 'ponto decimal em t/ha').not.toMatch(/\b\d+\.\d{1,2}\s*t\/ha/i)
  })
})

test.describe('limite por hora', () => {
  test.skip(!MODO_LIMITE, 'cenário 4 exige o backend com limite baixo: use E2E_ASSISTENTE_MODO=limite (veja o topo do arquivo)')

  test(`4. a mensagem seguinte ao limite de ${LIMITE} por hora mostra o aviso de limite`, async ({ page }) => {
    await abrirAssistente(page)
    const aviso = page.getByText(new RegExp(`Você chegou ao limite de ${LIMITE} mensagens por hora`))

    // O balde pode já ter gasto parte da cota: manda até o aviso aparecer, no máximo LIMITE + 1 vezes.
    let enviadas = 0
    while (enviadas <= LIMITE && (await aviso.count()) === 0) {
      enviadas++
      const antes = await respostas(page).count()
      await page.getByLabel('Mensagem para o assistente').fill(`Teste de limite ${enviadas}: diga apenas "ok".`)
      await page.getByRole('button', { name: 'Enviar' }).click()
      await expect
        .poll(async () => (await aviso.count()) > 0 || (await respostas(page).count()) > antes, { timeout: RESPOSTA_MS })
        .toBe(true)
    }
    await expect(aviso).toBeVisible()
    expect(enviadas).toBeLessThanOrEqual(LIMITE + 1)
  })
})
