import { useQueries } from '@tanstack/react-query'
import { fazendasOptions } from '@/features/fazendas/data/consultas'
import { operacoesOptions } from '@/features/operacoes/data/consultas'
import { produtoresOptions } from '@/features/produtores/data/consultas'
import { talhoesOptions } from '@/features/talhoes/data/lista'

/**
 * As quatro listas de cadastro que as telas cruzam no cliente (talhão → fazenda → produtor, mais as
 * operações para o atraso). Seis páginas repetiam o mesmo `useQueries` com as mesmas quatro chaves;
 * aqui fica a montagem uma vez (dry). Cada consulta continua definida na `data/` da sua feature e
 * cada página decide o que fazer com os erros e com o carregamento.
 */
export function useCadastros() {
  const [produtores, fazendas, talhoes, operacoes] = useQueries({
    queries: [produtoresOptions(), fazendasOptions(), talhoesOptions(), operacoesOptions()],
  })
  return { produtores, fazendas, talhoes, operacoes }
}
