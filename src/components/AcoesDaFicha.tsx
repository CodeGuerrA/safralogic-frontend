import { useId } from 'react'
import { Lock, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface AcoesDaFichaProps {
  readonly aoEditar: () => void
  readonly aoExcluir: () => void
  /**
   * "Excluir talhão": o nome acessível do botão (leitor de tela e testes). O texto visível é só
   * "Excluir": a ficha já diz o que é, e o rótulo inteiro quebrava em duas linhas no celular.
   */
  readonly rotuloExcluir: string
  /**
   * Quando a ficha não pode ser excluída agora, o motivo escrito ao lado do botão
   * ("Encerre a safra para excluir"). O botão fica desabilitado.
   */
  readonly motivoSemExcluir?: string
}

/**
 * Editar e Excluir da ficha (produtor, fazenda, talhão), para o alto da primeira caixa,
 * alinhados à direita (Carlos, 16/11/2026: nenhum botão solto no fundo). Editar é neutro;
 * Excluir é botão com borda e texto vermelho, e pede confirmação na janela.
 */
export function AcoesDaFicha({
  aoEditar,
  aoExcluir,
  rotuloExcluir,
  motivoSemExcluir,
}: AcoesDaFichaProps) {
  const idDoMotivo = useId()
  return (
    // No celular a barra desce para baixo do título e começa na mesma borda dele;
    // ao lado do título (sm+), encosta à direita.
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 max-sm:w-full max-sm:justify-start sm:justify-end">
      {/* Os dois botões moram num grupo só, de colunas iguais: mesma largura, bordas batendo. */}
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        <Button variant="secondary" size="md" onClick={aoEditar}>
          <Pencil aria-hidden />
          Editar
        </Button>
        <Button
          variant="secondary"
          size="md"
          onClick={aoExcluir}
          disabled={motivoSemExcluir !== undefined}
          aria-label={rotuloExcluir}
          aria-describedby={motivoSemExcluir ? idDoMotivo : undefined}
          className="text-destructive-strong border-destructive/40 hover:bg-destructive-subtle hover:text-destructive-strong"
        >
          <Trash2 aria-hidden />
          Excluir
        </Button>
      </div>
      {motivoSemExcluir && (
        <span
          id={idDoMotivo}
          className="text-meta text-muted-foreground inline-flex items-center gap-1.5"
        >
          <Lock className="size-3.5 shrink-0" aria-hidden />
          {motivoSemExcluir}
        </span>
      )}
    </div>
  )
}
