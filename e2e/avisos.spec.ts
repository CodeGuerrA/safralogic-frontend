import { expect, test, type Locator, type Page } from '@playwright/test'
import { esperarAnimacoes, esperarTelaPronta } from './inspecao'
import { prepararSessao } from './sessao'
import { COMPUTADOR } from './telas'

/*
 * Toda ação que grava confirma com um aviso (ADR-14). Aqui cada fluxo roda no app de
 * verdade, no modo demo, do clique até o aviso aparecer na tela com o nome certo.
 */
test.skip(
  ({ viewport }) => viewport?.width !== COMPUTADOR,
  `avisos rodam só em ${COMPUTADOR}`,
)

async function abrir(page: Page, rota: string) {
  await prepararSessao(page, { nome: rota, rota })
  await page.goto(rota)
  await esperarTelaPronta(page)
}

async function esperarAviso(page: Page, titulo: string, descricao?: string) {
  const aviso = page.locator('[data-sonner-toast]').filter({ hasText: titulo })
  await expect(aviso).toBeVisible()
  if (descricao) await expect(aviso).toContainText(descricao)
}

async function escolher(modal: Locator, campo: string, opcao?: string) {
  await modal.getByRole('combobox', { name: campo }).click()
  const opcoes = modal.page().getByRole('option')
  await (opcao ? opcoes.filter({ hasText: opcao }).first() : opcoes.first()).click()
}

async function abrirModal(page: Page, botao: string, titulo: string) {
  await page.getByRole('button', { name: botao }).first().click()
  const modal = page.getByRole('dialog', { name: titulo })
  await expect(modal).toBeVisible()
  await esperarAnimacoes(page)
  return modal
}

async function excluirPelaLinha(page: Page, nome: string) {
  await page.getByRole('button', { name: `Excluir ${nome}` }).click()
  const confirmacao = page.getByRole('alertdialog')
  await confirmacao.getByRole('button', { name: 'Excluir' }).click()
  await expect(confirmacao).toBeHidden()
}

test('produtor: salvar e excluir', async ({ page }) => {
  await abrir(page, '/produtores')
  const modal = await abrirModal(page, 'Cadastrar produtor', 'Cadastrar produtor')
  await modal.getByLabel('Nome').fill('Teste Aviso')
  await modal.getByLabel('CPF ou CNPJ').fill('52998224725')
  await modal.getByLabel('E-mail').fill('teste@aviso.com.br')
  await modal.getByRole('button', { name: 'Salvar produtor' }).click()
  await esperarAviso(page, 'Produtor salvo', 'Teste Aviso')

  await excluirPelaLinha(page, 'João Batista Moreira')
  await esperarAviso(page, 'Produtor excluído', 'João Batista Moreira')
})

test('fazenda: salvar e excluir', async ({ page }) => {
  await abrir(page, '/fazendas')
  const modal = await abrirModal(page, 'Cadastrar fazenda', 'Cadastrar fazenda')
  await escolher(modal, 'Produtor')
  await modal.locator('#fazenda-name').fill('Fazenda Aviso')
  await modal.locator('#fazenda-city').fill('Rio Verde')
  await modal.locator('#fazenda-state').fill('GO')
  await modal.getByRole('button', { name: 'Salvar fazenda' }).click()
  await esperarAviso(page, 'Fazenda salva', 'Fazenda Aviso')

  await excluirPelaLinha(page, 'Sítio Recanto')
  await esperarAviso(page, 'Fazenda excluída', 'Sítio Recanto')
})

test('talhão: salvar e excluir', async ({ page }) => {
  await abrir(page, '/talhoes')
  const modal = await abrirModal(page, 'Cadastrar talhão', 'Cadastrar talhão')
  await escolher(modal, 'Fazenda')
  await modal.locator('#talhao-identification').fill('Gleba Aviso')
  await modal.locator('#talhao-area').fill('12.5')
  await modal.locator('#talhao-soil').fill('Argiloso')
  await modal.getByRole('button', { name: 'Salvar talhão' }).click()
  await esperarAviso(page, 'Talhão salvo', 'Gleba Aviso')

  await excluirPelaLinha(page, 'Pivô 2')
  await esperarAviso(page, 'Talhão excluído', 'Pivô 2')
})

test('biblioteca: salvar e excluir', async ({ page }) => {
  await abrir(page, '/biblioteca')
  const modal = await abrirModal(page, 'Cadastrar item', 'Cadastrar item na biblioteca')
  await escolher(modal, 'Tipo')
  await modal.getByLabel('Nome').fill('Item Aviso')
  await modal.getByRole('button', { name: 'Salvar item' }).click()
  await esperarAviso(page, 'Item salvo', 'Item Aviso')
})

test('conta: trocar senha pelo menu do nome', async ({ page }) => {
  await abrir(page, '/dashboard')
  await page.getByRole('button', { name: /Guilherme Rubatto/ }).click()
  await page.getByRole('menuitem', { name: 'Trocar senha' }).click()
  const modal = page.getByRole('dialog', { name: 'Trocar senha' })
  await modal.getByLabel('Senha atual').fill('Atual@123')
  await modal.getByLabel('Nova senha', { exact: true }).fill('Nova@1234')
  await modal.getByLabel('Confirmar nova senha').fill('Nova@1234')
  await modal.getByRole('button', { name: 'Trocar senha' }).click()
  await esperarAviso(page, 'Senha trocada')
})

test('relatório: gerar', async ({ page }) => {
  await abrir(page, '/relatorios')
  const modal = await abrirModal(page, 'Gerar relatório', 'Gerar relatório')
  await escolher(modal, 'Fazenda')
  await escolher(modal, 'Talhão')
  await modal.getByRole('button', { name: 'Gerar PDF' }).click()
  await esperarAviso(page, 'Gerando o relatório')
  // A demo deixa o PDF pronto 3 s depois do 202; a lista acompanha e avisa.
  await expect(
    page.locator('[data-sonner-toast]').filter({ hasText: 'Relatório pronto' }),
  ).toBeVisible({
    timeout: 10_000,
  })
})

test('talhão: operação, visita, laudo e ciclo', async ({ page }) => {
  await abrir(page, '/talhoes/100')

  const operacao = await abrirModal(page, 'Agendar operação', 'Agendar operação')
  await operacao.locator('#operacao-date').fill('2026-11-20')
  await operacao.locator('#operacao-time').fill('07:30')
  await operacao.locator('#operacao-area').fill('10')
  await operacao.getByRole('button', { name: 'Salvar operação' }).click()
  await esperarAviso(page, 'Operação salva')

  await page.getByRole('tab', { name: /Visitas/ }).click()
  const visita = await abrirModal(page, 'Registrar visita', 'Registrar visita')
  await visita.locator('#visita-title').fill('Visita Aviso')
  await visita.locator('#visita-date').fill('2026-11-21')
  await visita.getByRole('button', { name: 'Salvar visita' }).click()
  await esperarAviso(page, 'Visita salva', 'Visita Aviso')

  await page.getByRole('tab', { name: /Laudos/ }).click()
  const laudo = await abrirModal(page, 'Enviar laudo', 'Enviar laudo')
  await laudo.locator('#analise-solo-arquivo').setInputFiles({
    name: 'laudo-aviso.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 aviso'),
  })
  await laudo.getByRole('button', { name: 'Enviar laudo' }).click()
  await esperarAviso(page, 'Laudo enviado', 'laudo-aviso.pdf')

  await page.getByRole('tab', { name: /Safras/ }).click()
  await page.getByRole('button', { name: 'Encerrar safra' }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Encerrar safra' })
    .click()
  await esperarAviso(page, 'Safra encerrada')
})

test('agendamento: agendar operação pelo calendário', async ({ page }) => {
  await abrir(page, '/dashboard')
  const modal = await abrirModal(page, 'Agendar operação', 'Agendar operação')
  await escolher(modal, 'Fazenda')
  await escolher(modal, 'Talhão')
  await modal.locator('#operacao-date').fill('2026-11-22')
  await modal.locator('#operacao-time').fill('08:00')
  await modal.locator('#operacao-area').fill('5')
  await modal.getByRole('button', { name: 'Salvar operação' }).click()
  await esperarAviso(page, 'Operação agendada')
})

test('fazenda: localização e exclusão pela ficha', async ({ page }) => {
  await abrir(page, '/fazendas/10')
  // A localização é uma seção da própria ficha (não há mais aba "Localização").
  const modal = await abrirModal(
    page,
    'Marcar localização',
    'Marcar a localização da fazenda',
  )
  const mapa = modal.locator('.leaflet-container')
  await expect(mapa).toBeVisible()
  await mapa.click()
  await modal.getByRole('button', { name: 'Salvar localização' }).click()
  await esperarAviso(page, 'Localização salva')

  // O botão da ficha é direto ("Excluir fazenda"); o menu "Mais ações" saiu.
  await page.getByRole('button', { name: 'Excluir fazenda' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click()
  await esperarAviso(page, 'Fazenda excluída')
})

/*
 * As ações da linha ficam à vista (AcoesLinha): "Excluir <descrição>" e "<Ação>: <descrição>".
 * `inicio` ainda descreve a linha como antes ("Ações de ..."); aqui vira o nome do botão.
 */
async function acaoDaLinha(page: Page, inicio: RegExp, acao: string | RegExp) {
  const linha = inicio.source.replace('^Ações de ', '')
  const rotulo = typeof acao === 'string' ? acao : acao.source.replaceAll('/', '')
  const nome = rotulo === 'Excluir' ? `^Excluir ${linha}` : `^${rotulo}: ${linha}`
  await page.getByRole('button', { name: new RegExp(nome) }).first().click()
}

test('talhão: finalizar e excluir operação e visita, excluir laudo, iniciar ciclo', async ({
  page,
}) => {
  await abrir(page, '/talhoes/100')

  // As operações de exemplo não têm safra e ficam só para leitura (sem ações na linha):
  // a que se finaliza e se exclui aqui é uma criada na safra em andamento.
  const operacao = await abrirModal(page, 'Agendar operação', 'Agendar operação')
  await operacao.locator('#operacao-date').fill('2026-11-20')
  await operacao.locator('#operacao-time').fill('07:30')
  await operacao.locator('#operacao-area').fill('10')
  await operacao.getByRole('button', { name: 'Salvar operação' }).click()
  await esperarAviso(page, 'Operação salva')

  await acaoDaLinha(
    page,
    /^Ações de (Plantio|Colheita|Pulverização|Adubação|Calagem|Outro) de/,
    'Finalizar',
  )
  // Finalizar operação virou um formulário: o relato é obrigatório, o custo é opcional.
  const finalizacao = page.getByRole('dialog', { name: 'Finalizar operação' })
  await finalizacao.getByRole('textbox', { name: 'O que foi feito' }).fill('Plantio concluído')
  await finalizacao.getByRole('button', { name: 'Finalizar operação' }).click()
  await esperarAviso(page, 'Operação finalizada')

  await acaoDaLinha(
    page,
    /^Ações de (Plantio|Colheita|Pulverização|Adubação|Calagem|Outro) de/,
    /Excluir/,
  )
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click()
  await esperarAviso(page, 'Operação excluída')

  await page.getByRole('tab', { name: /Visitas/ }).click()
  const visita = await abrirModal(page, 'Registrar visita', 'Registrar visita')
  await visita.locator('#visita-title').fill('Visita Aviso')
  await visita.locator('#visita-date').fill('2026-11-21')
  await visita.getByRole('button', { name: 'Salvar visita' }).click()
  await esperarAviso(page, 'Visita salva')

  await acaoDaLinha(page, /^Ações de visita Visita Aviso/, 'Finalizar')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Finalizar' }).click()
  await esperarAviso(page, 'Visita finalizada')

  await page.getByRole('button', { name: 'Registrar visita' }).first().click()
  const outra = page.getByRole('dialog', { name: 'Registrar visita' })
  await outra.locator('#visita-title').fill('Visita Excluir')
  await outra.locator('#visita-date').fill('2026-11-22')
  await outra.getByRole('button', { name: 'Salvar visita' }).click()
  await expect(outra).toBeHidden()
  await acaoDaLinha(page, /^Ações de visita Visita Excluir/, /Excluir/)
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click()
  await esperarAviso(page, 'Visita excluída')

  await page.getByRole('tab', { name: /Laudos/ }).click()
  await acaoDaLinha(page, /^Ações de .*\.pdf$/, /Excluir/)
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click()
  await esperarAviso(page, 'Laudo excluído')

  await page.getByRole('tab', { name: /Safras/ }).click()
  await page.getByRole('button', { name: 'Encerrar safra' }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Encerrar safra' })
    .click()
  await esperarAviso(page, 'Safra encerrada')
  await page.getByRole('button', { name: 'Iniciar safra' }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Iniciar safra' })
    .click()
  await esperarAviso(page, 'Safra iniciada')
})

test('biblioteca: excluir', async ({ page }) => {
  await abrir(page, '/biblioteca')
  await acaoDaLinha(page, /^Ações de /, /Excluir/)
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click()
  await esperarAviso(page, 'Item excluído')
})
