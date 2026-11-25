import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BotaoCopiar } from './BotaoCopiar'

interface BarraAcoesRespostaProps {
  /** Markdown cru da resposta, o que "Copiar" leva. */
  readonly texto: string
  /** Só a última resposta, depois de pronta, oferece "Gerar de novo". */
  readonly aoGerarDeNovo?: () => void
}

/** Barra sob a resposta do assistente. Entra com um fade de 180 ms quando a resposta termina. */
export function BarraAcoesResposta({ texto, aoGerarDeNovo }: BarraAcoesRespostaProps) {
  return (
    <div role="group" aria-label="Ações da resposta" className="retorno-opacidade mt-2 flex flex-wrap items-center gap-2">
      <BotaoCopiar texto={texto} descricao="Copiar resposta" />
      {aoGerarDeNovo && (
        <Button type="button" variant="secondary" size="sm" onClick={aoGerarDeNovo}>
          <RefreshCw aria-hidden />
          Gerar de novo
        </Button>
      )}
    </div>
  )
}
