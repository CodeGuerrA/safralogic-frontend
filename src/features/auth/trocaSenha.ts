/**
 * Chave de sessão que carrega o `userId` do login com senha temporária (428)
 * até a tela de definir senha — mesma chave do sistema anterior, para não
 * quebrar quem já tivesse alguma automação apontando pra ela.
 */
const CHAVE_USER_ID = 'safraLogic_set_password_userId'

export function guardarUserIdTrocaSenha(userId: string) {
  sessionStorage.setItem(CHAVE_USER_ID, userId)
}

export function obterUserIdTrocaSenha() {
  return sessionStorage.getItem(CHAVE_USER_ID)
}

export function limparUserIdTrocaSenha() {
  sessionStorage.removeItem(CHAVE_USER_ID)
}
