/**
 * Formatadores portados de legacy/js/utils/formatters.js — a lógica já estava
 * certa e testada em produção; só ganhou tipo e testes.
 */

const TRACO = '—'

/** Forma singular ou plural conforme a quantidade — mesmo padrão repetido nos contadores de lista. */
export function plural(quantidade: number, singular: string, plural: string): string {
  return quantidade === 1 ? singular : plural
}

/** CPF (11 dígitos) ou CNPJ (14). Devolve o original se não for nenhum dos dois. */
export function formatarDocumento(doc: string | null | undefined): string {
  if (!doc) return TRACO
  const digitos = doc.replaceAll(/\D/g, '')
  if (digitos.length === 11) {
    return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
  }
  if (digitos.length === 14) {
    return digitos.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')
  }
  return doc
}

/** Telefone brasileiro, com ou sem DDD. Descarta o prefixo 55 do WhatsApp. */
export function formatarTelefone(telefone: string | null | undefined): string {
  if (!telefone) return TRACO
  let digitos = telefone.replaceAll(/\D/g, '')

  if (digitos.length > 11 && digitos.startsWith('55')) {
    digitos = digitos.slice(2)
  }

  if (digitos.length === 11) return digitos.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
  if (digitos.length === 10) return digitos.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3')
  if (digitos.length === 9) return digitos.replace(/(\d{5})(\d{4})/, '$1-$2')
  if (digitos.length === 8) return digitos.replace(/(\d{4})(\d{4})/, '$1-$2')

  return telefone
}

/** Área em hectares, no padrão brasileiro. */
export function formatarArea(hectares: number | null | undefined): string {
  if (hectares == null) return TRACO
  return `${hectares.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} ha`
}

/** Data ISO (YYYY-MM-DD) para o formato brasileiro. Split em vez de Date — sem fuso a tratar. */
export function formatarData(data: string | null | undefined): string {
  if (!data) return TRACO
  const partes = data.split('-')
  if (partes.length !== 3) return data
  return `${partes[2]}/${partes[1]}/${partes[0]}`
}

/** Dia da previsão: "seg., 17/11". Monta a data local, sem passar pelo fuso. */
export function formatarDiaCurto(data: string | null | undefined): string {
  if (!data) return TRACO
  const partes = data.split('-').map(Number)
  if (partes.length !== 3 || partes.some(Number.isNaN)) return data
  const [ano, mes, dia] = partes as [number, number, number]
  const semana = new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR', {
    weekday: 'short',
  })
  return `${semana}, ${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}`
}

/** Hora local (HH:mm) de um instante ISO; traço quando não dá para ler. */
export function formatarHora(instante: string | null | undefined): string {
  if (!instante) return TRACO
  const data = new Date(instante)
  if (Number.isNaN(data.getTime())) return TRACO
  return data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

/** Medida do clima em pt-BR, até uma casa; null vira traço. */
export function formatarMedida(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return TRACO
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
}

/** LocalDateTime do backend (sem timezone) → dd/mm/aaaa hh:mm. */
export function formatarDataHora(dataHora: string | null | undefined): string {
  if (!dataHora) return TRACO
  const data = new Date(dataHora)
  if (Number.isNaN(data.getTime())) return TRACO
  return data.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Decimal em pt-BR preservando a escala que o backend decidiu: "3.00" vira
 * "3,00" e não "3". A escala da dose é informação agronômica, não enfeite.
 */
/**
 * Reimpõe a escala que o JSON perde: o backend devolve BigDecimal com casas
 * fixas ("4.0"), mas como número JSON isso chega como 4. Devolve texto pronto
 * para `formatarDecimal`, ou null quando não há valor.
 */
export function fixarCasas(
  valor: string | number | null | undefined,
  casas: number,
): string | null {
  if (valor === null || valor === undefined || valor === '') return null
  const numero = Number(valor)
  return Number.isNaN(numero) ? null : numero.toFixed(casas)
}

export function formatarDecimal(valor: string | number | null | undefined): string {
  if (valor === null || valor === undefined || valor === '') return '—'
  const texto = String(valor)
  const casas = texto.split('.')[1]?.length ?? 0
  const numero = Number(texto)
  if (Number.isNaN(numero)) return '—'
  return numero.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  })
}

export type LeituraDecimal =
  | { readonly tipo: 'vazio' }
  | { readonly tipo: 'numero'; readonly valor: number }
  | { readonly tipo: 'invalido' }

/**
 * Um sinal opcional, ao menos um dígito e no máximo UM separador decimal, vírgula
 * ou ponto. O separador só entra junto dos dígitos depois dele: com `\d*[.,]?\d*`
 * o motor testava cada divisão dos dígitos entre os dois `\d*` e o tempo crescia
 * ao quadrado do tamanho (hotspot S5852 do SonarQube).
 */
const DECIMAL_DIGITADO = /^-?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/

/**
 * Lê o número como o agrônomo digita, copiando do laudo: vírgula decimal, ou
 * ponto (teclado de celular em inglês). Nunca os dois: "1.200,5" seria milhar
 * para uns e 1,2 para outros, e a leitura errada multiplica a área por mil. O
 * campo usa type="text" com inputMode="decimal" porque o type="number" recusa a
 * vírgula conforme o idioma do navegador.
 *
 * Em branco é "vazio", nunca zero: o backend distingue "não informado" de zero
 * (sem alumínio não há m%, em vez de m% igual a zero).
 */
export function lerDecimal(texto: string): LeituraDecimal {
  const limpo = texto.trim()
  if (limpo === '') return { tipo: 'vazio' }
  if (!DECIMAL_DIGITADO.test(limpo)) return { tipo: 'invalido' }
  return { tipo: 'numero', valor: Number(limpo.replace(',', '.')) }
}
