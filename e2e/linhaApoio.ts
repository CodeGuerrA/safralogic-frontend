import type { Page } from '@playwright/test'
import { esperarTelaPronta, inspecionar } from './inspecao'

export const PASTA = process.env.FOTOS

/*
 * Achados que já existem na ficha do talhão e não são da linha de tabela (a suíte responsividade.spec
 * também os acusa na base, sem esta mudança): o link da fazenda no resumo (19 px de altura) e os chips da
 * "Linha da safra" cortados no celular. Ficam de fora desta régua, e a ficha segue com eles registrados.
 */
const FORA_DO_ESCOPO = /"Fazenda Boa Vista" tem|cortado pelo contêiner/

export async function problemasDaTela(page: Page) {
  return (await inspecionar(page)).problemas.filter(
    (p) => !FORA_DO_ESCOPO.test(p.detalhe),
  )
}

export async function abrir(page: Page, rota: string) {
  await page.goto(rota)
  await esperarTelaPronta(page)
}

export async function fotografarLinha(
  page: Page,
  nome: string,
  info: { project: { use: { viewport?: { width: number } | null } } },
) {
  if (!PASTA) return
  const largura = info.project.use.viewport?.width ?? 0
  if (largura !== 1440 && largura !== 390) return
  await page.screenshot({
    path: `${PASTA}/${process.env.PREFIXO ?? 'depois'}-${nome}-${largura}.png`,
  })
}
