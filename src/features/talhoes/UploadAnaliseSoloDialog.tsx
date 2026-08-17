import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { FileText, TriangleAlert, Upload } from 'lucide-react'
import { enviarAnaliseSolo } from '@/api/recursos'
import { ApiError } from '@/api/client'
import type { AnaliseSolo } from '@/api/tipos'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

const TAMANHO_MAXIMO_BYTES = 10 * 1024 * 1024

interface UploadAnaliseSoloDialogProps {
  aberto: boolean
  aoMudarAberto: (aberto: boolean) => void
  fieldId: number
  aoSalvar: (analise: AnaliseSolo) => void
}

/**
 * Upload de PDF de laudo — não é o padrão de formulário dos outros CRUDs,
 * porque não há campo nenhum além do arquivo (o backend não aceita metadados
 * na criação, só o multipart).
 */
export function UploadAnaliseSoloDialog({
  aberto,
  aoMudarAberto,
  fieldId,
  aoSalvar,
}: UploadAnaliseSoloDialogProps) {
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (!aberto) {
      setArquivo(null)
      setErro(null)
      if (inputRef.current) inputRef.current.value = ''
    }
  }, [aberto])

  function aoEscolherArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const selecionado = evento.target.files?.[0]
    setErro(null)
    if (!selecionado) {
      setArquivo(null)
      return
    }
    if (selecionado.type !== 'application/pdf') {
      setErro('Formato inválido. Selecione um arquivo PDF.')
      setArquivo(null)
      evento.target.value = ''
      return
    }
    if (selecionado.size > TAMANHO_MAXIMO_BYTES) {
      setErro('O arquivo excede o limite de 10 MB.')
      setArquivo(null)
      evento.target.value = ''
      return
    }
    setArquivo(selecionado)
  }

  async function enviar() {
    if (!arquivo) return
    setEnviando(true)
    setErro(null)
    try {
      const resultado = await enviarAnaliseSolo(fieldId, arquivo)
      await queryClient.invalidateQueries({ queryKey: ['analises-solo', fieldId] })
      aoMudarAberto(false)
      aoSalvar(resultado)
    } catch (error) {
      setErro(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível enviar o arquivo. Verifique se é um PDF válido.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={aoMudarAberto}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Enviar análise de solo</DialogTitle>
          <DialogDescription>Só PDF, até 10 MB.</DialogDescription>
        </DialogHeader>

        {erro && (
          <div
            role="alert"
            className="bg-destructive-subtle text-destructive-strong ring-destructive/20 mt-4 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{erro}</span>
          </div>
        )}

        <div className="mt-5">
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            onChange={aoEscolherArquivo}
            className="hidden"
            id="analise-solo-arquivo"
          />

          {arquivo ? (
            <label
              htmlFor="analise-solo-arquivo"
              className="border-border bg-muted/40 flex cursor-pointer items-center gap-3 rounded-lg border p-4 text-sm"
            >
              <FileText className="text-destructive-strong size-6 shrink-0" aria-hidden />
              <span className="truncate">{arquivo.name}</span>
            </label>
          ) : (
            <label
              htmlFor="analise-solo-arquivo"
              className="border-border hover:bg-muted/40 flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-center transition-colors"
            >
              <Upload className="text-muted-foreground size-6" aria-hidden />
              <span className="text-sm font-medium">Clique para selecionar o PDF</span>
              <span className="text-muted-foreground text-xs">até 10 MB</span>
            </label>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => aoMudarAberto(false)}>
            Cancelar
          </Button>
          <Button type="button" disabled={!arquivo} loading={enviando} onClick={enviar}>
            Enviar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
