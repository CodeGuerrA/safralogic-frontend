import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCopiar } from './useCopiar'

interface BotaoCopiarProps {
  readonly texto: string
  /** O que será copiado, para o leitor de tela distinguir os botões ("Copiar código", "Copiar resposta"). */
  readonly descricao: string
}

const ANUNCIO = {
  ocioso: '',
  copiado: 'Copiado para a área de transferência.',
  falhou: 'Não foi possível copiar. Selecione o texto e copie à mão.',
} as const

/**
 * Botão com forma de botão (borda e fundo), ícone e texto. Por 2 s mostra "Copiado" com um
 * fade curto; a região `status` anuncia o resultado sem mudar o foco.
 */
export function BotaoCopiar({ texto, descricao }: BotaoCopiarProps) {
  const { situacao, copiar } = useCopiar(texto)
  const copiado = situacao === 'copiado'

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => void copiar()}
        aria-label={copiado ? 'Copiado' : descricao}
      >
        {copiado ? <Check aria-hidden /> : <Copy aria-hidden />}
        <span key={situacao} className={copiado ? 'retorno-opacidade' : undefined}>
          {copiado ? 'Copiado' : 'Copiar'}
        </span>
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {ANUNCIO[situacao]}
      </span>
    </>
  )
}
