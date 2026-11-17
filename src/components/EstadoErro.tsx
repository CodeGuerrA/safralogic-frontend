import { RotateCw, WifiOff } from 'lucide-react'
import { ApiError } from '@/data/erro-da-api'
import { Button } from '@/components/ui/button'
import { Aviso } from './Aviso'

interface EstadoErroProps {
  readonly titulo: string
  readonly erro?: unknown
  readonly aoTentarDeNovo: () => void
}

const SEM_RESPOSTA =
  'O servidor não respondeu. Confira a internet e tente de novo; se continuar, avise o suporte.'

/*
 * Só a mensagem de um 4xx diz algo ao usuário (o backend escreve em português o que
 * está errado). Falha de rede chega como "Failed to fetch" e erro 5xx como "Erro 500":
 * nos dois casos o que ajuda é o próximo passo.
 */
function textoDoErro(erro: unknown) {
  if (erro instanceof ApiError && erro.status >= 400 && erro.status < 500)
    return erro.message
  return SEM_RESPOSTA
}

/** Estado de erro de tela: o que aconteceu e o próximo passo. */
export function EstadoErro({ titulo, erro, aoTentarDeNovo }: EstadoErroProps) {
  return (
    <Aviso
      icone={WifiOff}
      titulo={titulo}
      texto={textoDoErro(erro)}
      acao={
        <Button type="button" variant="secondary" onClick={aoTentarDeNovo}>
          <RotateCw aria-hidden />
          Tentar de novo
        </Button>
      }
    />
  )
}
