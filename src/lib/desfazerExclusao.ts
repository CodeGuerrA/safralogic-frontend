import { toast } from 'sonner'
import { ApiError } from '@/api/client'

/** Tempo de o aviso ficar na tela para dar para agir (a regra é 8 s). */
export const DURACAO_DESFAZER_MS = 8000

/** Restaurar o talhão não traz de volta as operações excluídas junto com ele. */
export const DESCRICAO_TALHAO_RESTAURADO = 'As operações excluídas junto não voltam.'

interface AvisoDeExclusao {
  /** "Operação excluída". */
  readonly titulo: string
  readonly descricao?: string
  /** Chama a rota de restauração do servidor. */
  readonly restaurar: () => Promise<unknown>
  /** Atualiza as listas que a exclusão tinha atualizado. */
  readonly aoRestaurar: () => Promise<unknown>
  /** "Operação restaurada". */
  readonly tituloRestaurado: string
  readonly descricaoRestaurado?: string
}

/**
 * O aviso de "excluído" com a ação "Desfazer", igual em toda tela que exclui:
 * restaura no servidor, atualiza as mesmas consultas da exclusão e confirma.
 * Se a restauração falhar, o aviso de erro traz a mensagem do servidor.
 */
export function avisarExclusaoComDesfazer(aviso: AvisoDeExclusao) {
  toast.success(aviso.titulo, {
    description: aviso.descricao,
    duration: DURACAO_DESFAZER_MS,
    action: {
      label: 'Desfazer',
      onClick: () => {
        void (async () => {
          try {
            await aviso.restaurar()
            await aviso.aoRestaurar()
            toast.success(aviso.tituloRestaurado, {
              description: aviso.descricaoRestaurado,
            })
          } catch (error) {
            toast.error(
              error instanceof ApiError
                ? error.message
                : 'Não foi possível desfazer a exclusão.',
            )
          }
        })()
      },
    },
  })
}
