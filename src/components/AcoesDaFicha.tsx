import { useId } from 'react'
import { Lock, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface AcoesDaFichaProps {
  readonly aoEditar: () => void
  readonly aoExcluir: () => void
  /** "Excluir talhão": o nome escrito, e a confirmação vem depois, na janela. */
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
 * Excluir é só texto vermelho, sem fundo, e pede confirmação na janela.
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
      <Button variant="secondary" size="md" onClick={aoEditar}>
        <Pencil aria-hidden />
        Editar
      </Button>
      <Button
        variant="ghost"
        size="md"
        onClick={aoExcluir}
        disabled={motivoSemExcluir !== undefined}
        aria-describedby={motivoSemExcluir ? idDoMotivo : undefined}
        className={cn(
          'text-destructive-strong hover:bg-destructive-subtle hover:text-destructive-strong',
          // Sem fundo, a borda do botão não aparece: o texto encosta na borda da caixa.
          !motivoSemExcluir && '-mr-4',
        )}
      >
        <Trash2 aria-hidden />
        {rotuloExcluir}
      </Button>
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
