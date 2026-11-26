import { expect, test } from '@playwright/test'
import { CENARIOS_DA_CALCULADORA, simularCalculadora } from './calculadoraApoio'
import { esperarTelaPronta, fotografar, inspecionar } from './inspecao'

/*
 * As duas telas da calculadora (calculadora e histórico de cálculos) em cada cenário de estado, nas 9 larguras
 * do método (projetos de playwright.config.ts). A API é simulada por interceptação (sem o modo demo, que
 * mascara o que quebra). Cada caso confere a mesma régua da suíte de responsividade: sem rolagem horizontal,
 * nada fora da borda ou cortado, sem sobreposição, barra fixa sem cobrir conteúdo e alvo de toque de 44 px
 * abaixo de 1024 px (e2e/inspecao.ts).
 */
const TELAS = [
  { nome: 'calculadora', rota: '/talhoes/100/calculadora' },
  { nome: 'historico-calculos', rota: '/talhoes/100/calculadora/historico' },
]

for (const tela of TELAS) {
  for (const cenario of CENARIOS_DA_CALCULADORA) {
    test(`${tela.nome} — ${cenario}`, async ({ page }, info) => {
      await simularCalculadora(page, cenario)
      await page.goto(tela.rota)
      await esperarTelaPronta(page)
      await expect(page, 'a tela redirecionou').toHaveURL(new RegExp(`${tela.rota}$`))

      if (tela.nome === 'calculadora' && cenario !== 'sem-laudo' && cenario !== 'laudos-erro') {
        // Escolhe o laudo e a profundidade: a tela com os teores preenchidos é a mais larga.
        await page.getByLabel('Preencher a partir de um laudo').selectOption('1')
        await page.locator('#calculadora-camada').selectOption({ index: 1 })
        // Índices é o método que calcula só com os teores do laudo: mostra o resultado (ou, no cenário
        // calculo-erro, a falha de rede) sem pedir PRNT nem V2.
        await page.getByRole('radio', { name: /^Índices/ }).click()
        await page.waitForTimeout(1200)
      }

      // A rolagem que o preenchimento deixou não é defeito de layout: mede-se a tela do topo.
      await page.evaluate(() => {
        for (const e of [document.scrollingElement, document.querySelector('main')]) {
          if (e) e.scrollTop = 0
        }
      })
      const largura = info.project.use.viewport?.width ?? 0
      const resultado = await inspecionar(page)
      await info.attach('inspecao', {
        body: JSON.stringify(resultado),
        contentType: 'application/json',
      })
      expect(resultado.problemas).toEqual([])

      // AP27: os quatro botões do "O que calcular" têm a mesma altura e, lado a lado, a borda de baixo bate.
      if (tela.nome === 'calculadora') {
        const caixas = await page
          .getByRole('radiogroup', { name: 'O que calcular' })
          .getByRole('radio')
          .evaluateAll((els) =>
            els.map((el) => {
              const r = el.getBoundingClientRect()
              return { topo: Math.round(r.top), base: Math.round(r.bottom), altura: Math.round(r.height) }
            }),
          )
        if (caixas.length > 0) {
          expect(caixas, 'os quatro botões do método').toHaveLength(4)
          const alturas = caixas.map((c) => c.altura)
          expect(Math.max(...alturas) - Math.min(...alturas), `alturas ${alturas}`).toBeLessThanOrEqual(1)
          for (const a of caixas)
            for (const b of caixas)
              if (Math.abs(a.topo - b.topo) <= 1) expect(Math.abs(a.base - b.base)).toBeLessThanOrEqual(1)
        }
      }

      // Barra fixa do celular: o rótulo do botão numa linha só, com o alvo de 44 px.
      const barra = await page.evaluate(() => {
        const regiao = document.querySelector('[aria-label="Resultado e salvar"]')
        const botao = regiao?.querySelector('button')
        if (!regiao || !botao || regiao.getAttribute('data-visivel') !== 'true') return null
        const rotulo = [...botao.querySelectorAll('span')].find((e) => e.className.includes('opacity-100'))
        return {
          alturaDoRotulo: Math.round(rotulo?.getBoundingClientRect().height ?? 0),
          alturaDoBotao: Math.round(botao.getBoundingClientRect().height),
        }
      })
      if (barra) {
        expect(barra.alturaDoRotulo, 'rótulo em uma linha').toBeLessThanOrEqual(24)
        if (largura < 1024) expect(barra.alturaDoBotao).toBeGreaterThanOrEqual(44)
      }

      // Com PRINTS_DIR, fotografa as duas telas nos dois tamanhos do antes e depois (por cenário).
      if (process.env.PRINTS_DIR && (largura === 1440 || largura === 390))
        await fotografar(page, `${process.env.PRINTS_DIR}/${tela.nome}-${cenario}-${largura}.png`)
    })
  }
}
