import { useRef, useState, type ChangeEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { FileText, Upload } from 'lucide-react'
import { enviarAnaliseSolo } from '@/api/recursos'
import { ApiError } from '@/api/client'
import type { AnaliseSolo } from '@/api/tipos'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Dropzone, DropzoneFile } from '@/components/ui/dropzone'

const TAMANHO_MAXIMO_BYTES = 10 * 1024 * 1024

interface UploadAnaliseSoloDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly fieldId: number
  readonly aoSalvar: (analise: AnaliseSolo) => void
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

  // Limpa ao fechar, no próprio evento: o campo de arquivo some com o conteúdo do modal.
  function mudarAberto(abrir: boolean) {
    if (!abrir) {
      setArquivo(null)
      setErro(null)
    }
    aoMudarAberto(abrir)
  }

  function processarArquivo(selecionado: File) {
    setErro(null)
    if (selecionado.type !== 'application/pdf') {
      setErro('Esse arquivo não é PDF. Escolha o PDF do laudo que o laboratório enviou.')
      setArquivo(null)
      if (inputRef.current) inputRef.current.value = ''
      return
    }
    if (selecionado.size > TAMANHO_MAXIMO_BYTES) {
      setErro('O arquivo passa de 10 MB. Envie o PDF do laboratório sem imagens extras.')
      setArquivo(null)
      if (inputRef.current) inputRef.current.value = ''
      return
    }
    setArquivo(selecionado)
  }

  function aoEscolherArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const selecionado = evento.target.files?.[0]
    if (!selecionado) {
      setErro(null)
      setArquivo(null)
      return
    }
    processarArquivo(selecionado)
  }

  async function enviar() {
    if (!arquivo) return
    setEnviando(true)
    setErro(null)
    try {
      const resultado = await enviarAnaliseSolo(fieldId, arquivo)
      await queryClient.invalidateQueries({ queryKey: ['analises-solo', fieldId] })
      mudarAberto(false)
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
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={mudarAberto}
      titulo="Enviar laudo"
      descricao="O PDF que o laboratório enviou, com até 10 MB."
      rotuloPrincipal="Enviar laudo"
      aoEnviar={() => void enviar()}
      enviando={enviando}
      desabilitado={!arquivo}
      erro={erro}
      alterado={arquivo !== null}
      oQueSePerde="o laudo escolhido"
    >
      <div>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          onChange={aoEscolherArquivo}
          className="hidden"
          id="analise-solo-arquivo"
        />

        {arquivo ? (
          <DropzoneFile htmlFor="analise-solo-arquivo">
            <FileText className="text-destructive-strong size-6 shrink-0" aria-hidden />
            <span className="truncate">{arquivo.name}</span>
          </DropzoneFile>
        ) : (
          <Dropzone
            htmlFor="analise-solo-arquivo"
            aoSoltarArquivos={(arquivos) => {
              const selecionado = arquivos[0]
              if (selecionado) processarArquivo(selecionado)
            }}
          >
            <Upload className="text-muted-foreground size-6" aria-hidden />
            <span className="text-sm font-medium">
              Arraste o PDF aqui ou clique para selecionar
            </span>
            <span className="text-muted-foreground text-xs">até 10 MB</span>
          </Dropzone>
        )}
      </div>
    </ModalPadrao>
  )
}
