/**
 * Entrada única das quatro listas de cadastro que as telas cruzam no cliente (produtores, fazendas,
 * talhões e operações). Cada página que monta o "talhão → fazenda → produtor" importava as quatro
 * fábricas de quatro features; esta fachada deixa a página com uma dependência só (solid-srp, facade).
 * A definição de cada consulta continua na `data/` da sua feature.
 */
export { fazendasOptions, type Fazenda } from '@/features/fazendas/data/consultas'
export { operacoesOptions, type Operacao } from '@/features/operacoes/data/consultas'
export { produtoresOptions, type Produtor } from '@/features/produtores/data/consultas'
export { talhoesOptions, type Talhao } from '@/features/talhoes/data/lista'
