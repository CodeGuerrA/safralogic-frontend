import { useRef, useState, type ChangeEvent, type KeyboardEvent, type SyntheticEvent } from 'react'
import { Loader2, Paperclip, Send, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ArquivoInvalidoError, TIPOS_ACEITOS_ANEXO, converterArquivoParaBase64 } from './arquivo'
import type { AnexoPendente } from './assistente-context'
import { ChipAnexo } from './ChipAnexo'
import { useAcoesAssistente } from './useAcoesAssistente'
import { useAssistente } from './useAssistente'

export function CampoMensagem() {
  const { enviando } = useAssistente()
  const { enviar, cancelar } = useAcoesAssistente()
  const [texto, setTexto] = useState('')
  const [anexo, setAnexo] = useState<AnexoPendente | null>(null)
  const [convertendoAnexo, setConvertendoAnexo] = useState(false)
  const [erroAnexo, setErroAnexo] = useState<string | null>(null)
  const inputArquivoRef = useRef<HTMLInputElement>(null)

  const anexoOcupado = anexo !== null || convertendoAnexo

  function submeter(evento: SyntheticEvent) {
    evento.preventDefault()
    const limpo = texto.trim()
    if ((!limpo && !anexo) || enviando || convertendoAnexo) return
    enviar(limpo, anexo ?? undefined)
    setTexto('')
    setAnexo(null)
  }

  function aoTeclar(evento: KeyboardEvent<HTMLTextAreaElement>) {
    if (evento.key === 'Enter' && !evento.shiftKey) {
      evento.preventDefault()
      submeter(evento)
    }
  }

  async function aoSelecionarArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!arquivo) return

    setErroAnexo(null)
    setConvertendoAnexo(true)
    try {
      const { base64, mimeType } = await converterArquivoParaBase64(arquivo)
      setAnexo({ base64, mimeType, nome: arquivo.name })
    } catch (error) {
      setErroAnexo(error instanceof ArquivoInvalidoError ? error.message : 'Não foi possível anexar o arquivo.')
    } finally {
      setConvertendoAnexo(false)
    }
  }

  function removerAnexo() {
    setAnexo(null)
    setErroAnexo(null)
  }

  return (
    <form onSubmit={submeter} className="border-border border-t p-3">
      {anexo && <ChipAnexo nome={anexo.nome} aoRemover={removerAnexo} />}
      {convertendoAnexo && (
        <p className="text-muted-foreground mb-2 flex items-center gap-1.5 text-xs">
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
          Preparando anexo…
        </p>
      )}
      {erroAnexo && <p className="text-destructive mb-2 text-xs">{erroAnexo}</p>}
      {anexo && (
        <p className="text-muted-foreground mb-2 text-xs">
          Com um arquivo anexado, o texto digitado não é enviado — a pergunta parte do próprio arquivo.
        </p>
      )}

      <div className="flex items-end gap-2">
        <input
          ref={inputArquivoRef}
          type="file"
          accept={TIPOS_ACEITOS_ANEXO}
          onChange={aoSelecionarArquivo}
          className="hidden"
          tabIndex={-1}
        />
        <Button
          type="button"
          size="icon"
          variant="secondary"
          onClick={() => inputArquivoRef.current?.click()}
          disabled={enviando || anexoOcupado}
          aria-label="Anexar arquivo"
        >
          <Paperclip aria-hidden />
        </Button>
        <textarea
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          onKeyDown={aoTeclar}
          placeholder="Pergunte alguma coisa..."
          rows={1}
          disabled={enviando || anexo !== null}
          aria-label="Mensagem para o assistente"
          className="bg-card placeholder:text-muted-foreground border-input focus-visible:border-primary focus-visible:ring-primary/20 max-h-32 min-h-10 flex-1 resize-none rounded-lg border px-3 py-2 text-sm transition-colors focus-visible:ring-4 focus-visible:outline-none disabled:opacity-60"
        />
        {enviando ? (
          <Button type="button" size="icon" variant="secondary" onClick={cancelar} aria-label="Parar">
            <Square className="size-3.5 fill-current" aria-hidden />
          </Button>
        ) : (
          <Button
            type="submit"
            size="icon"
            disabled={(!texto.trim() && !anexo) || convertendoAnexo}
            aria-label="Enviar"
          >
            <Send aria-hidden />
          </Button>
        )}
      </div>
    </form>
  )
}
