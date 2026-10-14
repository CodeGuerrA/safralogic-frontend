/** Dados de exemplo do protótipo: os mesmos nomes do modo demo, para a banca reconhecer. */

export const PRODUTORES = [
  {
    id: 1,
    nome: 'João Batista Moreira',
    documento: '123.456.789-01',
    telefone: '(62) 98765-4321',
    email: 'joao.moreira@fazenda.com.br',
    fazendas: 2,
  },
  {
    id: 2,
    nome: 'Agropecuária Santa Clara Ltda',
    documento: '12.345.678/0001-99',
    telefone: '(62) 99123-4567',
    email: 'contato@santaclara.agr.br',
    fazendas: 3,
  },
  {
    id: 3,
    nome: 'Maria Aparecida Nunes',
    documento: '987.654.321-00',
    telefone: '(64) 99887-7665',
    email: '',
    fazendas: 1,
  },
  {
    id: 4,
    nome: 'Carlos Eduardo Prado',
    documento: '456.789.123-45',
    telefone: '(62) 99345-6789',
    email: 'ce.prado@gmail.com',
    fazendas: 1,
  },
  {
    id: 5,
    nome: 'Fazendas Alvorada S/A',
    documento: '23.456.789/0001-10',
    telefone: '(62) 98700-1122',
    email: 'adm@alvorada.com.br',
    fazendas: 2,
  },
  {
    id: 6,
    nome: 'Sebastião Ferreira Lima',
    documento: '321.654.987-12',
    telefone: '(61) 99555-6644',
    email: 'tiao.lima@uol.com.br',
    fazendas: 0,
  },
]

export type EstadoOperacao = 'concluida' | 'hoje' | 'pendente' | 'atrasada'

export const OPERACOES: {
  tipo: string
  cor: string
  quando: string
  detalhe: string
  estado: EstadoOperacao
}[] = [
  {
    tipo: 'Pulverização',
    cor: 'bg-op-pulverizacao',
    quando: '02/10/2026, 06:00',
    detalhe: 'Fungicida, 0,5 L/ha',
    estado: 'hoje',
  },
  {
    tipo: 'Colheita',
    cor: 'bg-op-colheita',
    quando: '17/10/2026, 07:00',
    detalhe: 'Previsão de 62 sc/ha',
    estado: 'pendente',
  },
  {
    tipo: 'Plantio',
    cor: 'bg-op-plantio',
    quando: '20/09/2026, 06:30',
    detalhe: 'Soja, 14 sementes/m',
    estado: 'concluida',
  },
]

export const VISITAS = [
  {
    titulo: 'Visita de rotina',
    quando: '18/08/2026',
    detalhe: 'Inspeção geral do estande e das bordas',
    estado: 'hoje' as EstadoOperacao,
    rotuloEstado: 'Em andamento',
  },
  {
    titulo: 'Monitoramento de pragas',
    quando: '13/08/2026',
    detalhe: 'Lagarta-do-cartucho, nível moderado',
    estado: 'concluida' as EstadoOperacao,
    rotuloEstado: 'Finalizada',
  },
]

export const ROTULO_ESTADO: Record<EstadoOperacao, string> = {
  concluida: 'Concluída',
  hoje: 'Hoje',
  pendente: 'Pendente',
  atrasada: 'Atrasada',
}
