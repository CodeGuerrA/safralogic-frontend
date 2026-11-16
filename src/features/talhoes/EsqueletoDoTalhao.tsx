import { Skeleton } from '@/components/ui/skeleton'
import { Superficie } from '@/components/ui/superficie'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dado, ResumoDaFicha } from '@/components/ResumoDaFicha'
import { LinhaDaSafra } from './LinhaDaSafra'

/** Os mesmos rótulos do resumo carregado (TopoDoTalhao): só os valores faltam. */
const ROTULOS_DO_RESUMO = [
  'Área',
  'Cultura',
  'Solo',
  'Fazenda',
  'Safra atual',
  'Operações',
] as const

/** Os mesmos valores e nomes das abas da ficha pronta (TalhaoDetalhePage). */
const ABAS = [
  ['operacoes', 'Operações'],
  ['visitas', 'Visitas'],
  ['laudos', 'Laudos e cálculo'],
  ['safras', 'Safras'],
] as const

/**
 * A ficha do talhão enquanto o resumo e as abas esperam os dados. Tem a estrutura da
 * ficha pronta (caixa do resumo com os rótulos, a linha da safra e a caixa das abas
 * com os nomes das abas) e só os valores em esqueleto. O número de linhas em "Precisa
 * de atenção" depende do dado, por isso a ficha pronta só entra quando o resumo inteiro
 * chegou: um bloco no lugar do outro, sem empurrar nada que já estava na tela (CLS).
 */
export function EsqueletoDoTalhao({ aba }: { readonly aba: string }) {
  return (
    <div aria-busy="true" className="space-y-6">
      <p role="status" className="sr-only">
        Carregando o talhão
      </p>

      <ResumoDaFicha
        rotulo="Resumo do talhão"
        tituloDados="Talhão"
        acoes={
          <div aria-hidden className="flex items-center gap-2">
            <Skeleton className="rounded-controle h-10 w-24" />
            <Skeleton className="rounded-controle h-10 w-32" />
          </div>
        }
        acao={{ pendentes: 0, carregando: true }}
        dados={ROTULOS_DO_RESUMO.map((rotulo) => (
          <Dado key={rotulo} rotulo={rotulo}>
            <Skeleton className="my-1 h-4 w-32 max-w-full" />
          </Dado>
        ))}
        faixa={<LinhaDaSafra operacoes={[]} carregando />}
      />

      <Tabs asChild value={aba}>
        <Superficie>
          <TabsList aria-label="Assuntos do talhão">
            {ABAS.map(([valor, nome]) => (
              <TabsTrigger key={valor} value={valor} disabled>
                {nome}
              </TabsTrigger>
            ))}
          </TabsList>
          <div aria-hidden className="space-y-3 p-4 sm:p-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </Superficie>
      </Tabs>
    </div>
  )
}
