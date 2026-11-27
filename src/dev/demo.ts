/**
 * MODO DEMO — temporário, só para desenvolvimento.
 *
 * Enquanto o backend não está acessível, isto permite navegar o sistema
 * inteiro com dados de exemplo: intercepta o fetch da API e cria uma sessão
 * local. Serve para revisar tela por tela sem depender do Spring de pé.
 *
 * Como usar: abrir com `?demo=1` (ex.: http://localhost:5173/login?demo=1).
 * Fica ligado até `?demo=0`.
 *
 * NÃO VAI PARA PRODUÇÃO: o módulo inteiro só é importado sob
 * `import.meta.env.DEV`, então o bundle de produção nem o inclui.
 * Some do repositório quando o backend estiver disponível.
 */

const CHAVE = 'safraLogic_modo_demo'

/** TextEncoder em vez de escape/unescape (depreciados) pra virar base64 UTF-8-safe. */
function base64url(objeto: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(objeto))
  const binario = Array.from(bytes, (b) => String.fromCodePoint(b)).join('')
  return btoa(binario).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

/** JWT sem assinatura válida — só o payload importa, o backend não vê isto. */
function sessaoFalsa() {
  const payload = {
    name: 'Guilherme Rubatto',
    email: 'rubatto@safralogic.dev',
    preferred_username: 'grubatto',
    sub: 'demo-1',
    exp: Math.floor(Date.now() / 1000) + 86_400,
    realm_access: { roles: ['AGRONOMO', 'offline_access'] },
  }
  return `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url(payload)}.demo`
}

const produtores = [
  {
    id: 1,
    name: 'João Batista Moreira',
    document: '12345678901',
    whatsapp: '5562987654321',
    email: 'joao.moreira@fazenda.com.br',
  },
  {
    id: 2,
    name: 'Agropecuária Santa Clara Ltda',
    document: '12345678000199',
    whatsapp: '5562991234567',
    email: 'contato@santaclara.agr.br',
  },
  {
    id: 3,
    name: 'Maria Aparecida Nunes',
    document: '98765432100',
    whatsapp: '5564998877665',
    email: '',
  },
  {
    id: 4,
    name: 'Carlos Eduardo Prado',
    document: '45678912300',
    whatsapp: '5562993456789',
    email: 'ce.prado@gmail.com',
  },
  {
    id: 5,
    name: 'Fazendas Alvorada S/A',
    document: '98765432000155',
    whatsapp: '5562987001122',
    email: 'adm@alvorada.com.br',
  },
  {
    id: 6,
    name: 'Sebastião Ferreira Lima',
    document: '32165498700',
    whatsapp: '5561995556644',
    email: 'tiao.lima@hotmail.com',
  },
  {
    id: 7,
    name: 'Rural Boa Esperança ME',
    document: '11222333000144',
    whatsapp: '5562988112233',
    email: 'boaesperanca@rural.br',
  },
  {
    id: 8,
    name: 'Ana Paula Rezende',
    document: '78945612300',
    whatsapp: '5562994443322',
    email: 'anapaula.rez@outlook.com',
  },
  {
    id: 9,
    name: 'Irmãos Camargo Agrícola',
    document: '55666777000188',
    whatsapp: '5564991110000',
    email: 'camargo@agricola.com',
  },
  {
    id: 10,
    name: 'Roberto Nogueira Filho',
    document: '15975348600',
    whatsapp: '5562996667788',
    email: '',
  },
  {
    id: 11,
    name: 'Vale Verde Agronegócios',
    document: '22333444000122',
    whatsapp: '5562990001122',
    email: 'valeverde@agro.br',
  },
  {
    id: 12,
    name: 'Luiz Henrique Barbosa',
    document: '85274196300',
    whatsapp: '5562997778899',
    email: 'lh.barbosa@terra.com.br',
  },
]

/* Campos conforme FarmResponse do backend: city, state e fieldCount inclusos. */
const fazendas = [
  {
    id: 10,
    producerId: 1,
    name: 'Fazenda Boa Vista',
    city: 'Rio Verde',
    state: 'GO',
    fieldCount: 2,
  },
  {
    id: 11,
    producerId: 1,
    name: 'Sítio Recanto',
    city: 'Rio Verde',
    state: 'GO',
    fieldCount: 0,
  },
  {
    id: 12,
    producerId: 2,
    name: 'Santa Clara I',
    city: 'Jataí',
    state: 'GO',
    fieldCount: 2,
  },
  {
    id: 13,
    producerId: 2,
    name: 'Santa Clara II',
    city: 'Jataí',
    state: 'GO',
    fieldCount: 0,
  },
  {
    id: 14,
    producerId: 2,
    name: 'Santa Clara III',
    city: 'Mineiros',
    state: 'GO',
    fieldCount: 0,
  },
  {
    id: 15,
    producerId: 3,
    name: 'Fazenda Nunes',
    city: 'Cristalina',
    state: 'GO',
    fieldCount: 0,
  },
  {
    id: 16,
    producerId: 4,
    name: 'Chácara do Prado',
    city: 'Silvânia',
    state: 'GO',
    fieldCount: 0,
  },
  {
    id: 17,
    producerId: 5,
    name: 'Alvorada Norte',
    city: 'Luís Eduardo Magalhães',
    state: 'BA',
    fieldCount: 2,
  },
  {
    id: 18,
    producerId: 5,
    name: 'Alvorada Sul',
    city: 'Barreiras',
    state: 'BA',
    fieldCount: 0,
  },
  {
    id: 19,
    producerId: 6,
    name: 'Sítio São Sebastião',
    city: 'Formosa',
    state: 'GO',
    fieldCount: 0,
  },
  {
    id: 20,
    producerId: 7,
    name: 'Boa Esperança',
    city: 'Sorriso',
    state: 'MT',
    fieldCount: 1,
  },
  {
    id: 21,
    producerId: 9,
    name: 'Camargo Gleba A',
    city: 'Sinop',
    state: 'MT',
    fieldCount: 0,
  },
]

const talhoes = [
  {
    id: 100,
    farmId: 10,
    identification: 'Talhão 12 — Soja',
    area: 148.5,
    currentCrop: 'Soja',
    soilType: 'Latossolo',
    latitude: -13.452134 as number | null,
    longitude: -56.089201 as number | null,
  },
  {
    id: 101,
    farmId: 10,
    identification: 'Talhão 13 — Milho',
    area: 92,
    currentCrop: 'Milho',
    soilType: 'Latossolo',
  },
  {
    id: 102,
    farmId: 12,
    identification: 'Gleba Norte',
    area: 310.75,
    currentCrop: 'Soja',
    soilType: 'Argiloso',
  },
  {
    id: 103,
    farmId: 12,
    identification: 'Gleba Sul',
    area: 275.2,
    currentCrop: 'Algodão',
    soilType: 'Argiloso',
  },
  {
    id: 104,
    farmId: 17,
    identification: 'Pivô 1',
    area: 98.4,
    currentCrop: 'Feijão',
    soilType: 'Arenoso',
  },
  {
    id: 105,
    farmId: 17,
    identification: 'Pivô 2',
    area: 98.4,
    currentCrop: 'Milho',
    soilType: 'Arenoso',
  },
  {
    id: 106,
    farmId: 20,
    identification: 'Sequeiro Leste',
    area: 64.9,
    currentCrop: 'Sorgo',
    soilType: 'Cambissolo',
  },
]

const ciclos = [
  {
    id: 900,
    fieldId: 100,
    name: 'Safra Soja 2025/26',
    culture: 'Soja',
    startDate: '2025-10-01',
    endDate: null as string | null,
    status: 'ACTIVE',
    harvestedBags: null as number | null,
    harvestedAreaHectares: null as number | null,
    salePricePerBag: null as number | null,
  },
  {
    id: 901,
    fieldId: 100,
    name: 'Safra Milho 2024/25 safrinha',
    culture: 'Milho',
    startDate: '2024-10-01',
    endDate: '2025-03-01' as string | null,
    status: 'COMPLETED',
    harvestedBags: 9100 as number | null,
    harvestedAreaHectares: null as number | null,
    salePricePerBag: 118.5 as number | null,
  },
]

/** Custo somado das operações de cada safra (o backend soma o custo de cada operação). */
const CUSTO_DEMO: Record<number, { total: number; semCusto: number }> = {
  900: { total: 62300, semCusto: 2 },
  901: { total: 98400, semCusto: 0 },
}

const arredondar = (n: number) => Math.round(n * 100) / 100

/** Resultado da safra como o backend calcula: tudo null quando falta a base de cálculo. */
function resultadoDemo(ciclo: (typeof ciclos)[number]) {
  const talhao = talhoes.find((t) => t.id === ciclo.fieldId)
  const custo = CUSTO_DEMO[ciclo.id]
  const area = ciclo.harvestedAreaHectares ?? talhao?.area ?? null
  const sacas = ciclo.harvestedBags
  const preco = ciclo.salePricePerBag
  const total = custo?.total ?? null
  const porHa = total !== null && area ? arredondar(total / area) : null
  const receita = sacas !== null && preco !== null ? arredondar(sacas * preco) : null
  const lucro = receita !== null && total !== null ? arredondar(receita - total) : null
  return {
    cycleId: ciclo.id,
    name: ciclo.name,
    culture: ciclo.culture,
    startDate: ciclo.startDate,
    endDate: ciclo.endDate,
    status: ciclo.status,
    totalCost: total,
    operationsWithoutCost: custo?.semCusto ?? 0,
    areaHectares: area,
    harvestedBags: sacas,
    salePricePerBag: preco,
    costPerHectare: porHa,
    productivityBagsPerHectare: sacas !== null && area ? arredondar(sacas / area) : null,
    costPerBag: sacas && total !== null ? arredondar(total / sacas) : null,
    grossRevenue: receita,
    operationalProfit: lucro,
    profitabilityPercent: lucro !== null && total ? arredondar((lucro / total) * 100) : null,
    breakEvenBagsPerHectare: porHa !== null && preco ? arredondar(porHa / preco) : null,
  }
}

const analisesSolo: {
  id: number
  fieldId: number
  fileName: string
  objectKey: string
  createdAt: string
  extractionStatus?: string
  labName?: string
  reviewedAt?: string
}[] = [
  /*
   * Laudo de exemplo já lido pela IA, para a tela de revisão (EXT-08) ter o que mostrar
   * no modo demo: sem ele "revisar laudo" só aparecia como "não encontrado".
   */
  {
    id: 1,
    fieldId: 100,
    fileName: 'laudo-talhao-12-safra-2025.pdf',
    objectKey: 'demo/100/1-laudo-talhao-12-safra-2025.pdf',
    createdAt: '2026-09-28T10:15:00',
    extractionStatus: 'EXTRACTED',
    labName: 'Laboratório Solo Cerrado',
  },
]

/** Camadas lidas do laudo de exemplo; a 20–40 cm diverge, para a revisão mostrar "Atenção". */
const camadasDoLaudo: Record<string, unknown>[] = [
  {
    id: 11,
    rowIndex: 0,
    depthFromCm: 0,
    depthToCm: 20,
    calcium: 2.5,
    magnesium: 1.2,
    potassium: 0.3,
    aluminum: 0.1,
    potentialAcidity: 4.2,
    clayPercent: 45,
    phWater: 5.4,
    organicMatter: 2.8,
    organicMatterUnit: 'PERCENT',
    phosphorus: 12,
    phosphorusMethod: 'MEHLICH_1',
    pageNumber: 1,
    sourceRowLabel: '0-20 cm',
    consistencyStatus: 'OK',
    outOfRangeValues: [],
    editedFields: [],
  },
  {
    id: 12,
    rowIndex: 1,
    depthFromCm: 20,
    depthToCm: 40,
    calcium: 1.1,
    magnesium: 0.5,
    potassium: 0.12,
    aluminum: 0.4,
    potentialAcidity: 5.1,
    clayPercent: 52,
    phWater: 5,
    organicMatter: 1.6,
    organicMatterUnit: 'PERCENT',
    phosphorus: 4,
    phosphorusMethod: 'MEHLICH_1',
    pageNumber: 1,
    sourceRowLabel: '20-40 cm',
    consistencyStatus: 'DIVERGENT',
    maxDivergencePct: 18,
    outOfRangeValues: [],
    editedFields: [],
  },
]

/**
 * Classes da camada para o modo demo. Faixas simplificadas no formato do manual do
 * Cerrado: servem para a tela ter o que mostrar, não como recomendação agronômica.
 */
function interpretacaoDeExemplo(camada: Record<string, unknown>) {
  const n = (campo: string) => Number(camada[campo] ?? 0)
  const sb = n('calcium') + n('magnesium') + n('potassium')
  const v = (sb / (sb + n('potentialAcidity'))) * 100
  const m = (n('aluminum') / (sb + n('aluminum'))) * 100
  const classe = (
    attribute: string,
    label: string,
    value: number,
    unitSymbol: string,
    limites: number[],
    scale: string[],
  ) => {
    const position = limites.filter((limite) => value >= limite).length + 1
    return {
      attribute,
      label,
      status: 'AVAILABLE',
      value: Math.round(value * 100) / 100,
      unitSymbol,
      className: scale[position - 1],
      position,
      scale,
      source: 'Faixas de exemplo do modo demo',
      assumptions: [],
    }
  }
  return {
    region: 'CERRADO',
    manual: 'Cerrado: correção do solo e adubação (Embrapa), faixas simplificadas do modo demo',
    attributes: [
      classe('CALCIUM', 'Cálcio (Ca)', n('calcium'), 'cmolc/dm³', [1.5, 7], ['Baixo', 'Adequado', 'Alto']),
      classe('MAGNESIUM', 'Magnésio (Mg)', n('magnesium'), 'cmolc/dm³', [0.5, 2], ['Baixo', 'Adequado', 'Alto']),
      classe('POTASSIUM', 'Potássio (K)', n('potassium'), 'cmolc/dm³', [0.1, 0.2, 0.4], ['Baixo', 'Médio', 'Adequado', 'Alto']),
      classe('BASE_SATURATION', 'Saturação por bases (V%)', v, '%', [20, 35, 60], ['Baixa', 'Média', 'Adequada', 'Alta']),
      classe('ALUMINUM_SATURATION', 'Saturação por alumínio (m%)', m, '%', [15, 30], ['Baixa', 'Média', 'Alta']),
    ],
  }
}

/** PDF de uma página, montado aqui mesmo, para o visor da revisão ter o que abrir. */
function pdfDeExemplo(): Blob {
  const linhas = [
    'Laudo de analise de solo (exemplo do modo demo)',
    'Talhao 12 - Fazenda Boa Vista - Laboratorio Solo Cerrado',
    '0-20 cm: Ca 2,5  Mg 1,2  K 0,30  Al 0,1  H+Al 4,2 cmolc/dm3  Argila 45%',
    '20-40 cm: Ca 1,1  Mg 0,5  K 0,12  Al 0,4  H+Al 5,1 cmolc/dm3  Argila 52%',
  ]
  const texto = linhas
    .map((linha, i) => `BT /F1 12 Tf 50 ${760 - i * 22} Td (${linha}) Tj ET`)
    .join('\n')
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${texto.length} >>\nstream\n${texto}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let pdf = '%PDF-1.4\n'
  const posicoes: number[] = []
  objetos.forEach((corpo, i) => {
    posicoes.push(pdf.length)
    pdf += `${i + 1} 0 obj\n${corpo}\nendobj\n`
  })
  const inicioXref = pdf.length
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`
  pdf += posicoes.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF`
  return new Blob([pdf], { type: 'application/pdf' })
}

/** Guarda o PDF de verdade que o usuário enviou, pra download/preview redondos no modo demo. */
const arquivosAnaliseSolo = new Map<string, Blob>([
  ['demo/100/1-laudo-talhao-12-safra-2025.pdf', pdfDeExemplo()],
])

function dataRelativa(dias: number) {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  return d.toISOString().slice(0, 10)
}

function dataHoraRelativa(dias: number) {
  return new Date(Date.now() + dias * 86_400_000).toISOString()
}

const operacoes: {
  id: number
  fieldId: number
  cycleId?: string | null
  type: string
  status: string
  date: string
  time: string
}[] = [
  {
    id: 920,
    fieldId: 100,
    cycleId: '901',
    type: 'PLANTING',
    status: 'COMPLETED',
    date: '2024-10-08',
    time: '06:30:00',
  },
  {
    id: 921,
    fieldId: 100,
    cycleId: '901',
    type: 'HARVESTING',
    status: 'COMPLETED',
    date: '2025-02-24',
    time: '07:10:00',
  },
  {
    id: 900,
    fieldId: 100,
    type: 'PLANTING',
    status: 'COMPLETED',
    date: dataRelativa(-12),
    time: '06:30:00',
  },
  {
    id: 901,
    fieldId: 102,
    type: 'SPRAYING',
    status: 'COMPLETED',
    date: dataRelativa(-8),
    time: '05:45:00',
  },
  {
    id: 902,
    fieldId: 101,
    type: 'FERTILIZING',
    status: 'PENDING',
    date: dataRelativa(-2),
    time: '07:00:00',
  },
  {
    id: 903,
    fieldId: 100,
    type: 'SPRAYING',
    status: 'PENDING',
    date: dataRelativa(0),
    time: '06:00:00',
  },
  {
    id: 904,
    fieldId: 103,
    type: 'PLANTING',
    status: 'PENDING',
    date: dataRelativa(1),
    time: '06:15:00',
  },
  {
    id: 905,
    fieldId: 104,
    type: 'LIMING',
    status: 'PENDING',
    date: dataRelativa(3),
    time: '08:00:00',
  },
  {
    id: 906,
    fieldId: 102,
    type: 'HARVESTING',
    status: 'PENDING',
    date: dataRelativa(6),
    time: '07:30:00',
  },
  {
    id: 907,
    fieldId: 105,
    type: 'FERTILIZING',
    status: 'PENDING',
    date: dataRelativa(9),
    time: '06:45:00',
  },
  {
    id: 908,
    fieldId: 106,
    type: 'SPRAYING',
    status: 'PENDING',
    date: dataRelativa(11),
    time: '05:30:00',
  },
  {
    id: 909,
    fieldId: 100,
    type: 'HARVESTING',
    status: 'PENDING',
    date: dataRelativa(15),
    time: '07:00:00',
  },
]

const bibliotecaAgricola = [
  { id: 1, name: 'Ferrugem Asiática', type: 'DISEASE' },
  { id: 2, name: 'Lagarta-do-cartucho', type: 'PEST' },
  { id: 3, name: 'Percevejo-marrom', type: 'PEST' },
  { id: 4, name: 'Mancha-alvo', type: 'DISEASE' },
  { id: 5, name: 'Deficiência de Potássio', type: 'DEFICIENCY' },
  { id: 6, name: 'Deficiência de Nitrogênio', type: 'DEFICIENCY' },
  { id: 7, name: 'Nematoide de cisto', type: 'PEST' },
  { id: 8, name: 'Mofo-branco', type: 'DISEASE' },
  { id: 9, name: 'Lagarta-falsa-medideira', type: 'PEST' },
  { id: 10, name: 'Deficiência de Boro', type: 'DEFICIENCY' },
]

const relatorios = [
  {
    id: 1,
    farmId: 10,
    fieldId: 100,
    cycleId: 900,
    type: 'visit',
    observation: null as string | null,
    useAi: false,
    fileName: 'relatorio-visita-talhao-12-2026-08-10.pdf',
    generatedByName: 'Guilherme Rubatto',
    createdAt: dataHoraRelativa(-8),
    status: 'READY',
    failureCode: null as string | null,
  },
  {
    id: 2,
    farmId: 10,
    fieldId: 100,
    cycleId: null as number | null,
    type: 'management',
    observation: null as string | null,
    useAi: true,
    fileName: 'relatorio-manejo-talhao-12-2026-08-02.pdf',
    generatedByName: 'Guilherme Rubatto',
    createdAt: dataHoraRelativa(-16),
    status: 'READY',
    failureCode: null as string | null,
  },
  // Um pedido que falhou com a fila cheia: mostra o motivo escrito e o "Pedir de novo".
  {
    id: 3,
    farmId: 10,
    fieldId: 100,
    cycleId: null as number | null,
    type: 'full-season',
    observation: null as string | null,
    useAi: false,
    fileName: 'relatorio-safra-talhao-12-2026-07-25.pdf',
    generatedByName: 'Guilherme Rubatto',
    createdAt: dataHoraRelativa(-24),
    status: 'FAILED',
    failureCode: 'SYSTEM_BUSY' as string | null,
  },
]

/** Como no backend (202): o pedido nasce em geração e fica pronto alguns segundos depois. */
const DEMORA_DA_GERACAO_MS = 3000
const prontoEm = new Map<number, number>()

function comSituacaoAtual(relatorio: (typeof relatorios)[number]) {
  const quando = prontoEm.get(relatorio.id)
  if (quando !== undefined && Date.now() >= quando) {
    relatorio.status = 'READY'
    prontoEm.delete(relatorio.id)
  }
  return relatorio
}

/** PDF mínimo válido — só pra exercitar de verdade o pipeline blob → iframe do preview, sem backend nenhum por trás. */
const PDF_FALSO = new TextEncoder().encode(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 150]/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>endobj\n4 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\n5 0 obj<</Length 62>>stream\nBT /F1 16 Tf 20 100 Td (Relatorio SafraLogic - modo demo) Tj ET\nendstream endobj\ntrailer<</Size 6/Root 1 0 R>>\n%%EOF',
)

/** Casa {name, nivel} do payload com o catálogo pelo nome — mesma resolução do backend real. */
function resolverDiagnosticItems(entrada: unknown) {
  if (!Array.isArray(entrada)) return []
  return entrada
    .map((item) => {
      const dados = item as { name?: string; nivel?: string }
      const encontrado = bibliotecaAgricola.find(
        (b) => b.name.toLowerCase() === (dados.name ?? '').toLowerCase(),
      )
      if (!encontrado) return null
      return { id: encontrado.id, name: encontrado.name, type: encontrado.type, nivel: dados.nivel ?? 'LEVE' }
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
}

const visitas = [
  {
    id: 790,
    fieldId: 100,
    cycleId: 901 as number | null,
    title: 'Visita de pré-colheita',
    date: '2025-02-10',
    horaInicio: '08:00:00',
    dataFim: '2025-02-10' as string | null,
    horaFim: '09:30:00' as string | null,
    diagnostico: 'Maturação uniforme; umidade dos grãos dentro do esperado.',
    atividades: 'Amostragem de umidade em 6 pontos.',
    proximasEtapas: 'Liberar a colheita.',
    fotos: [] as string[],
    status: 'FINALIZED',
    diagnosticItems: [] as { id: number; name: string; type: string; nivel: string }[],
    createdAt: '2025-02-10T08:00:00',
    updatedAt: '2025-02-10T09:30:00',
  },
  {
    id: 800,
    fieldId: 100,
    cycleId: 900 as number | null,
    title: 'Monitoramento de pragas — V4',
    date: dataRelativa(-5),
    horaInicio: '07:15:00',
    dataFim: dataRelativa(-5),
    horaFim: '08:40:00',
    diagnostico: 'Presença moderada de lagarta-do-cartucho nas bordas do talhão.',
    atividades: 'Amostragem em 5 pontos, contagem de lagartas por planta.',
    proximasEtapas: 'Reavaliar em 7 dias; considerar pulverização se atingir o limiar.',
    fotos: [] as string[],
    status: 'FINALIZED',
    diagnosticItems: [{ id: 2, name: 'Lagarta-do-cartucho', type: 'PEST', nivel: 'MODERADO' }],
    createdAt: dataHoraRelativa(-5),
    updatedAt: dataHoraRelativa(-5),
  },
  {
    id: 801,
    fieldId: 100,
    cycleId: 900 as number | null,
    title: 'Visita de rotina',
    date: dataRelativa(0),
    horaInicio: '06:50:00',
    dataFim: null as string | null,
    horaFim: null as string | null,
    diagnostico: '',
    atividades: 'Inspeção geral do estande e das bordas do talhão.',
    proximasEtapas: '',
    fotos: [] as string[],
    status: 'OPEN',
    diagnosticItems: [] as { id: number; name: string; type: string; nivel: string }[],
    createdAt: dataHoraRelativa(0),
    updatedAt: dataHoraRelativa(0),
  },
]

/** Guarda os arquivos de foto enviados, pra preview/download redondos no modo demo. */
const arquivosFotoVisita = new Map<string, Blob>()

function resposta(corpo: unknown, status = 200) {
  return new Response(corpo === undefined ? null : JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function proximoId(lista: { id: number }[]) {
  return lista.reduce((max, item) => Math.max(max, item.id), 0) + 1
}

/** CreateProducerRequest/UpdateProducerRequest mandam cpf XOR cnpj; ProducerResponse devolve `document` só. */
function documentoDoPayload(corpo: { cpf?: string; cnpj?: string }) {
  return corpo.cpf || corpo.cnpj || ''
}

/** `corpo` é `Record<string, unknown>` — String(valor) de algo não-string stringificaria como '[object Object]'. */
function strOu(valor: unknown, alvo: string): string {
  return typeof valor === 'string' ? valor : alvo
}

/** Contexto repassado pra cada handler de recurso — tudo que se precisa saber sobre a requisição interceptada. */
interface ContextoRequisicao {
  url: string
  metodo: string
  corpo: Record<string, unknown>
  /** Já vem tipado e checado — nenhum handler precisa (nem deve) fazer `as FormData` de novo. */
  formData: FormData | null
  signal: AbortSignal | null | undefined
}

type HandlerRecurso = (ctx: ContextoRequisicao) => Response | undefined

/** Troca de e-mail pedida e ainda não confirmada, só na memória do modo demo. */
let trocaDeEmailDemo: {
  pendingEmail: string
  expiresAt: string
  newAddressConfirmed: boolean
  currentAddressConfirmed: boolean
} | null = null

function tratarAuth({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  if (url.includes('/auth/login')) {
    // Usuário "temporario" simula senha temporária (428), pra dar pra testar
    // o fluxo de definir-senha sem mexer no login normal (qualquer usuário/senha).
    if (corpo.username === 'temporario') {
      return resposta(
        { isSuccess: false, isPasswordChangeRequired: true, userId: 'demo-troca-senha' },
        428,
      )
    }
    return resposta({ accessToken: sessaoFalsa(), refreshToken: 'demo-refresh' })
  }

  if (url.includes('/auth/forgot-password') || url.includes('/auth/reset-password')) {
    return resposta(undefined, 200)
  }

  if (/\/users\/[^/]+\/set-password$/.exec(url)) {
    return resposta(undefined, 204)
  }

  /* Troca de e-mail em duas etapas: o pedido só guarda o e-mail novo; a senha "errada" simula a recusa. */
  if (/\/users\/[^/]+\/email-change$/.exec(url)) {
    if (metodo === 'POST') {
      if (corpo.currentPassword === 'errada') {
        return resposta(
          { messages: ['A senha informada não confere.'], code: 'EMAIL_CHANGE_WRONG_PASSWORD' },
          400,
        )
      }
      trocaDeEmailDemo = {
        pendingEmail: strOu(corpo.newEmail, ''),
        expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
        newAddressConfirmed: false,
        currentAddressConfirmed: false,
      }
      return resposta(trocaDeEmailDemo, 202)
    }
    if (metodo === 'DELETE') {
      trocaDeEmailDemo = null
      return resposta(undefined, 204)
    }
    return trocaDeEmailDemo ? resposta(trocaDeEmailDemo) : resposta(undefined, 204)
  }

  if (/\/users\/email-change\/cancel$/.exec(url) && metodo === 'POST') {
    return resposta(undefined, 204)
  }
  if (/\/users\/email-change\/confirm$/.exec(url) && metodo === 'POST') {
    return resposta({ status: 'COMPLETED', sessionsEnded: true })
  }

  /* Senha "errada" (literal) simula a validação de currentPassword do backend — pra testar o erro sem precisar de backend de verdade. */
  if (/\/users\/[^/]+\/password$/.exec(url) && metodo === 'PATCH') {
    if (corpo.currentPassword === 'errada') {
      return resposta({ messages: ['Senha atual incorreta.'] }, 400)
    }
    return resposta(undefined, 204)
  }

  return undefined
}

function tratarProdutores({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  const idProdutor = /\/producers\/(\d+)/.exec(url)?.[1]
  if (idProdutor) {
    const id = Number(idProdutor)
    const alvo = produtores.find((p) => p.id === id)
    if (metodo === 'PUT' && alvo) {
      Object.assign(alvo, {
        name: strOu(corpo.name, alvo.name),
        email: strOu(corpo.email, alvo.email),
        whatsapp: strOu(corpo.whatsapp, ''),
        document: documentoDoPayload(corpo),
      })
      return resposta(alvo)
    }
    if (metodo === 'DELETE') {
      const indice = produtores.findIndex((p) => p.id === id)
      if (indice >= 0) produtores.splice(indice, 1)
      return resposta(undefined, 204)
    }
  }
  if (url.includes('/producers') && metodo === 'POST') {
    const novo = {
      id: proximoId(produtores),
      name: strOu(corpo.name, ''),
      email: strOu(corpo.email, ''),
      whatsapp: strOu(corpo.whatsapp, ''),
      document: documentoDoPayload(corpo),
    }
    produtores.push(novo)
    return resposta(novo, 201)
  }
  if (url.includes('/producers')) return resposta(produtores)
  return undefined
}

function tratarFazendas({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  const idFazenda = /\/farms\/(\d+)/.exec(url)?.[1]
  if (idFazenda) {
    const id = Number(idFazenda)
    const alvo = fazendas.find((f) => f.id === id)
    if (metodo === 'PUT' && alvo) {
      Object.assign(alvo, {
        name: strOu(corpo.name, alvo.name),
        city: strOu(corpo.city, alvo.city),
        state: strOu(corpo.state, alvo.state),
      })
      return resposta(alvo)
    }
    if (metodo === 'PATCH' && url.endsWith('/location') && alvo) {
      Object.assign(alvo, {
        latitude: Number(corpo.latitude),
        longitude: Number(corpo.longitude),
      })
      return resposta(alvo)
    }
    if (metodo === 'DELETE') {
      const indice = fazendas.findIndex((f) => f.id === id)
      if (indice >= 0) fazendas.splice(indice, 1)
      return resposta(undefined, 204)
    }
  }
  if (url.includes('/farms') && metodo === 'POST') {
    const novo = {
      id: proximoId(fazendas),
      producerId: Number(corpo.producerId),
      name: strOu(corpo.name, ''),
      city: strOu(corpo.city, ''),
      state: strOu(corpo.state, ''),
      fieldCount: 0,
    }
    fazendas.push(novo)
    return resposta(novo, 201)
  }
  if (url.includes('/farms')) return resposta(fazendas)
  return undefined
}

// Ciclos — rotas mais específicas primeiro, senão colidem com /fields.
function tratarCiclos({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  const idCicloFinalize = /\/cycles\/(\d+)\/finalize$/.exec(url)?.[1]
  if (idCicloFinalize && metodo === 'PUT') {
    const alvo = ciclos.find((c) => c.id === Number(idCicloFinalize))
    if (alvo) {
      alvo.status = 'COMPLETED'
      alvo.endDate = new Date().toISOString().slice(0, 10)
    }
    return resposta(alvo)
  }
  const idColheita = /\/cycles\/(\d+)\/harvest$/.exec(url)?.[1]
  if (idColheita && metodo === 'PUT') {
    const alvo = ciclos.find((c) => c.id === Number(idColheita))
    if (!alvo) return resposta({ status: 404, messages: ['Safra não encontrada'] }, 404)
    const talhao = talhoes.find((t) => t.id === alvo.fieldId)
    const area = typeof corpo.harvestedAreaHectares === 'number' ? corpo.harvestedAreaHectares : null
    if (area !== null && talhao && area > talhao.area) {
      return resposta(
        {
          status: 400,
          code: 'CYCLE_HARVEST_AREA_EXCEEDS_FIELD',
          messages: [`A área colhida não pode passar da área do talhão (${talhao.area} ha).`],
        },
        400,
      )
    }
    alvo.harvestedBags = Number(corpo.harvestedBags)
    alvo.harvestedAreaHectares = area
    alvo.salePricePerBag = typeof corpo.salePricePerBag === 'number' ? corpo.salePricePerBag : null
    return resposta(alvo)
  }
  const idResultado = /\/cycles\/(\d+)\/result$/.exec(url)?.[1]
  if (idResultado && metodo === 'GET') {
    const alvo = ciclos.find((c) => c.id === Number(idResultado))
    return alvo ? resposta(resultadoDemo(alvo)) : resposta({ status: 404, messages: ['Safra não encontrada'] }, 404)
  }
  const idDoTalhaoDosResultados = /\/fields\/(\d+)\/cycles\/results$/.exec(url)?.[1]
  if (idDoTalhaoDosResultados && metodo === 'GET') {
    return resposta(
      ciclos
        .filter((c) => c.fieldId === Number(idDoTalhaoDosResultados))
        .sort((a, b) => b.startDate.localeCompare(a.startDate))
        .map(resultadoDemo),
    )
  }
  const idOperacoesDaSafra = /\/cycles\/(\d+)\/operations(\?|$)/.exec(url)?.[1]
  if (idOperacoesDaSafra && metodo === 'GET') {
    return resposta(operacoes.filter((o) => String(o.cycleId) === idOperacoesDaSafra))
  }
  const idVisitasDaSafra = /\/cycles\/(\d+)\/visits(\?|$)/.exec(url)?.[1]
  if (idVisitasDaSafra && metodo === 'GET') {
    return resposta(visitas.filter((v) => String(v.cycleId) === idVisitasDaSafra))
  }
  const idTalhaoParaCiclos = /\/fields\/(\d+)\/cycles$/.exec(url)?.[1]
  if (idTalhaoParaCiclos) {
    const fieldId = Number(idTalhaoParaCiclos)
    if (metodo === 'POST') {
      const talhao = talhoes.find((t) => t.id === fieldId)
      const novo = {
        id: proximoId(ciclos),
        fieldId,
        name: `Safra ${talhao?.currentCrop ?? ''} ${new Date().getFullYear()}`.trim(),
        culture: talhao?.currentCrop ?? '',
        startDate: new Date().toISOString().slice(0, 10),
        endDate: null as string | null,
        status: 'ACTIVE',
        harvestedBags: null as number | null,
        harvestedAreaHectares: null as number | null,
        salePricePerBag: null as number | null,
      }
      ciclos.push(novo)
      return resposta(novo, 201)
    }
    return resposta(ciclos.filter((c) => c.fieldId === fieldId))
  }
  return undefined
}

// Análise de solo — igual ciclos, tem que vir antes do fallback genérico de
// /fields, senão "/fields/100/soil-analyses" cai lá e devolve talhões no
// lugar de análises (foi exatamente isso que aconteceu numa primeira versão
// desta função: bug real, pego só na verificação no navegador).
//
// Download do PDF não passa por resposta() (JSON): devolve o Blob de
// verdade que foi enviado, com o content-type certo.
function tratarPdfDoLaudo({ url }: ContextoRequisicao): Response | undefined {
  const objectKeyPdf = /\/soil-analyses\/pdf\/(.+)$/.exec(url)?.[1]
  if (!objectKeyPdf) return undefined
  const blob = arquivosAnaliseSolo.get(decodeURIComponent(objectKeyPdf))
  if (!blob) return new Response(null, { status: 404 })
  return new Response(blob, { status: 200, headers: { 'Content-Type': 'application/pdf' } })
}

function tratarInterpretacao({ url }: ContextoRequisicao): Response | undefined {
  if (url.includes('/soil-analyses/plausible-ranges')) return resposta([])
  const id = /\/soil-analyses\/\d+\/layers\/(\d+)\/interpretation$/.exec(url)?.[1]
  if (!id) return undefined
  const camada = camadasDoLaudo.find((c) => c.id === Number(id))
  return camada ? resposta(interpretacaoDeExemplo(camada)) : new Response(null, { status: 404 })
}

/** Revisão da camada (EXT-08): grava os valores e marca o laudo como revisado. */
function revisarCamadaDoLaudo(analiseId: number, camada: Record<string, unknown>, corpo: Record<string, unknown>) {
  const valores = (corpo.values ?? {}) as Record<string, string | null>
  for (const [campo, valor] of Object.entries(valores)) {
    camada[campo] = valor === null ? null : Number(valor)
  }
  camada.consistencyStatus = 'OK'
  const analise = analisesSolo.find((a) => a.id === analiseId)
  if (analise) {
    analise.extractionStatus = 'REVIEWED'
    analise.reviewedAt = new Date().toISOString()
  }
}

function tratarCamadas({ url, corpo }: ContextoRequisicao): Response | undefined {
  const revisao = /\/soil-analyses\/(\d+)\/layers\/(\d+)(\/field)?$/.exec(url)
  if (revisao) {
    const camada = camadasDoLaudo.find((c) => c.id === Number(revisao[2]))
    if (!camada) return new Response(null, { status: 404 })
    // /field liga a amostra a um talhão; sem ele, é a revisão dos valores.
    if (revisao[3]) Object.assign(camada, corpo)
    else revisarCamadaDoLaudo(Number(revisao[1]), camada, corpo)
    return resposta(camada)
  }
  const idDasCamadas = /\/soil-analyses\/(\d+)\/layers$/.exec(url)?.[1]
  if (!idDasCamadas) return undefined
  return resposta(Number(idDasCamadas) === 1 ? camadasDoLaudo : [])
}

function tratarLaudo({ url, metodo }: ContextoRequisicao): Response | undefined {
  const idAnalise = /\/soil-analyses\/(\d+)$/.exec(url)?.[1]
  if (!idAnalise) return undefined
  const id = Number(idAnalise)
  if (metodo === 'GET') {
    const analise = analisesSolo.find((a) => a.id === id)
    return analise ? resposta(analise) : resposta({ messages: ['Laudo não encontrado.'] }, 404)
  }
  if (metodo !== 'DELETE') return undefined
  const indice = analisesSolo.findIndex((a) => a.id === id)
  if (indice >= 0) {
    arquivosAnaliseSolo.delete(analisesSolo[indice]!.objectKey)
    analisesSolo.splice(indice, 1)
  }
  return resposta(undefined, 204)
}

function tratarLaudosDoTalhao({ url, metodo, formData }: ContextoRequisicao): Response | undefined {
  const idTalhao = /\/fields\/(\d+)\/soil-analyses$/.exec(url)?.[1]
  if (!idTalhao) return undefined
  const fieldId = Number(idTalhao)
  if (metodo !== 'POST' || !formData) {
    return resposta(analisesSolo.filter((a) => a.fieldId === fieldId))
  }
  const arquivo = formData.get('file')
  if (arquivo === null || typeof arquivo === 'string') {
    return resposta({ messages: ['Arquivo ausente.'] }, 400)
  }
  const objectKey = `demo/${fieldId}/${proximoId(analisesSolo)}-${arquivo.name}`
  arquivosAnaliseSolo.set(objectKey, arquivo)
  const novo = {
    id: proximoId(analisesSolo),
    fieldId,
    fileName: arquivo.name,
    objectKey,
    createdAt: new Date().toISOString(),
  }
  analisesSolo.push(novo)
  return resposta(novo, 201)
}

function tratarAnaliseSolo(ctx: ContextoRequisicao): Response | undefined {
  return (
    tratarPdfDoLaudo(ctx) ??
    tratarInterpretacao(ctx) ??
    tratarCamadas(ctx) ??
    tratarLaudo(ctx) ??
    tratarLaudosDoTalhao(ctx)
  )
}

// Biblioteca agrícola (catálogo de pragas/doenças/deficiências) — rota mais específica primeiro.
function tratarBibliotecaAgricola({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  const idItemBiblioteca = /\/agricultural-libraries\/(\d+)/.exec(url)?.[1]
  if (idItemBiblioteca) {
    const id = Number(idItemBiblioteca)
    const alvo = bibliotecaAgricola.find((item) => item.id === id)
    if (metodo === 'PUT' && alvo) {
      Object.assign(alvo, {
        name: strOu(corpo.name, alvo.name),
        type: strOu(corpo.type, alvo.type),
      })
      return resposta(alvo)
    }
    if (metodo === 'DELETE') {
      const indice = bibliotecaAgricola.findIndex((item) => item.id === id)
      if (indice >= 0) bibliotecaAgricola.splice(indice, 1)
      return resposta(undefined, 204)
    }
    if (alvo) return resposta(alvo)
  }
  if (url.includes('/agricultural-libraries') && metodo === 'POST') {
    const novo = {
      id: proximoId(bibliotecaAgricola),
      name: strOu(corpo.name, ''),
      type: strOu(corpo.type, 'PEST'),
    }
    bibliotecaAgricola.push(novo)
    return resposta(novo, 201)
  }
  if (url.includes('/agricultural-libraries')) {
    const parametros = new URL(url).searchParams
    const nomeFiltro = (parametros.get('name') ?? '').toLowerCase()
    const resultado = bibliotecaAgricola.filter((item) =>
      nomeFiltro ? item.name.toLowerCase().includes(nomeFiltro) : true,
    )
    return resposta(resultado)
  }
  return undefined
}

// Visitas técnicas — mesma disciplina de rota mais específica primeiro.
function tratarFotoVisita({ url }: ContextoRequisicao): Response | undefined {
  const objectKeyFotoVisita = /\/visits\/photos\/(.+)$/.exec(url)?.[1]
  if (!objectKeyFotoVisita) return undefined
  const blob = arquivosFotoVisita.get(decodeURIComponent(objectKeyFotoVisita))
  if (!blob) return new Response(null, { status: 404 })
  return new Response(blob, { status: 200, headers: { 'Content-Type': blob.type } })
}

function tratarFinalizarVisita({ url, metodo }: ContextoRequisicao): Response | undefined {
  const idVisitaFinalize = /\/visits\/(\d+)\/finalize$/.exec(url)?.[1]
  if (!idVisitaFinalize || metodo !== 'PUT') return undefined
  const alvo = visitas.find((v) => v.id === Number(idVisitaFinalize))
  if (alvo) {
    alvo.status = 'FINALIZED'
    alvo.dataFim = new Date().toISOString().slice(0, 10)
    alvo.horaFim = new Date().toTimeString().slice(0, 8)
    alvo.updatedAt = new Date().toISOString()
  }
  return resposta(alvo)
}

function tratarUploadFotoVisita({ url, metodo, formData }: ContextoRequisicao): Response | undefined {
  const idVisitaFoto = /\/visits\/(\d+)\/photos$/.exec(url)?.[1]
  if (!idVisitaFoto || metodo !== 'POST' || !formData) return undefined
  const id = Number(idVisitaFoto)
  const alvo = visitas.find((v) => v.id === id)
  const arquivo = formData.get('file')
  if (!alvo || arquivo === null || typeof arquivo === 'string') {
    return resposta({ messages: ['Visita ou arquivo ausente.'] }, 400)
  }
  const objectKey = `demo/visits/${id}/${proximoId(analisesSolo) + Date.now()}-${arquivo.name}`
  arquivosFotoVisita.set(objectKey, arquivo)
  alvo.fotos.push(objectKey)
  alvo.updatedAt = new Date().toISOString()
  return resposta(alvo)
}

function tratarVisitaPorId({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  const idVisita = /\/visits\/(\d+)$/.exec(url)?.[1]
  if (!idVisita) return undefined
  const id = Number(idVisita)
  const alvo = visitas.find((v) => v.id === id)
  if (metodo === 'PUT' && alvo) {
    const fotosRemanescentes = Array.isArray(corpo.fotos) ? (corpo.fotos as string[]) : []
    alvo.fotos
      .filter((chave) => !fotosRemanescentes.includes(chave))
      .forEach((chave) => arquivosFotoVisita.delete(chave))
    Object.assign(alvo, {
      title: strOu(corpo.title, alvo.title),
      diagnostico: strOu(corpo.diagnostico, ''),
      atividades: strOu(corpo.atividades, ''),
      proximasEtapas: strOu(corpo.proximasEtapas, ''),
      diagnosticItems: resolverDiagnosticItems(corpo.diagnosticItems),
      fotos: fotosRemanescentes,
      updatedAt: new Date().toISOString(),
    })
    return resposta(alvo)
  }
  if (metodo === 'GET' && alvo) return resposta(alvo)
  if (metodo === 'DELETE') {
    const indice = visitas.findIndex((v) => v.id === id)
    if (indice >= 0) visitas.splice(indice, 1)
    return resposta(undefined, 204)
  }
  return undefined
}

function tratarVisitasDoTalhao({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  const idTalhaoParaVisitas = /\/fields\/(\d+)\/visits(\?|$)/.exec(url)?.[1]
  if (!idTalhaoParaVisitas) return undefined
  const fieldId = Number(idTalhaoParaVisitas)
  if (metodo === 'POST') {
    const cicloAtivo = ciclos.find((c) => c.fieldId === fieldId && c.status === 'ACTIVE')
    const agora = new Date()
    const novo = {
      id: proximoId(visitas),
      fieldId,
      cycleId: cicloAtivo?.id ?? null,
      title: strOu(corpo.title, ''),
      date: strOu(corpo.date, ''),
      horaInicio: agora.toTimeString().slice(0, 8),
      dataFim: null as string | null,
      horaFim: null as string | null,
      diagnostico: strOu(corpo.diagnostico, ''),
      atividades: strOu(corpo.atividades, ''),
      proximasEtapas: strOu(corpo.proximasEtapas, ''),
      fotos: [] as string[],
      status: 'OPEN',
      diagnosticItems: resolverDiagnosticItems(corpo.diagnosticItems),
      createdAt: agora.toISOString(),
      updatedAt: agora.toISOString(),
    }
    visitas.push(novo)
    return resposta(novo, 201)
  }
  return resposta(visitas.filter((v) => v.fieldId === fieldId))
}

/** GET /visits: visitas de todos os talhões, filtradas por período e paginadas como o Spring. */
function tratarListaDeVisitas({ url, metodo }: ContextoRequisicao): Response | undefined {
  if (metodo !== 'GET' || !/\/visits\?/.test(url) || url.includes('/fields/')) return undefined
  const parametros = new URL(url, 'http://demo.local').searchParams
  const de = parametros.get('from') ?? ''
  const ate = parametros.get('to') ?? '9999-12-31'
  const tamanho = Number(parametros.get('size') ?? 20)
  const pagina = Number(parametros.get('page') ?? 0)
  const filtradas = visitas
    .filter((v) => v.date >= de && v.date <= ate)
    .sort((a, b) => b.date.localeCompare(a.date))
  return resposta({
    content: filtradas.slice(pagina * tamanho, (pagina + 1) * tamanho),
    page: {
      size: tamanho,
      number: pagina,
      totalElements: filtradas.length,
      totalPages: Math.ceil(filtradas.length / tamanho),
    },
  })
}

const SUB_HANDLERS_VISITAS: HandlerRecurso[] = [
  tratarListaDeVisitas,
  tratarFotoVisita,
  tratarFinalizarVisita,
  tratarUploadFotoVisita,
  tratarVisitaPorId,
  tratarVisitasDoTalhao,
]

function tratarVisitas(ctx: ContextoRequisicao): Response | undefined {
  for (const handler of SUB_HANDLERS_VISITAS) {
    const resultado = handler(ctx)
    if (resultado) return resultado
  }
  return undefined
}

function tratarTalhoes({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  const idTalhaoLocalizacao = /\/fields\/(\d+)\/location$/.exec(url)?.[1]
  if (idTalhaoLocalizacao && metodo === 'PATCH') {
    const alvo = talhoes.find((t) => t.id === Number(idTalhaoLocalizacao))
    if (!alvo) return resposta(undefined, 404)
    Object.assign(alvo, { latitude: corpo.latitude, longitude: corpo.longitude })
    return resposta(alvo)
  }
  const idTalhao = /\/fields\/(\d+)$/.exec(url)?.[1]
  if (idTalhao) {
    const id = Number(idTalhao)
    const alvo = talhoes.find((t) => t.id === id)
    if (metodo === 'PUT' && alvo) {
      Object.assign(alvo, {
        identification: strOu(corpo.identification, alvo.identification),
        area: corpo.area,
        currentCrop: corpo.currentCrop ?? null,
        soilType: strOu(corpo.soilType, alvo.soilType),
      })
      return resposta(alvo)
    }
    if (metodo === 'DELETE') {
      const indice = talhoes.findIndex((t) => t.id === id)
      if (indice >= 0) talhoes.splice(indice, 1)
      return resposta(undefined, 204)
    }
  }
  if (url.includes('/fields') && metodo === 'POST') {
    const novo = {
      id: proximoId(talhoes),
      farmId: Number(corpo.farmId),
      identification: strOu(corpo.identification, ''),
      area: Number(corpo.area ?? 0),
      currentCrop: (corpo.currentCrop as string | undefined) ?? '',
      soilType: strOu(corpo.soilType, ''),
    }
    talhoes.push(novo)
    return resposta(novo, 201)
  }
  if (url.includes('/fields')) return resposta(talhoes)
  return undefined
}

function tratarFinalizarOperacao({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  const idOperacaoFinalize = /\/operations\/(\d+)\/finalize$/.exec(url)?.[1]
  if (!idOperacaoFinalize || metodo !== 'PUT') return undefined
  const alvo = operacoes.find((o) => o.id === Number(idOperacaoFinalize))
  if (alvo) {
    Object.assign(alvo, { status: 'COMPLETED', completionNotes: strOu(corpo.completionNotes, '') })
  }
  return resposta(alvo)
}

function tratarOperacaoPorId({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  const idOperacao = /\/operations\/(\d+)$/.exec(url)?.[1]
  if (!idOperacao) return undefined
  const id = Number(idOperacao)
  const alvo = operacoes.find((o) => o.id === id)
  if (metodo === 'PUT' && alvo) {
    Object.assign(alvo, {
      type: strOu(corpo.type, alvo.type),
      date: strOu(corpo.date, alvo.date),
      time: strOu(corpo.time, alvo.time),
      area: corpo.area,
      equipment: corpo.equipment ?? null,
      operator: corpo.operator ?? null,
      productDescription: corpo.productDescription ?? null,
      dosage: corpo.dosage ?? null,
      cropVariety: corpo.cropVariety ?? null,
      estimatedYield: corpo.estimatedYield ?? null,
      grainMoisture: corpo.grainMoisture ?? null,
      destination: corpo.destination ?? null,
    })
    return resposta(alvo)
  }
  if (metodo === 'DELETE') {
    const indice = operacoes.findIndex((o) => o.id === id)
    if (indice >= 0) operacoes.splice(indice, 1)
    return resposta(undefined, 204)
  }
  return undefined
}

function tratarListaOperacoes({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  if (!url.includes('/operations')) return undefined
  if (metodo === 'POST') {
    const novo = {
      id: proximoId(operacoes),
      fieldId: Number(corpo.fieldId),
      cycleId: typeof corpo.cycleId === 'number' || typeof corpo.cycleId === 'string' ? String(corpo.cycleId) : null,
      type: strOu(corpo.type, ''),
      status: 'PENDING',
      date: strOu(corpo.date, ''),
      time: strOu(corpo.time, ''),
      area: (corpo.area as number | undefined) ?? null,
      equipment: (corpo.equipment as string | undefined) ?? null,
      operator: (corpo.operator as string | undefined) ?? null,
      productDescription: (corpo.productDescription as string | undefined) ?? null,
      dosage: (corpo.dosage as string | undefined) ?? null,
      cropVariety: (corpo.cropVariety as string | undefined) ?? null,
      estimatedYield: (corpo.estimatedYield as number | undefined) ?? null,
      grainMoisture: (corpo.grainMoisture as number | undefined) ?? null,
      destination: (corpo.destination as string | undefined) ?? null,
    }
    operacoes.push(novo)
    return resposta(novo, 201)
  }
  return resposta(operacoes)
}

const SUB_HANDLERS_OPERACOES: HandlerRecurso[] = [
  tratarFinalizarOperacao,
  tratarOperacaoPorId,
  tratarListaOperacoes,
]

function tratarOperacoes(ctx: ContextoRequisicao): Response | undefined {
  for (const handler of SUB_HANDLERS_OPERACOES) {
    const resultado = handler(ctx)
    if (resultado) return resultado
  }
  return undefined
}

// Estoque de insumos: em memória, com o extrato e a lista de insumos de cada operação.
interface InsumoDemo {
  id: number
  farmId: number
  name: string
  category: string
  unit: string
  balance: number
  averageCost: number
  minimumBalance: number | null
}
interface LancamentoDemo {
  id: number
  itemId: number
  type: string
  quantity: number
  unitCost: number
  totalCost: number
  occurredOn: string
  operationId: number | null
  note: string | null
}

const insumosDemo: InsumoDemo[] = [
  { id: 1, farmId: 10, name: 'Semente de soja', category: 'SEED', unit: 'BAG', balance: 120, averageCost: 480, minimumBalance: 40 },
  { id: 2, farmId: 10, name: 'Ureia 45% N', category: 'FERTILIZER', unit: 'KG', balance: 800, averageCost: 3.2, minimumBalance: 1000 },
  { id: 3, farmId: 10, name: 'Calcário dolomítico', category: 'SOIL_CORRECTIVE', unit: 'T', balance: 0, averageCost: 180, minimumBalance: null },
]
const lancamentosDemo: LancamentoDemo[] = [
  { id: 1, itemId: 1, type: 'ENTRY', quantity: 120, unitCost: 480, totalCost: 57600, occurredOn: dataRelativa(-20), operationId: null, note: 'Compra inicial' },
  { id: 2, itemId: 2, type: 'ENTRY', quantity: 800, unitCost: 3.2, totalCost: 2560, occurredOn: dataRelativa(-15), operationId: null, note: null },
]
const insumosPorOperacaoDemo = new Map<number, { itemId: number; quantity: number }[]>()

function insumoParaApi(i: InsumoDemo) {
  const status = i.balance <= 0 ? 'OUT_OF_STOCK' : i.minimumBalance !== null && i.balance < i.minimumBalance ? 'BELOW_MINIMUM' : 'OK'
  return { ...i, stockValue: Math.round(i.balance * i.averageCost * 100) / 100, status }
}

function paginaDemo<T>(itens: T[], parametros: URLSearchParams) {
  const tamanho = Number(parametros.get('size') ?? 20)
  const numero = Number(parametros.get('page') ?? 0)
  return {
    content: itens.slice(numero * tamanho, (numero + 1) * tamanho),
    page: { number: numero, size: tamanho, totalElements: itens.length, totalPages: Math.ceil(itens.length / tamanho) },
  }
}

function insumosDaOperacaoParaApi(operacaoId: number) {
  const concluida = operacoes.find((o) => o.id === operacaoId)?.status === 'COMPLETED'
  return (insumosPorOperacaoDemo.get(operacaoId) ?? []).map((linha) => {
    const insumo = insumosDemo.find((i) => i.id === linha.itemId)
    const saldo = insumo?.balance ?? null
    return {
      itemId: linha.itemId,
      itemName: insumo?.name ?? 'Insumo removido',
      unit: insumo?.unit ?? null,
      quantity: linha.quantity,
      balance: saldo,
      shortage: concluida || saldo === null ? 0 : Math.max(linha.quantity - saldo, 0),
      unitCost: insumo?.averageCost ?? 0,
      cost: Math.round(linha.quantity * (insumo?.averageCost ?? 0) * 100) / 100,
      consumed: concluida,
    }
  })
}

function tratarInsumosDaOperacao({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  const id = /\/operations\/(\d+)\/inputs$/.exec(url)?.[1]
  if (!id) return undefined
  const operacaoId = Number(id)
  if (metodo === 'PUT') {
    const linhas = ((corpo.inputs as { itemId: number; quantity: number }[] | undefined) ?? [])
    insumosPorOperacaoDemo.set(operacaoId, linhas)
  }
  return resposta(insumosDaOperacaoParaApi(operacaoId))
}

function tratarMovimentosDoInsumo({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  const [, id, acao] = /\/inventory-items\/(\d+)\/(entries|adjustments|movements)/.exec(url) ?? []
  if (!id) return undefined
  const insumo = insumosDemo.find((i) => i.id === Number(id))
  if (!insumo) return resposta({ message: 'Insumo não encontrado.' }, 404)
  if (acao === 'movements') {
    const parametros = new URLSearchParams(url.split('?')[1] ?? '')
    const extrato = lancamentosDemo.filter((l) => l.itemId === insumo.id).toReversed()
    return resposta(paginaDemo(extrato, parametros))
  }
  if (metodo !== 'POST') return undefined
  const novo: LancamentoDemo = {
    id: proximoId(lancamentosDemo),
    itemId: insumo.id,
    type: acao === 'entries' ? 'ENTRY' : 'ADJUSTMENT',
    quantity: 0,
    unitCost: insumo.averageCost,
    totalCost: 0,
    occurredOn: strOu(corpo.date, dataRelativa(0)),
    operationId: null,
    note: (corpo.note as string | undefined) ?? (corpo.reason as string | undefined) ?? null,
  }
  if (acao === 'entries') {
    const quantidade = Number(corpo.quantity)
    const custo = Number(corpo.unitCost)
    insumo.averageCost = Math.round(((insumo.balance * insumo.averageCost + quantidade * custo) / (insumo.balance + quantidade)) * 10000) / 10000
    insumo.balance += quantidade
    Object.assign(novo, { quantity: quantidade, unitCost: custo, totalCost: Math.round(quantidade * custo * 100) / 100 })
  } else {
    const diferenca = Number(corpo.countedBalance) - insumo.balance
    insumo.balance = Number(corpo.countedBalance)
    Object.assign(novo, { quantity: diferenca, totalCost: Math.round(diferenca * insumo.averageCost * 100) / 100 })
  }
  lancamentosDemo.push(novo)
  return resposta(novo, 201)
}

function tratarInsumoPorId({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  const id = /\/inventory-items\/(\d+)$/.exec(url)?.[1]
  if (!id) return undefined
  const alvo = insumosDemo.find((i) => i.id === Number(id))
  if (!alvo) return resposta({ message: 'Insumo não encontrado.' }, 404)
  if (metodo === 'DELETE') {
    insumosDemo.splice(insumosDemo.indexOf(alvo), 1)
    return resposta(undefined, 204)
  }
  if (metodo === 'PUT') {
    Object.assign(alvo, {
      name: strOu(corpo.name, alvo.name),
      category: strOu(corpo.category, alvo.category),
      minimumBalance: (corpo.minimumBalance as number | undefined) ?? null,
    })
  }
  return resposta(insumoParaApi(alvo))
}

function tratarListaDeInsumos({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  if (!/\/inventory-items(\?|$)/.test(url)) return undefined
  if (metodo === 'POST') {
    const quantidade = Number(corpo.initialQuantity ?? 0)
    const custo = Number(corpo.initialUnitCost ?? 0)
    const novo: InsumoDemo = {
      id: proximoId(insumosDemo),
      farmId: Number(corpo.farmId),
      name: strOu(corpo.name, ''),
      category: strOu(corpo.category, 'OTHER'),
      unit: strOu(corpo.unit, 'KG'),
      balance: quantidade,
      averageCost: custo,
      minimumBalance: (corpo.minimumBalance as number | undefined) ?? null,
    }
    insumosDemo.push(novo)
    if (quantidade > 0) {
      lancamentosDemo.push({ id: proximoId(lancamentosDemo), itemId: novo.id, type: 'ENTRY', quantity: quantidade, unitCost: custo, totalCost: quantidade * custo, occurredOn: dataRelativa(0), operationId: null, note: 'Saldo inicial' })
    }
    return resposta(insumoParaApi(novo), 201)
  }
  const parametros = new URLSearchParams(url.split('?')[1] ?? '')
  const busca = (parametros.get('query') ?? '').toLowerCase()
  const fazenda = parametros.get('farmId')
  const filtrados = insumosDemo
    .filter((i) => (fazenda ? i.farmId === Number(fazenda) : true))
    .filter((i) => i.name.toLowerCase().includes(busca))
    .map(insumoParaApi)
    .filter((i) => (parametros.get('belowMinimum') === 'true' ? i.status !== 'OK' : true))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  return resposta(paginaDemo(filtrados, parametros))
}

const SUB_HANDLERS_ESTOQUE: HandlerRecurso[] = [
  tratarInsumosDaOperacao,
  tratarMovimentosDoInsumo,
  tratarInsumoPorId,
  tratarListaDeInsumos,
]

function tratarEstoque(ctx: ContextoRequisicao): Response | undefined {
  for (const handler of SUB_HANDLERS_ESTOQUE) {
    const resultado = handler(ctx)
    if (resultado) return resultado
  }
  return undefined
}

// Relatórios — rota mais específica primeiro (PDF antes de generate antes do fallback de lista).
function tratarRelatorios({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  const idPdfRelatorio = /\/reports\/(\d+)\/pdf$/.exec(url)?.[1]
  if (idPdfRelatorio) {
    const relatorio = relatorios.find((r) => r.id === Number(idPdfRelatorio))
    if (!relatorio) return new Response(null, { status: 404 })
    if (comSituacaoAtual(relatorio).status !== 'READY') {
      return resposta(
        {
          status: 409,
          error: 'Relatório ainda em geração',
          messages: ['O relatório ainda está sendo gerado. Aguarde alguns instantes e tente abrir de novo.'],
          code: 'REPORT_NOT_READY',
        },
        409,
      )
    }
    return new Response(PDF_FALSO, { status: 200, headers: { 'Content-Type': 'application/pdf' } })
  }
  if (url.includes('/reports/generate') && metodo === 'POST') {
    const fieldIds = (corpo.fieldIds as number[] | undefined) ?? []
    const tipo = strOu(corpo.type, 'visit')
    const novo = {
      id: proximoId(relatorios),
      farmId: Number(corpo.farmId),
      fieldId: Number(fieldIds[0] ?? 0),
      cycleId: corpo.cycleId == null ? null : Number(corpo.cycleId),
      type: tipo,
      observation: (corpo.observation as string | undefined) ?? null,
      useAi: Boolean(corpo.useAi),
      fileName: `relatorio-${tipo}-${Date.now()}.pdf`,
      generatedByName: 'Guilherme Rubatto',
      createdAt: new Date().toISOString(),
      status: 'GENERATING',
      failureCode: null as string | null,
    }
    relatorios.push(novo)
    prontoEm.set(novo.id, Date.now() + DEMORA_DA_GERACAO_MS)
    return resposta(novo, 202)
  }
  if (url.includes('/reports')) return resposta(relatorios.map(comSituacaoAtual))
  return undefined
}

interface RiscoClimaticoItem {
  level: string
  message: string
}

/*
 * Alertas do modo demo: um de cada tipo, um já lido e um resolvido (só no histórico). O estado é em
 * memória; ler e "marcar todos" mexem nele, como o servidor faria.
 */
const alertas = [
  {
    id: 1,
    type: 'OVERDUE_OPERATION',
    severity: 'HIGH',
    message:
      'A operação de pulverização no talhão Talhão 12 estava marcada para a semana passada e ainda não foi finalizada.',
    farmId: 10,
    farmName: 'Fazenda Boa Vista',
    fieldId: 100,
    fieldName: 'Talhão 12',
    operationId: 901,
    referenceDate: dataRelativa(-9),
    daysLate: 9 as number | null,
    readAt: null as string | null,
    resolvedAt: null as string | null,
    createdAt: dataHoraRelativa(-0.2),
  },
  {
    id: 2,
    type: 'WEATHER_RISK',
    severity: 'MEDIUM',
    message:
      'Plantio em breve no talhão Talhão 12: Chuva forte de 12,0 mm. Solo pode estar encharcado.',
    farmId: 10,
    farmName: 'Fazenda Boa Vista',
    fieldId: 100,
    fieldName: 'Talhão 12',
    operationId: 902,
    referenceDate: dataRelativa(2),
    daysLate: null as number | null,
    readAt: null as string | null,
    resolvedAt: null as string | null,
    createdAt: dataHoraRelativa(-0.3),
  },
  {
    id: 3,
    type: 'SOIL_REPORT_EXPIRED',
    severity: 'MEDIUM',
    message:
      'O laudo de solo mais recente do talhão Talhão 12 foi enviado em 10/03/2024, há mais de 24 meses. Programe uma nova coleta.',
    farmId: 10,
    farmName: 'Fazenda Boa Vista',
    fieldId: 100,
    fieldName: 'Talhão 12',
    operationId: null,
    referenceDate: '2024-03-10',
    daysLate: null as number | null,
    readAt: dataHoraRelativa(-1) as string | null,
    resolvedAt: null as string | null,
    createdAt: dataHoraRelativa(-2),
  },
  {
    id: 4,
    type: 'OVERDUE_OPERATION',
    severity: 'MEDIUM',
    message:
      'A operação de adubação no talhão Talhão 12 estava marcada para 02/11 e ainda não foi finalizada.',
    farmId: 10,
    farmName: 'Fazenda Boa Vista',
    fieldId: 100,
    fieldName: 'Talhão 12',
    operationId: 903,
    referenceDate: dataRelativa(-14),
    daysLate: 14 as number | null,
    readAt: dataHoraRelativa(-12) as string | null,
    resolvedAt: dataHoraRelativa(-11) as string | null,
    createdAt: dataHoraRelativa(-13),
  },
]

function alertaParaApi(a: (typeof alertas)[number]) {
  const { readAt, resolvedAt, ...resto } = a
  return { ...resto, read: readAt !== null, resolved: resolvedAt !== null, readAt, resolvedAt }
}

function tratarAlertas({ url, metodo }: ContextoRequisicao): Response | undefined {
  const caminho = new URL(url, 'http://demo').pathname
  if (!caminho.endsWith('/alerts') && !caminho.includes('/alerts/')) return undefined

  if (caminho.endsWith('/alerts/unread-count')) {
    return resposta({ count: alertas.filter((a) => !a.readAt && !a.resolvedAt).length })
  }
  if (caminho.endsWith('/alerts/read-all') && metodo === 'PUT') {
    const agora = new Date().toISOString()
    const naoLidos = alertas.filter((a) => !a.readAt)
    for (const a of naoLidos) a.readAt = agora
    return resposta({ updated: naoLidos.length })
  }
  const idLido = /\/alerts\/(\d+)\/read$/.exec(caminho)?.[1]
  if (idLido && metodo === 'PUT') {
    const alerta = alertas.find((a) => a.id === Number(idLido))
    if (!alerta) return resposta({ message: 'Alerta não encontrado' }, 404)
    alerta.readAt ??= new Date().toISOString()
    return resposta(alertaParaApi(alerta))
  }
  if (metodo === 'GET') {
    const parametros = new URL(url, 'http://demo').searchParams
    const comResolvidos = parametros.get('includeResolved') === 'true'
    const pagina = Number(parametros.get('page') ?? 0)
    const tamanho = Number(parametros.get('size') ?? 20)
    const visiveis = alertas
      .filter((a) => comResolvidos || !a.resolvedAt)
      .sort((a, b) => Number(!!a.readAt) - Number(!!b.readAt) || b.createdAt.localeCompare(a.createdAt))
    const fatia = visiveis.slice(pagina * tamanho, (pagina + 1) * tamanho)
    return resposta({
      content: fatia.map(alertaParaApi),
      page: {
        size: tamanho,
        number: pagina,
        totalElements: visiveis.length,
        totalPages: Math.ceil(visiveis.length / tamanho),
      },
    })
  }
  return undefined
}

const RISCOS_POR_TIPO: Record<string, RiscoClimaticoItem[]> = {
  SPRAYING: [
    { level: 'HIGH', message: 'Vento acima de 10 km/h prejudica a deriva da pulverização.' },
  ],
  HARVESTING: [{ level: 'HIGH', message: 'Previsão de chuva pode comprometer a colheita.' }],
  PLANTING: [{ level: 'MEDIUM', message: 'Chuva prevista pode atrasar a operação de plantio.' }],
}

/** Previsão de 16 dias: um dia sem dado (vento) e a faixa do 8º ao 16º dia como no provedor. */
function tratarPrevisaoDaFazenda({ url }: ContextoRequisicao): Response | undefined {
  const idFazenda = /\/weather\/farms\/(\d+)\/forecast$/.exec(url)?.[1]
  if (!idFazenda) return undefined
  const dias = Array.from({ length: 16 }, (_, i) => ({
    date: dataRelativa(i),
    windSpeedKmh: i === 3 ? null : 8 + ((i * 3) % 9),
    precipitationMm: i % 4 === 0 ? 0 : 2.4 + i / 2,
    precipitationProbabilityPercent: i % 4 === 0 ? 10 : 40 + ((i * 7) % 50),
    humidityPercent: 55 + ((i * 5) % 35),
    maxTemperatureCelsius: 27 + (i % 5),
    minTemperatureCelsius: 17 + (i % 3),
  }))
  return resposta({
    farmId: Number(idFazenda),
    availability: 'AVAILABLE',
    fetchedAt: new Date().toISOString(),
    reason: null,
    days: dias,
  })
}

/** Imagem do satélite fictícia: curva de soja em sino, com nuvem em algumas datas. */
function imagensDemo(inicio: string, dias: number, fim: number, deslocamento: number) {
  const base = Date.parse(inicio)
  const imagens = []
  for (let d = 0; d <= dias; d += 5) {
    if (d > fim) break
    const forma = Math.sin((Math.PI * Math.min(d, 150)) / 150) ** 1.4
    const ndvi = 0.18 + 0.72 * forma + deslocamento + ((d * 7) % 5) / 200
    const nublada = d % 35 === 20
    imagens.push({
      date: new Date(base + d * 86_400_000).toISOString().slice(0, 10),
      ndvi: nublada ? 0.08 : Math.round(ndvi * 1000) / 1000,
      evi: nublada ? 0.12 : Math.round(ndvi * 0.9 * 1000) / 1000,
      quality: nublada ? 'CLOUDY' : 'CLEAR',
      pixels: nublada ? 42 : 25 + (d % 3) * 3,
    })
  }
  return imagens
}

function quadradoDemo(latitude: number, longitude: number) {
  const meiaLatitude = 25 / 111_320
  const meiaLongitude = meiaLatitude / Math.cos((latitude * Math.PI) / 180)
  return {
    sideMeters: 50,
    south: latitude - meiaLatitude,
    west: longitude - meiaLongitude,
    north: latitude + meiaLatitude,
    east: longitude + meiaLongitude,
  }
}

function tratarVigor({ url }: ContextoRequisicao): Response | undefined {
  const idTalhao = /\/ndvi\/fields\/(\d+)\/series(?:\?|$)/.exec(url)?.[1]
  if (!idTalhao) return undefined
  const fonte = { name: 'Sentinel-2 L2A', resolutionMeters: 10 }
  const talhao = talhoes.find((t) => t.id === Number(idTalhao))
  if (!talhao) return resposta(undefined, 404)
  if (talhao.latitude == null) {
    return resposta({
      availability: 'NO_LOCATION',
      reason: 'Marque o ponto do talhão no mapa para ver o vigor da lavoura.',
      source: fonte,
      readingArea: null,
      current: null,
      previous: null,
      generatedAt: new Date().toISOString(),
    })
  }
  const atual = imagensDemo('2025-10-01', 150, 118, 0)
  atual.splice(-3, 3, ...imagensDemo('2026-01-23', 15, 15, 0).map((o, i) => ({ ...o, ndvi: 0.86 - i * 0.07, evi: 0.78 - i * 0.07, quality: 'CLEAR' })))
  const periodo = (label: string, start: string, end: string, observations: typeof atual) => ({
    label,
    start,
    end,
    partial: false,
    scenesTotal: observations.length,
    scenesRead: observations.length,
    observations,
  })
  return resposta({
    availability: 'AVAILABLE',
    reason: null,
    source: fonte,
    // O servidor de verdade faz esta conta; no demo, um quadrado de 50 m em volta do ponto.
    readingArea: quadradoDemo(talhao.latitude, talhao.longitude ?? 0),
    current: periodo('Safra Soja 2025/26', '2025-10-01', '2026-02-07', atual),
    previous: periodo('Safra Milho 2024/25 safrinha', '2024-10-01', '2025-03-01', imagensDemo('2024-10-01', 150, 150, -0.06)),
    generatedAt: new Date().toISOString(),
  })
}

/** Risco por decêndio no demo: `de` a `ate` (1 a 36) com o risco dado, o resto 0. */
function decendiosDemo(trechos: readonly [number, number, number][]): number[] {
  const riscos = new Array<number>(36).fill(0)
  for (const [de, ate, risco] of trechos) {
    for (let d = de; d <= ate; d++) riscos[d - 1] = risco
  }
  return riscos
}

/** Manejo do ZARC no demo: começa sem nível salvo; o PUT do perfil troca o valor (vale até recarregar). */
let perfilZarcDemo = { management: 'SEQUEIRO', managementLevel: null as number | null, saved: false }

/** Soja, Grupo I (código 20): o mesmo risco da janela demo, para a avaliação concordar com a régua. */
const RISCO_SOJA_GRUPO_I = decendiosDemo([
  [27, 29, 30],
  [30, 33, 20],
  [34, 35, 30],
])

function avaliacaoDemo(data: string, codigo: number | null) {
  const [, mes, dia] = data.split('-').map(Number)
  const decendio = (mes! - 1) * 3 + (dia! <= 10 ? 0 : dia! <= 20 ? 1 : 2) + 1
  const base = {
    ordinance: 'Port.398_de_11-11-2026',
    safra: '2026/2027',
    cultivarCycleCode: codigo,
    management: perfilZarcDemo.management,
    managementLevel: perfilZarcDemo.managementLevel ?? 1,
    managementLevelAssumed: perfilZarcDemo.managementLevel === null,
    reason: null,
  }
  if (codigo === null) {
    return { ...base, status: 'PLAN_MISSING', decendio: null, riskPercent: null }
  }
  const risco = codigo === 20 ? (RISCO_SOJA_GRUPO_I[decendio - 1] ?? 0) : 0
  return { ...base, status: risco > 0 ? 'IN_WINDOW' : 'OUT_OF_WINDOW', decendio, riskPercent: risco }
}

/** Rotas novas do ZARC: perfil de manejo, avaliação de uma data e plano de plantio da safra. */
function tratarPlanoDePlantio({ url, metodo, corpo }: ContextoRequisicao): Response | undefined {
  if (metodo === 'PUT' && /\/fields\/\d+\/zarc-profile$/.test(url)) {
    perfilZarcDemo = {
      management: String(corpo.management ?? 'SEQUEIRO'),
      managementLevel: (corpo.managementLevel as number | null | undefined) ?? null,
      saved: true,
    }
    return resposta(perfilZarcDemo)
  }
  if (metodo === 'GET' && /\/fields\/\d+\/planting-window\/evaluation/.test(url)) {
    const consulta = new URL(url, 'http://demo').searchParams
    const codigo = consulta.get('cultivarCycleCode')
    return resposta(avaliacaoDemo(consulta.get('date') ?? '', codigo ? Number(codigo) : null))
  }
  const idCiclo = /\/cycles\/(\d+)\/planting-plan$/.exec(url)?.[1]
  if (metodo === 'PUT' && idCiclo) {
    const codigo = Number(corpo.cultivarCycleCode)
    const data = String(corpo.plannedPlantingDate)
    return resposta({
      cycleId: Number(idCiclo),
      cultivarCycleCode: codigo,
      plannedPlantingDate: data,
      evaluation: avaliacaoDemo(data, codigo),
    })
  }
  return undefined
}

function tratarJanelaPlantio({ url }: ContextoRequisicao): Response | undefined {
  const achado = /\/fields\/(\d+)\/planting-window/.exec(url)
  if (!achado) return undefined

  const talhao = talhoes.find((t) => t.id === Number(achado[1]))
  const municipio = { ibgeCode: 3170206, name: 'Uberlândia', uf: 'MG' }
  const opcoesAd = [11, 12, 13, 14, 15, 16].map((n) => ({
    code: n,
    label: `AD${n - 10}`,
  }))
  const base = {
    cropText: talhao?.currentCrop ?? null,
    municipality: municipio,
    profile: perfilZarcDemo,
  }

  if (!talhao?.currentCrop) {
    return resposta({
      ...base,
      status: 'CROP_NOT_SET',
      municipality: null,
      soilSource: null,
      crops: [],
      soilOptions: [],
    })
  }
  const soilCode = new URL(url, 'http://demo').searchParams.get('soilCode')
  if (talhao.currentCrop === 'Soja') {
    const grupo = opcoesAd[Number(soilCode ?? 15) - 11] ?? opcoesAd[4]!
    return resposta({
      ...base,
      status: 'AVAILABLE',
      soilSource: soilCode ? 'INFORMED' : 'LAB_REPORT',
      soilOptions: opcoesAd,
      crops: [
        {
          crop: 'Soja',
          safra: '2026/2027',
          ordinance: 'Port.398_de_11-11-2026',
          soilGroup: grupo,
          cycles: [
            {
              cycleCode: 20,
              cycleLabel: 'Grupo I',
              decendios: decendiosDemo([
                [27, 29, 30],
                [30, 33, 20],
                [34, 35, 30],
              ]),
            },
            {
              cycleCode: 21,
              cycleLabel: 'Grupo II',
              decendios: decendiosDemo([
                [26, 28, 40],
                [29, 33, 30],
                [34, 36, 40],
              ]),
            },
            {
              cycleCode: 22,
              cycleLabel: 'Grupo III',
              decendios: decendiosDemo([
                [25, 27, 30],
                [28, 32, 20],
                [33, 34, 30],
              ]),
            },
          ],
        },
      ],
    })
  }
  if (talhao.currentCrop === 'Milho') {
    const grupo = opcoesAd[2]!
    return resposta({
      ...base,
      status: 'SOIL_DATA_MISSING',
      soilSource: null,
      crops: [],
      soilOptions: soilCode ? opcoesAd : opcoesAd.slice(1, 5),
      ...(soilCode
        ? {
            status: 'AVAILABLE',
            soilSource: 'INFORMED',
            crops: [
              {
                crop: 'Milho 1ª Safra',
                safra: '2026/2027',
                ordinance: 'Port.401_de_11-11-2026',
                soilGroup: grupo,
                cycles: [
                  {
                    cycleCode: 20,
                    cycleLabel: 'Grupo I',
                    decendios: decendiosDemo([
                      [25, 33, 20],
                      [34, 36, 30],
                    ]),
                  },
                ],
              },
              {
                crop: 'Milho 2ª Safra',
                safra: '2026/2027',
                ordinance: 'Port.401_de_11-11-2026',
                soilGroup: grupo,
                cycles: [
                  {
                    cycleCode: 20,
                    cycleLabel: 'Grupo I',
                    decendios: decendiosDemo([
                      [6, 9, 30],
                      [10, 12, 20],
                    ]),
                  },
                ],
              },
            ],
          }
        : {}),
    })
  }
  return resposta({
    ...base,
    status: 'CROP_NOT_ZONED',
    municipality: null,
    soilSource: null,
    crops: [],
    soilOptions: [],
  })
}

function tratarClima({ url }: ContextoRequisicao): Response | undefined {
  if (!url.includes('/weather/operation-risk')) return undefined

  const parametros = new URL(url).searchParams
  const tipo = parametros.get('type') ?? ''
  const dataConsulta = parametros.get('date') ?? ''

  // Data mais de 10 dias no futuro simula fora da janela do provedor — igual à regra real.
  const dias = (new Date(dataConsulta).getTime() - Date.now()) / 86_400_000
  const dentroDaJanela = dataConsulta && !Number.isNaN(dias) && dias <= 10
  if (!dentroDaJanela) {
    return resposta({
      availability: 'NO_FORECAST',
      safe: false,
      reason: 'Sem previsão para esta data.',
      risks: [],
      forecast: null,
    })
  }

  const forecast = {
    windSpeedKmh: 14,
    precipitationMm: 6,
    precipitationProbabilityPercent: 60,
    humidityPercent: 78,
    maxTemperatureCelsius: 29,
    minTemperatureCelsius: 18,
  }
  const risks = RISCOS_POR_TIPO[tipo] ?? []
  // Igual ao backend: só pulverização, colheita e plantio têm regra de clima.
  const comRegra = tipo in RISCOS_POR_TIPO
  return resposta({
    availability: 'AVAILABLE',
    rulesApplied: comRegra,
    safe: comRegra && risks.length === 0,
    reason: null,
    risks,
    forecast,
  })
}

function tratarAssistente({ url, metodo, corpo, signal }: ContextoRequisicao): Response | undefined {
  if (!url.includes('/ai/stream') || metodo !== 'POST') return undefined
  return respostaStreamFalsaAssistente(
    strOu(corpo.mensagem, ''),
    (corpo.arquivoBase64 as string | null | undefined) ?? null,
    (corpo.mimeType as string | null | undefined) ?? null,
    signal,
  )
}

/**
 * Um handler por recurso, na ordem em que as rotas precisam ser resolvidas
 * (mais específica primeiro dentro de cada um, ver comentários dos próprios
 * handlers). Handler devolve `undefined` quando a rota não é dele — quem
 * despacha só segue pro próximo.
 */
const HANDLERS: HandlerRecurso[] = [
  tratarAuth,
  // Antes de tratarTalhoes: /fields/{id}/planting-window cairia lá. O plano antes da janela:
  // a avaliação fica sob o mesmo prefixo.
  tratarPlanoDePlantio,
  tratarJanelaPlantio,
  tratarProdutores,
  tratarFazendas,
  tratarVigor,
  tratarCiclos,
  tratarAnaliseSolo,
  tratarBibliotecaAgricola,
  tratarVisitas,
  tratarTalhoes,
  tratarEstoque,
  tratarOperacoes,
  tratarRelatorios,
  tratarPrevisaoDaFazenda,
  tratarClima,
  tratarAlertas,
  tratarAssistente,
]

/**
 * CRUD em memória para produtores e fazendas — sem isto, criar/editar/excluir
 * no modo demo "funcionava" na tela mas não persistia nada, porque o
 * interceptor só sabia responder GET. Como as telas de detalhe agora têm
 * formulário de verdade (não só leitura), o modo demo precisa refletir isso
 * para continuar servindo pra revisar tela por tela sem o Spring de pé.
 */
/** O endereço pedido, venha como texto, `URL` (`href`) ou `Request` (`url`). */
function urlDaEntrada(entrada: RequestInfo | URL): string {
  if (typeof entrada === 'string') return entrada
  return 'url' in entrada ? entrada.url : entrada.href
}

/**
 * Upload (análise de solo, foto da visita) manda FormData. O demo lê o corpo como o servidor lê:
 * pelo `content-type` multipart que o navegador põe no pedido. Só roda no navegador (main.tsx e e2e).
 */
async function formDataDoCorpo(url: string, init?: RequestInit): Promise<FormData | null> {
  if (init?.body == null || typeof init.body === 'string') return null
  const pedido = new Request(url, init)
  const tipo = pedido.headers.get('content-type') ?? ''
  return tipo.startsWith('multipart/form-data') ? pedido.formData() : null
}

function instalarInterceptador() {
  const original = globalThis.fetch.bind(globalThis)

  const responder = async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const url = urlDaEntrada(entrada)
    const metodo = (init?.method ?? 'GET').toUpperCase()

    // Latência de mentira: sem ela o esqueleto de carregamento nunca aparece,
    // e é justamente uma das coisas que vale revisar.
    await new Promise((r) => setTimeout(r, 400))

    // JSON só quando o corpo é mesmo uma string serializada.
    const formData = await formDataDoCorpo(url, init)
    const corpo =
      typeof init?.body === 'string'
        ? (JSON.parse(init.body) as Record<string, unknown>)
        : {}

    const ctx: ContextoRequisicao = { url, metodo, corpo, formData, signal: init?.signal }
    for (const handler of HANDLERS) {
      const resultado = handler(ctx)
      if (resultado) return resultado
    }

    return resposta([])
  }

  /*
   * Quantas respostas de mentira ainda estão a caminho. O Playwright espera chegar a
   * zero antes de inspecionar a tela: a latência fica dentro do fetch, e a espera por
   * "rede parada" não vê, então uma consulta encadeada (a safra depois da lista)
   * podia chegar depois do print.
   */
  const estado = globalThis as typeof globalThis & { __demoPendentes?: number }
  estado.__demoPendentes = 0
  globalThis.fetch = async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const url = urlDaEntrada(entrada)
    if (!url.includes('/api/v1/')) return original(entrada, init)
    estado.__demoPendentes = (estado.__demoPendentes ?? 0) + 1
    try {
      return await responder(entrada, init)
    } finally {
      estado.__demoPendentes -= 1
    }
  }
}

/**
 * Simula o SSE de POST /ai/stream: um par de eventos de ferramenta seguido
 * de um texto entregue palavra por palavra, no mesmo formato de linha
 * (`data:{...}\n`) que o backend real manda — é o que exercita o parser de
 * verdade em vez de só a UI.
 */
function respostaStreamFalsaAssistente(
  pergunta: string,
  arquivoBase64: string | null,
  mimeType: string | null,
  signal?: AbortSignal | null,
): Response {
  /*
   * "Modo laudo": o backend real descarta a mensagem de texto quando vem
   * `fileBase64` — a simulação reflete isso em vez de ecoar `pergunta`,
   * senão a demo mentiria sobre o próprio contrato que o front decidiu
   * respeitar (ver `CampoMensagem.tsx`, aviso do modo laudo).
   */
  const textoResposta = arquivoBase64
    ? `Recebi o arquivo (${mimeType ?? 'tipo desconhecido'}, ${Math.round((arquivoBase64.length * 3) / 4 / 1024)} KB em base64).\n\n` +
      'No modo demo eu não analiso o conteúdo de verdade — no backend real isto viraria um laudo interpretado.'
    : `Entendi sua pergunta: "${pergunta}".\n\n` +
      'No modo demo eu não converso de verdade, mas dá pra ver uma tabela de exemplo:\n\n' +
      '| Talhão | Área | Cultura |\n| --- | --- | --- |\n' +
      '| Talhão 12 | 148,5 ha | Soja |\n| Talhão 13 | 92 ha | Milho |\n\n' +
      'Isto é só uma simulação do streaming — sem backend nenhum por trás.'

  const codificador = new TextEncoder()
  // Mantém os espaços grudados na palavra anterior, pra reconstituir o texto certinho.
  const pedacos = textoResposta.split(/(?<=\s)/)

  const stream = new ReadableStream<Uint8Array>({
    async start(controlador) {
      /*
       * O fetch() de verdade liga o AbortSignal ao corpo do stream sozinho —
       * este é um Response fabricado na mão, então essa ligação precisa ser
       * feita aqui, senão abortar não corta a simulação. E tem que ser
       * `error()`, não `close()`: fechar marca conclusão normal (o
       * consumidor leria como "terminou com sucesso"), e o que a interrupção
       * de verdade faz é REJEITAR a leitura — é isso que dispara o caminho
       * de "interrompida" em vez de "finalizada" do lado de cá.
       */
      const abortado = () => signal?.aborted ?? false
      function interromper() {
        controlador.error(new DOMException('Aborted', 'AbortError'))
      }
      if (abortado()) {
        interromper()
        return
      }

      controlador.enqueue(
        codificador.encode('data:{"event":"tool_start","tool":"listFields","label":"Consulta de talhões","loading":"Buscando os talhões…","icon":"map-pin"}\n'),
      )
      await new Promise((r) => setTimeout(r, 500))
      if (abortado()) return interromper()

      controlador.enqueue(
        codificador.encode('data:{"event":"tool_done","tool":"listFields","label":"Consulta de talhões","loading":"Buscando os talhões…","icon":"map-pin"}\n'),
      )
      await new Promise((r) => setTimeout(r, 200))
      if (abortado()) return interromper()

      for (const pedaco of pedacos) {
        controlador.enqueue(codificador.encode(`data:${JSON.stringify({ delta: pedaco })}\n`))
        await new Promise((r) => setTimeout(r, 30))
        if (abortado()) return interromper()
      }
      controlador.close()
    },
  })

  return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
}

/** Liga/desliga pelo parâmetro `?demo=1` e mantém a escolha na sessão. */
export function ativarDemoSePedido() {
  const parametro = new URLSearchParams(globalThis.location.search).get('demo')

  if (parametro === '1') sessionStorage.setItem(CHAVE, '1')
  if (parametro === '0') {
    sessionStorage.removeItem(CHAVE)
    sessionStorage.removeItem('safraLogic_access_token')
  }

  if (sessionStorage.getItem(CHAVE) !== '1') return

  instalarInterceptador()

  /*
   * Não cria sessão automática de propósito: se criasse, a tela de login nunca
   * apareceria — e ela é justamente uma das que precisam de revisão. O fluxo
   * fica real: entra pelo formulário, com qualquer usuário e senha.
   */
  console.info(
    '%c[SafraLogic] MODO DEMO — dados de exemplo, sem backend. Entre com qualquer usuário e senha. Desligue com ?demo=0',
    'background:#047857;color:white;padding:2px 6px',
  )
}
