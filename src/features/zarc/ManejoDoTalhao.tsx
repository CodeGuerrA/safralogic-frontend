import { useId, useState } from 'react'
import { toast } from 'sonner'
import type { JanelaPlantio, ManejoZarc, NivelManejoZarc } from '@/api/tipos'
import { Dado } from '@/components/ResumoDaFicha'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { textoDoManejo, textoDoNivel } from './consequencia'
import { mensagemDoErroZarc } from './data/mensagemDoErro'
import { usePerfilZarc, useSalvarPerfilZarc } from './data/perfilZarc'

interface ManejoDoTalhaoProps {
  readonly talhaoId: number
  readonly janela: JanelaPlantio
  /** O nível escrito pelo servidor (com o aviso de "assumido") quando já há uma avaliação. */
  readonly nivelEscrito?: string
}

/**
 * As linhas Manejo e Nível de manejo do talhão, para ficar dentro de um `<dl>`. O que o técnico
 * escolhe em "Alterar" fica salvo no talhão (`useSalvarPerfilZarc`), não só nesta tela. O botão
 * só existe quando a janela traz mais de uma opção de manejo ou de nível.
 */
export function ManejoDoTalhao({ talhaoId, janela, nivelEscrito }: ManejoDoTalhaoProps) {
  const perfil = usePerfilZarc(talhaoId).data ?? janela.profile
  const salvar = useSalvarPerfilZarc(talhaoId)
  const erroId = useId()
  const [editando, setEditando] = useState(false)
  const [manejo, setManejo] = useState<ManejoZarc>('SEQUEIRO')
  const [nivel, setNivel] = useState<NivelManejoZarc>(1)

  const manejos = janela.managementOptions ?? []
  const niveis = janela.managementLevels ?? []
  const podeAlterar = manejos.length > 1 || niveis.length > 1

  const manejoAtual = perfil?.management ?? 'SEQUEIRO'
  const nivelAtual = perfil?.managementLevel ?? null
  const nivelTexto = nivelEscrito ?? textoDoNivel(nivelAtual, nivelAtual === null)

  function abrir() {
    setManejo(manejoAtual)
    setNivel(nivelAtual ?? 1)
    salvar.reset()
    setEditando(true)
  }

  function gravar() {
    salvar.mutate(
      { management: manejo, managementLevel: nivel, soilCode: perfil?.soilCode ?? null },
      {
        onSuccess: () => {
          toast.success('Manejo salvo no talhão')
          setEditando(false)
        },
      },
    )
  }

  const botaoAlterar = podeAlterar && !editando && (
    <Button type="button" variant="secondary" size="sm" onClick={abrir} className="ml-3">
      Alterar
    </Button>
  )

  return (
    <>
      <Dado rotulo="Manejo">
        {editando && manejos.length > 1 ? (
          <Seletor
            rotulo="Manejo"
            valor={manejo}
            opcoes={manejos.map((m) => ({ valor: m, texto: textoDoManejo(m) }))}
            aoEscolher={(v) => setManejo(v as ManejoZarc)}
          />
        ) : (
          <>
            {textoDoManejo(manejoAtual)}
            {botaoAlterar}
          </>
        )}
      </Dado>
      <Dado rotulo="Nível de manejo">
        {editando && niveis.length > 1 ? (
          <Seletor
            rotulo="Nível de manejo"
            valor={String(nivel)}
            opcoes={niveis.map((n) => ({ valor: String(n), texto: `Nível ${n}` }))}
            aoEscolher={(v) => setNivel(Number(v) as NivelManejoZarc)}
          />
        ) : (
          nivelTexto
        )}
        {editando && (
          <span className="mt-3 flex flex-wrap items-center gap-2 font-normal">
            {/* Grupo só, colunas iguais: o principal cheio, o Cancelar com borda. */}
            <span className="grid auto-cols-fr grid-flow-col gap-2">
              <Button
                type="button"
                size="sm"
                loading={salvar.isPending}
                onClick={gravar}
                aria-describedby={salvar.isError ? erroId : undefined}
              >
                Salvar manejo
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setEditando(false)}
              >
                Cancelar
              </Button>
            </span>
            {salvar.isError && (
              <span
                id={erroId}
                role="alert"
                className="text-meta text-destructive-strong w-full font-medium"
              >
                {mensagemDoErroZarc(
                  salvar.error,
                  'Não foi possível salvar o manejo. Tente de novo.',
                )}
              </span>
            )}
          </span>
        )}
      </Dado>
    </>
  )
}

function Seletor({
  rotulo,
  valor,
  opcoes,
  aoEscolher,
}: {
  readonly rotulo: string
  readonly valor: string
  readonly opcoes: readonly { valor: string; texto: string }[]
  readonly aoEscolher: (valor: string) => void
}) {
  return (
    <Select value={valor} onValueChange={aoEscolher}>
      <SelectTrigger aria-label={rotulo} className="w-full sm:max-w-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {opcoes.map((opcao) => (
          <SelectItem key={opcao.valor} value={opcao.valor}>
            {opcao.texto}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
