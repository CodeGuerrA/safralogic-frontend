import { useEffect, useState } from 'react'
import { ROTULO_TIPO_RELATORIO, type Relatorio } from '@/api/tipos'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type Canal = 'whatsapp' | 'email'

interface EnviarRelatorioDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly relatorio: Relatorio | null
  readonly nomeTalhao: string
  readonly nomeProdutor: string
  readonly whatsappProdutor: string
  readonly emailProdutor: string
}

/**
 * Mesma decisão do legado: envio é 100% client-side (wa.me / mailto:), sem
 * endpoint de log — o backend nunca teve um `/reports/{id}/report_sends`
 * de verdade (era código morto no legado, sempre 404). Portar só o envio.
 */
export function EnviarRelatorioDialog({
  aberto,
  aoMudarAberto,
  relatorio,
  nomeTalhao,
  nomeProdutor,
  whatsappProdutor,
  emailProdutor,
}: EnviarRelatorioDialogProps) {
  const [canal, setCanal] = useState<Canal>('whatsapp')
  const [destinatario, setDestinatario] = useState('')
  const [assunto, setAssunto] = useState('')
  const [mensagem, setMensagem] = useState('')

  useEffect(() => {
    if (!aberto || !relatorio) return
    const rotuloTipo = ROTULO_TIPO_RELATORIO[relatorio.type]
    setCanal('whatsapp')
    setDestinatario(whatsappProdutor)
    setAssunto(`${rotuloTipo} - ${nomeTalhao}`)
    setMensagem(
      `Olá, ${nomeProdutor}! Segue o ${rotuloTipo.toLowerCase()} do talhão ${nomeTalhao}. Qualquer dúvida, estou à disposição.`,
    )
  }, [aberto, relatorio, nomeTalhao, nomeProdutor, whatsappProdutor])

  function trocarCanal(novoCanal: Canal) {
    setCanal(novoCanal)
    setDestinatario(novoCanal === 'whatsapp' ? whatsappProdutor : emailProdutor)
  }

  function enviar() {
    if (!destinatario.trim()) return
    if (canal === 'whatsapp') {
      const numero = destinatario.replaceAll(/\D/g, '')
      globalThis.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`, '_blank')
    } else {
      globalThis.location.href = `mailto:${destinatario}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(mensagem)}`
    }
    aoMudarAberto(false)
  }

  return (
    <Dialog open={aberto} onOpenChange={aoMudarAberto}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Enviar relatório</DialogTitle>
          <DialogDescription>
            Abre o WhatsApp Web ou seu cliente de e-mail com o relatório já referenciado.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-5 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="envio-canal">Canal de envio</Label>
            <Select value={canal} onValueChange={(v) => trocarCanal(v as Canal)}>
              <SelectTrigger id="envio-canal" aria-label="Canal de envio">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="email">E-mail</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="envio-destinatario">Destinatário</Label>
            <Input
              id="envio-destinatario"
              placeholder={canal === 'whatsapp' ? '55629...' : 'nome@exemplo.com'}
              value={destinatario}
              onChange={(e) => setDestinatario(e.target.value)}
            />
          </div>

          {canal === 'email' && (
            <div className="space-y-2">
              <Label htmlFor="envio-assunto">Assunto</Label>
              <Input
                id="envio-assunto"
                value={assunto}
                onChange={(e) => setAssunto(e.target.value)}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="envio-mensagem">Mensagem</Label>
            <Textarea
              id="envio-mensagem"
              rows={4}
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => aoMudarAberto(false)}>
            Cancelar
          </Button>
          <Button type="button" onClick={enviar} disabled={!destinatario.trim()}>
            Enviar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
