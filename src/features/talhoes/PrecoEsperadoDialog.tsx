import { useState, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import type { Ciclo } from '@/api/tipos'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { formatarMoeda } from '@/lib/formatadores'
import { useAlterarPrecoEsperado } from './data/precoEsperado'
import { lerPrecoEsperado, textoDoPreco } from './lerPrecoEsperado'

interface PrecoEsperadoDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly safra: Ciclo
  /** O preço já informado (vem do resultado da safra); vazio na primeira vez. */
  readonly precoAtual: number | null
}

/**
 * Preço esperado da saca, digitado antes da colheita para dar o ponto de equilíbrio da safra em andamento.
 * Um campo só. Com preço já informado, dá para corrigir ou apagar; apagar é salvar em branco.
 */
export function PrecoEsperadoDialog({
  aberto,
  aoMudarAberto,
  safra,
  precoAtual,
}: PrecoEsperadoDialogProps) {
  const gravar = useAlterarPrecoEsperado(safra)
  const inicial = textoDoPreco(precoAtual)
  const [texto, setTexto] = useState(inicial)
  const [erro, setErro] = useState<string | null>(null)
  const [erroApi, setErroApi] = useState<string | null>(null)
  // Reabrir (ou trocar de safra) recomeça do preço da safra, sem sobra do que foi digitado antes.
  const [chave, setChave] = useState('')
  const chaveAtual = `${aberto}-${safra.id}`
  if (chave !== chaveAtual) {
    setChave(chaveAtual)
    if (aberto) {
      setTexto(inicial)
      setErro(null)
      setErroApi(null)
    }
  }

  const corrigindo = precoAtual !== null
  const leitura = lerPrecoEsperado(texto)
  const alterado = texto !== inicial

  async function salvar(preco: number | null) {
    setErroApi(null)
    try {
      await gravar.mutateAsync(preco)
      aoMudarAberto(false)
      toast.success(preco === null ? 'Preço esperado apagado' : 'Preço esperado salvo')
    } catch (error) {
      setErroApi(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível salvar o preço esperado. Tente de novo.',
      )
    }
  }

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (leitura.tipo === 'erro') {
      setErro(leitura.mensagem)
      document.getElementById('preco-esperado')?.focus()
      return
    }
    void salvar(leitura.valor)
  }

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo={corrigindo ? 'Alterar preço esperado' : 'Informar preço esperado'}
      descricao={safra.name}
      rotuloPrincipal="Salvar preço"
      aoEnviar={enviar}
      enviando={gravar.isPending}
      erro={erroApi}
      alterado={alterado}
      oQueSePerde="o preço digitado"
      faltam={texto.trim() === '' && !corrigindo ? 1 : 0}
      paraQue="salvar o preço"
    >
      <div className="space-y-2 sm:max-w-xs">
        <Label htmlFor="preco-esperado">Preço esperado da saca (R$)</Label>
        <Input
          id="preco-esperado"
          type="text"
          inputMode="decimal"
          autoComplete="off" // design-ok: valor em reais, não há o que o navegador preencher
          placeholder="R$ 0,00"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value)
            setErro(null)
          }}
          invalid={!!erro}
          aria-describedby={`dica-preco-esperado${erro ? ' erro-preco-esperado' : ''}`}
        />
        <p id="dica-preco-esperado" className="text-meta text-muted-foreground">
          Dá o ponto de equilíbrio antes da colheita. Com a colheita lançada, vale o preço
          dela.
        </p>
        {erro && (
          <p
            id="erro-preco-esperado"
            role="alert"
            className="text-meta text-destructive-strong font-medium"
          >
            {erro}
          </p>
        )}
      </div>

      {corrigindo && (
        <div className="border-border space-y-2 border-t pt-4">
          <p className="text-corpo">
            Preço informado hoje:{' '}
            <span className="font-medium tabular-nums">{formatarMoeda(precoAtual)}</span>
          </p>
          <Button
            type="button"
            variant="secondary"
            className="max-lg:h-11"
            disabled={gravar.isPending}
            onClick={() => void salvar(null)}
          >
            Apagar preço esperado
          </Button>
        </div>
      )}
    </ModalPadrao>
  )
}
