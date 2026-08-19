import type { SeverityLevel, TipoItemBiblioteca } from '@/api/tipos'

export interface DiagnosticoSelecionado {
  id: number
  name: string
  type: TipoItemBiblioteca
  nivel: SeverityLevel
}

/** Foto em edição no diálogo: existente (chave real, sem arquivoBruto) ou nova (arquivo local). */
export interface FotoDraft {
  chave: string
  url: string
  nome: string
  arquivoBruto: File | null
  marcadaParaRemocao: boolean
}
