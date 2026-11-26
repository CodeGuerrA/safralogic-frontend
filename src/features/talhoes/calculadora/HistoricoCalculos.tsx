import { useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { codigoDoErro } from './instrumento/useCalculoAoVivo'
import {
  BookOpen,
  Calculator,
  Download,
  Eye,
  FileSpreadsheet,
  Loader2,
  Trash2,
} from 'lucide-react'
import {
  baixarCsvCalculos,
  baixarPdfCalculo,
  excluirCalculoAgronomico,
  listarCalculosAgronomicos,
} from '@/api/recursos'
import { ROTULO_METODO } from '@/api/tipos'
import type { CalculoAgronomico } from '@/api/tipos'
import { salvarBlobComoArquivo } from '@/lib/arquivo'
import { fixarCasas, formatarDataHora, formatarDecimal } from '@/lib/formatadores'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Aviso } from '@/components/Aviso'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { Paginacao } from '@/components/Paginacao'
import { Superficie } from '@/components/ui/superficie'
import { PreviewPdfDialog } from '../PreviewPdfDialog'

/** Número que resume cada método — é o que o agrônomo procura na lista. */
/** Número ou texto do snapshot; qualquer outra coisa (objeto, ausente) vira vazio, nunca "[object Object]". */
function texto(valor: unknown) {
  return typeof valor === 'number' || typeof valor === 'string' ? String(valor) : ''
}

function resumo(calculo: CalculoAgronomico): { valor: string; unidade: string } {
  const resultado = calculo.result
  if (
    calculo.method === 'LIMING_BASE_SATURATION' ||
    calculo.method === 'LIMING_SMP_INDEX' ||
    calculo.method === 'LIMING_ALUMINUM_CALCIUM_MAGNESIUM'
  ) {
    // Duas casas, como no visor: a tabela do SMP grava 1.1, e o agrônomo leu 1,10.
    return {
      valor: fixarCasas(resultado.dosePerHectareTons as number | string | null, 2) ?? '',
      unidade: 't/ha de calcário',
    }
  }
  if (calculo.method === 'GYPSUM_CLAY_CONTENT' || calculo.method === 'GYPSUM_BOLETIM_100') {
    return { valor: texto(resultado.dosePerHectareKg), unidade: 'kg/ha de gesso' }
  }
  if (calculo.method === 'CATION_BALANCE') {
    // O snapshot guarda cada indicador como objeto; Ca/Mg é a relação que o agrônomo procura primeiro.
    const caMg = resultado.calciumMagnesiumRatio as
      | { value?: number | string | null }
      | undefined
    return { valor: fixarCasas(caMg?.value, 1) ?? '', unidade: 'de relação Ca/Mg' }
  }
  return { valor: texto(resultado.baseSaturation), unidade: '% de saturação por bases' }
}

/** Dez por página, como as tabelas do app. */
const POR_PAGINA = 20

/** O mesmo nome que o backend dá ao anexo: só o id, nunca texto digitado. */
function nomePdf(calculo: CalculoAgronomico): string {
  return `recomendacao-calculo-${calculo.id}.pdf`
}

/** O texto da API não vai cru para a tela: só o `code` conhecido ganha frase própria. */
const FRASE_POR_CODIGO: Readonly<Record<string, string>> = {
  'agro-calculation.not-found': 'Este cálculo já não existe. Feche e atualize a lista.',
}

function mensagemDaExclusao(erro: unknown) {
  const codigo = codigoDoErro(erro)
  return (
    (codigo && FRASE_POR_CODIGO[codigo]) ||
    'Não foi possível excluir o cálculo. Tente de novo.'
  )
}

export function HistoricoCalculos({ talhaoId }: { readonly talhaoId: number }) {
  const queryClient = useQueryClient()
  const [pagina, setPagina] = useState(0)
  const calculos = useQuery({
    queryKey: ['calculos-agronomicos', talhaoId, pagina],
    queryFn: () => listarCalculosAgronomicos(talhaoId, pagina, POR_PAGINA),
    // Trocar de página mantém a lista anterior na tela até a nova chegar.
    placeholderData: keepPreviousData,
  })

  const [alvoExclusao, setAlvoExclusao] = useState<CalculoAgronomico | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)
  // CALC-11: um download por vez; a chave diz qual botão mostra o carregando.
  const [baixando, setBaixando] = useState<string | null>(null)
  const [erroDownload, setErroDownload] = useState<string | null>(null)
  // Mesmo padrão dos relatórios e laudos: o PDF vem como Blob e abre no visor.
  const [previewAlvo, setPreviewAlvo] = useState<CalculoAgronomico | null>(null)

  async function baixar(
    chave: string,
    arquivo: string,
    buscar: () => Promise<Blob>,
    oque: string,
  ) {
    setBaixando(chave)
    setErroDownload(null)
    try {
      salvarBlobComoArquivo(await buscar(), arquivo)
    } catch {
      setErroDownload(`Não foi possível baixar o ${oque}. Tente de novo.`)
    } finally {
      setBaixando(null)
    }
  }

  async function confirmarExclusao() {
    if (!alvoExclusao) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirCalculoAgronomico(alvoExclusao.id)
      await queryClient.invalidateQueries({ queryKey: ['calculos-agronomicos', talhaoId] })
      setAlvoExclusao(null)
    } catch (error) {
      setErroExclusao(mensagemDaExclusao(error))
    } finally {
      setExcluindo(false)
    }
  }

  if (calculos.isPending) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    )
  }

  const lista = calculos.data?.itens ?? []
  const totalPaginas = calculos.data?.totalPaginas ?? 0
  const totalItens = calculos.data?.totalItens ?? 0

  // Excluir o último cálculo da última página deixaria a tela vazia: volta uma página.
  if (lista.length === 0 && pagina > 0) {
    setPagina(Math.max(totalPaginas - 1, 0))
    return <Skeleton className="h-20 w-full" />
  }

  if (lista.length === 0) {
    return (
      // O próximo passo ("Abrir a calculadora") já é a ação do cabeçalho da página.
      <Aviso
        icone={Calculator}
        titulo="Nenhum cálculo salvo"
        texto="Na calculadora, depois de calcular, use “Salvar no histórico”: o cálculo fica aqui com o método e o manual usados."
      />
    )
  }

  return (
    // Uma superfície: contagem e exportação no alto, cálculos separados por filete, sem cartão por linha.
    <Superficie>
      <div className="bg-muted/60 border-border flex min-h-12 flex-wrap items-center justify-between gap-3 border-b px-4 py-2 sm:px-6">
        <h2 className="text-corpo font-medium">
          Cálculos salvos
          <span className="text-muted-foreground ml-2 font-normal tabular-nums">
            {totalItens}
          </span>
        </h2>
        <Button
          variant="secondary"
          size="sm"
          disabled={baixando !== null}
          onClick={() =>
            void baixar(
              'csv',
              `calculos-talhao-${talhaoId}.csv`,
              () => baixarCsvCalculos(talhaoId),
              'CSV',
            )
          }
        >
          {baixando === 'csv' ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <FileSpreadsheet aria-hidden />
          )}
          Exportar CSV
        </Button>
      </div>
      {erroDownload && (
        <p role="alert" className="text-destructive px-4 pt-3 text-sm sm:px-6">
          {erroDownload}
        </p>
      )}
      <ul className="divide-border divide-y">
        {lista.map((calculo) => {
          const { valor, unidade } = resumo(calculo)
          return (
            <li key={calculo.id} className="px-4 py-4 sm:px-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge>{ROTULO_METODO[calculo.method]}</Badge>
                    {calculo.generatedAutomatically && (
                      <Badge className="bg-muted text-muted-foreground">
                        Automático, do laudo
                      </Badge>
                    )}
                  </div>
                  <p className="text-foreground mt-2 text-lg font-semibold tabular-nums">
                    {formatarDecimal(valor)}
                    <span className="text-muted-foreground ml-1 text-xs font-normal">
                      {unidade}
                    </span>
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {formatarDataHora(calculo.createdAt)}
                  </p>
                  {calculo.reportOrigin && (
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      Teores de {calculo.reportOrigin}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={`Ver PDF do cálculo de ${ROTULO_METODO[calculo.method]}`}
                    onClick={() => setPreviewAlvo(calculo)}
                  >
                    <Eye aria-hidden />
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={`Baixar PDF do cálculo de ${ROTULO_METODO[calculo.method]}`}
                    disabled={baixando !== null}
                    onClick={() =>
                      void baixar(
                        `pdf-${calculo.id}`,
                        nomePdf(calculo),
                        () => baixarPdfCalculo(calculo.id),
                        'PDF',
                      )
                    }
                  >
                    {baixando === `pdf-${calculo.id}` ? (
                      <Loader2 className="animate-spin" aria-hidden />
                    ) : (
                      <Download aria-hidden />
                    )}
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={`Excluir cálculo de ${ROTULO_METODO[calculo.method]}`}
                    onClick={() => setAlvoExclusao(calculo)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              </div>

              <details className="mt-3">
                <summary className="text-muted-foreground hover:text-foreground flex cursor-pointer items-center gap-2 text-xs">
                  <BookOpen className="size-3.5 shrink-0" aria-hidden />
                  Metodologia registrada
                </summary>
                <div className="text-muted-foreground mt-2 space-y-1.5 text-xs">
                  <p className="text-foreground text-legenda font-mono break-words">
                    {calculo.formula}
                  </p>
                  <p>{calculo.source}</p>
                </div>
              </details>
            </li>
          )
        })}
      </ul>

      <div className="border-border border-t px-4 py-3 empty:hidden sm:px-6">
        <Paginacao
          pagina={pagina}
          totalPaginas={totalPaginas}
          resumo={`${totalItens} cálculos`}
          aoAnterior={() => setPagina((atual) => Math.max(atual - 1, 0))}
          aoProxima={() => setPagina((atual) => atual + 1)}
        />
      </div>

      <PreviewPdfDialog
        aberto={!!previewAlvo}
        aoMudarAberto={(aberto) => !aberto && setPreviewAlvo(null)}
        titulo={previewAlvo ? nomePdf(previewAlvo) : ''}
        aoBuscarBlob={() => baixarPdfCalculo(previewAlvo!.id)}
      />

      <ConfirmacaoExclusao
        aberto={!!alvoExclusao}
        aoMudarAberto={(aberto) => !aberto && setAlvoExclusao(null)}
        titulo="Excluir cálculo do histórico"
        descricao={
          <>
            O registro sai do histórico do talhão e não pode ser recuperado. Deseja
            excluir este cálculo de{' '}
            <strong>{alvoExclusao ? ROTULO_METODO[alvoExclusao.method] : ''}</strong>?
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />
    </Superficie>
  )
}
