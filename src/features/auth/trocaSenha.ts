/**
 * Chave de sessão que carrega o `userId` do login com senha temporária (428)
 * até a tela de definir senha — mesma chave do sistema anterior, para não
 * quebrar quem já tivesse alguma automação apontando pra ela.
 */
const CHAVE_USER_ID = 'safraLogic_set_password_userId'

/**
 * A senha temporária é a prova de posse da conta no primeiro acesso (SEC-03).
 * Fica só em memória, nunca em storage: recarregar a página a perde, e a tela
 * pede para digitar a que chegou por e-mail.
 */
let senhaTemporaria: string | null = null

export function guardarTrocaSenha(userId: string, senha: string) {
  sessionStorage.setItem(CHAVE_USER_ID, userId)
  senhaTemporaria = senha
}

export function obterUserIdTrocaSenha() {
  return sessionStorage.getItem(CHAVE_USER_ID)
}

export function obterSenhaTemporaria() {
  return senhaTemporaria
}

export function limparTrocaSenha() {
  sessionStorage.removeItem(CHAVE_USER_ID)
  senhaTemporaria = null
}
