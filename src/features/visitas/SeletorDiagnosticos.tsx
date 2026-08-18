import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { buscarBibliotecaAgricola } from '@/api/recursos'
import type { TipoItemBiblioteca } from '@/api/tipos'
import { ROTULO_TIPO_BIBLIOTECA } from '@/api/tipos'
import { cn } from '@/lib/utils'
import { NIVEIS_SEVERIDADE, ROTULO_SEVERIDADE, VARIANTE_SEVERIDADE } from './aparencia'
import type { DiagnosticoSelecionado } from './tipos'

const CATEGORIAS: TipoItemBiblioteca[] = ['PEST', 'DISEASE', 'DEFICIENCY']

interface SeletorDiagnosticosProps {
  readonly selecionados: DiagnosticoSelecionado[]
  readonly aoMudar: (itens: DiagnosticoSelecionado[]) => void
  readonly somenteLeitura?: boolean
}

export function SeletorDiagnosticos({
  selecionados,
  aoMudar,
  somenteLeitura = false,
}: SeletorDiagnosticosProps) {
  const [termo, setTermo] = useState('')
  const [termoBuscado, setTermoBuscado] = useState('')
  const [aberto, setAberto] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const id = setTimeout(() => setTermoBuscado(termo.trim()), 300)
    return () => clearTimeout(id)
  }, [termo])

  useEffect(() => {
    function aoClicarFora(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setAberto(false)
      }
    }
    document.addEventListener('click', aoClicarFora)
    return () => document.removeEventListener('click', aoClicarFora)
  }, [])

  const resultado = useQuery({
    queryKey: ['biblioteca-agricola', termoBuscado],
    queryFn: () => buscarBibliotecaAgricola(termoBuscado),
    enabled: termoBuscado.length > 0,
  })

  const idsSelecionados = new Set(selecionados.map((s) => s.id))
  const opcoes = (resultado.data ?? []).filter((item) => !idsSelecionados.has(item.id))

  function adicionar(item: { id: number; name: string; type: TipoItemBiblioteca }) {
    aoMudar([...selecionados, { id: item.id, name: item.name, type: item.type, nivel: 'LEVE' }])
    setTermo('')
    setAberto(false)
  }

  function remover(id: number) {
    aoMudar(selecionados.filter((s) => s.id !== id))
  }

  function mudarNivel(id: number, nivel: DiagnosticoSelecionado['nivel']) {
    aoMudar(selecionados.map((s) => (s.id === id ? { ...s, nivel } : s)))
  }

  return (
    <div className="space-y-2">
      <label htmlFor="visita-diagnostico-busca" className="text-sm font-medium">
        Itens diagnósticos
      </label>

      {!somenteLeitura && (
        <div ref={wrapperRef} className="relative">
          <input
            id="visita-diagnostico-busca"
            value={termo}
            onChange={(e) => {
              setTermo(e.target.value)
              setAberto(true)
            }}
            onFocus={() => termo && setAberto(true)}
            placeholder="Buscar praga, doença ou deficiência..."
            className="bg-card placeholder:text-muted-foreground border-input focus-visible:border-primary focus-visible:ring-primary/20 h-11 w-full rounded-lg border px-3 text-sm transition-colors focus-visible:ring-4 focus-visible:outline-none"
            autoComplete="off"
          />

          {aberto && termoBuscado && (
            <div className="bg-card border-border absolute z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border shadow-lg">
              {resultado.isFetching ? (
                <p className="text-muted-foreground p-3 text-sm">Buscando...</p>
              ) : opcoes.length === 0 ? (
                <p className="text-muted-foreground p-3 text-sm">Nenhum item encontrado.</p>
              ) : (
                CATEGORIAS.map((categoria) => {
                  const itens = opcoes.filter((o) => o.type === categoria)
                  if (itens.length === 0) return null
                  return (
                    <div key={categoria}>
                      <p className="text-muted-foreground bg-muted/50 px-3 py-1.5 text-xs font-medium">
                        {ROTULO_TIPO_BIBLIOTECA[categoria]}s
                      </p>
                      {itens.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => adicionar(item)}
                          className="hover:bg-muted flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors"
                        >
                          <span>{item.name}</span>
                          <span className="text-primary text-xs">+ Adicionar</span>
                        </button>
                      ))}
                    </div>
                  )
                })
              )}
            </div>
          )}
        </div>
      )}

      {selecionados.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nenhum diagnóstico selecionado.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {selecionados.map((item) => (
            <div
              key={item.id}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full py-1 pr-1 pl-3 text-xs font-semibold',
                VARIANTE_SEVERIDADE[item.nivel] === 'success' && 'bg-success-subtle text-success-strong',
                VARIANTE_SEVERIDADE[item.nivel] === 'warning' && 'bg-warning-subtle text-warning-strong',
                VARIANTE_SEVERIDADE[item.nivel] === 'destructive' &&
                  'bg-destructive-subtle text-destructive-strong',
              )}
            >
              <span>{item.name}</span>
              <select
                value={item.nivel}
                disabled={somenteLeitura}
                onChange={(e) =>
                  mudarNivel(item.id, e.target.value as DiagnosticoSelecionado['nivel'])
                }
                className="rounded bg-transparent text-xs font-semibold"
              >
                {NIVEIS_SEVERIDADE.map((nivel) => (
                  <option key={nivel} value={nivel}>
                    {ROTULO_SEVERIDADE[nivel]}
                  </option>
                ))}
              </select>
              {!somenteLeitura && (
                <button
                  type="button"
                  onClick={() => remover(item.id)}
                  aria-label={`Remover ${item.name}`}
                  className="grid size-4 place-items-center rounded-full hover:bg-black/10"
                >
                  <X className="size-3" aria-hidden />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
