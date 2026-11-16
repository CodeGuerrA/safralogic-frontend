import { useState } from 'react'
import { BellOff, CheckCheck } from 'lucide-react'
import { TAMANHO_PAGINA_ALERTAS } from '@/api/recursos'
import type { Alerta } from '@/api/tipos'
import { Aviso } from '@/components/Aviso'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { EstadoErro } from '@/components/EstadoErro'
import { Paginacao } from '@/components/Paginacao'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Superficie, SuperficieTitulo } from '@/components/ui/superficie'
import { Switch } from '@/components/ui/switch'
import { ItemAlerta } from '@/features/alertas/ItemAlerta'
import {
  haAlertaNaoLido,
  useContagemDeAlertas,
  useListaDeAlertas,
  useMarcarAlertaComoLido,
  useMarcarTodosComoLidos,
} from '@/features/alertas/useAlertas'

/** A lista inteira de alertas, paginada, com o histórico dos que já se resolveram. */
export function AlertasPage() {
  const [pagina, setPagina] = useState(0)
  const [comHistorico, setComHistorico] = useState(false)
  const lista = useListaDeAlertas(pagina, comHistorico)
  const contagem = useContagemDeAlertas()
  const marcarLido = useMarcarAlertaComoLido()
  const marcarTodos = useMarcarTodosComoLidos()

  const itens = lista.data?.itens ?? []
  const totalItens = lista.data?.totalItens ?? 0
  const totalPaginas = lista.data?.totalPaginas ?? 0
  const primeiro = pagina * TAMANHO_PAGINA_ALERTAS + 1
  const ultimo = pagina * TAMANHO_PAGINA_ALERTAS + itens.length

  // Quem navega é o Link do próprio item; abrir só marca como lido (navegar de novo aqui duplicaria a ida).
  function abrir(alerta: Alerta) {
    if (!alerta.read) marcarLido.mutate(alerta.id)
  }

  // O total encolheu (alertas resolvidos, "marcar todos" no histórico): volta à última página que existe,
  // em vez de ficar numa página vazia que parece "nenhum alerta". Ajuste do próprio estado durante a
  // renderização, o padrão recomendado pelo React no lugar de um efeito.
  if (lista.isSuccess && !lista.isPlaceholderData && pagina > 0 && pagina > totalPaginas - 1) {
    setPagina(Math.max(0, totalPaginas - 1))
  }

  return (
    <div className="space-y-4">
      <CabecalhoPagina titulo="Alertas" />

      <Superficie>
        <SuperficieTitulo
          titulo={comHistorico ? 'Todos os alertas' : 'Alertas abertos'}
          contagem={lista.data ? totalItens : undefined}
          acoes={
            <Button
              variant="secondary"
              disabled={!haAlertaNaoLido(contagem.data, itens) || marcarTodos.isPending}
              onClick={() => marcarTodos.mutate()}
            >
              <CheckCheck aria-hidden />
              Marcar todos como lidos
            </Button>
          }
        />

        <div className="border-border flex items-center gap-3 border-b px-4 py-2 sm:px-6">
          <Switch
            id="alertas-historico"
            checked={comHistorico}
            onCheckedChange={(valor) => {
              setComHistorico(valor)
              setPagina(0)
            }}
          />
          <Label htmlFor="alertas-historico">Mostrar também os já resolvidos</Label>
        </div>

        {lista.isPending && (
          <div role="status" aria-label="Carregando alertas" className="space-y-4 p-4 sm:p-6">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}

        {lista.isError && (
          <EstadoErro
            titulo="Não foi possível carregar os alertas"
            erro={lista.error}
            aoTentarDeNovo={() => void lista.refetch()}
          />
        )}

        {lista.isSuccess && itens.length === 0 && (
          <Aviso
            icone={BellOff}
            titulo="Nenhum alerta"
            texto={
              comHistorico
                ? 'Ainda não houve nenhum alerta na sua conta.'
                : 'Nada precisa da sua atenção agora. Ative a opção acima para ver os que já foram resolvidos.'
            }
          />
        )}

        {lista.isSuccess && itens.length > 0 && (
          <>
            <ul className="divide-border divide-y">
              {itens.map((alerta) => (
                <ItemAlerta
                  key={alerta.id}
                  alerta={alerta}
                  aoAbrir={abrir}
                  aoMarcarLido={(a) => marcarLido.mutate(a.id)}
                />
              ))}
            </ul>
            <div className="border-border space-y-3 border-t px-4 py-4 sm:px-6">
              <p className="text-meta text-muted-foreground">
                Mostrando {primeiro} a {ultimo} de {totalItens}
              </p>
              <Paginacao
                pagina={pagina}
                totalPaginas={totalPaginas}
                aoAnterior={() => setPagina((p) => Math.max(0, p - 1))}
                aoProxima={() => setPagina((p) => Math.min(totalPaginas - 1, p + 1))}
              />
            </div>
          </>
        )}
      </Superficie>
    </div>
  )
}
