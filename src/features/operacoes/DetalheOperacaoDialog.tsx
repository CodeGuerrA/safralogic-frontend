import {
  CircleCheck,
  CircleCheckBig,
  Clock,
  LandPlot,
  Pencil,
  RotateCcw,
  Trash2,
  User,
  Warehouse,
} from 'lucide-react'
import type { Fazenda, Operacao, Produtor, Talhao } from '@/api/tipos'
import { formatarArea, formatarMoeda } from '@/lib/formatadores'
import { APARENCIA_OPERACAO } from './aparencia'
import { linhasDoZarcDaOperacao } from '@/features/zarc/zarcDaOperacao'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

interface DetalheOperacaoDialogProps {
  /** `null` fecha o diálogo — é a seleção que controla a abertura. */
  readonly operacao: Operacao | null
  readonly talhao?: Talhao
  readonly fazenda?: Fazenda
  readonly produtor?: Produtor
  readonly aoFechar: () => void
  readonly aoEditar?: () => void
  /** Finalizada é só leitura: no lugar de Editar, ela oferece reabrir. */
  readonly aoReabrir?: () => void
  /** Pendente: abre o passo de finalizar, que pede o relato do que foi feito. */
  readonly aoFinalizar?: () => void
  readonly aoExcluir?: () => void
  /** Safra encerrada ou registro sem safra: a janela só lê, sem Editar, Reabrir nem Excluir. */
  readonly somenteLeitura?: boolean
}

/** Linha de contexto: ícone, rótulo pequeno e o valor em destaque. */
function ItemContexto({
  icone: Icone,
  rotulo,
  valor,
}: {
  readonly icone: typeof User
  readonly rotulo: string
  readonly valor: string
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="bg-muted text-muted-foreground mt-0.5 grid size-7 shrink-0 place-items-center rounded-md">
        <Icone className="size-3.5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-muted-foreground text-xs">{rotulo}</p>
        <p className="truncate text-sm font-medium">{valor}</p>
      </div>
    </div>
  )
}

/** Converte '2026-08-20' em '20/08/2026' sem passar por Date (e sem fuso). */
function formatarDataBr(iso: string) {
  const [ano, mes, dia] = iso.split('-')
  return dia && mes && ano ? `${dia}/${mes}/${ano}` : iso
}

/** "12/10/2026 às 07:00", ou só a data quando a operação não tem hora. */
function dataEHora(data: string, hora?: string | null) {
  const comHora = hora ? ` às ${hora}` : ''
  return `${formatarDataBr(data)}${comHora}`
}

/**
 * Detalhe da operação, aberto ao clicar na pílula do calendário.
 *
 * Mostra a cadeia produtor → fazenda → talhão porque o calendário é de todos os
 * talhões: sem ela o usuário vê uma operação e não sabe de quem nem de onde é.
 * Campos vazios são omitidos em vez de virarem linha com travessão.
 */
export function DetalheOperacaoDialog({
  operacao,
  talhao,
  fazenda,
  produtor,
  aoFechar,
  aoEditar,
  aoReabrir,
  aoFinalizar,
  aoExcluir,
  somenteLeitura = false,
}: DetalheOperacaoDialogProps) {
  if (!operacao) return null

  const { rotulo, cor, icone: IconeTipo } = APARENCIA_OPERACAO[operacao.type]
  const ehColheita = operacao.type === 'HARVESTING'
  const concluida = operacao.status === 'COMPLETED'

  /*
   * Só entra na lista o que tem valor: linha com travessão ocupa espaço e não
   * informa nada. Colheita e aplicação têm campos diferentes, então o tipo
   * decide o que sequer é perguntado.
   */
  const extras: { rotulo: string; valor: string }[] = [
    ...(ehColheita
      ? [
          { rotulo: 'Variedade', valor: operacao.variedadeCultura ?? '' },
          {
            rotulo: 'Estimativa',
            valor: operacao.estimativaProdutividade
              ? `${operacao.estimativaProdutividade} sc/ha`
              : '',
          },
          {
            rotulo: 'Umidade do grão',
            valor: operacao.umidadeGraos ? `${operacao.umidadeGraos}%` : '',
          },
          { rotulo: 'Destino', valor: operacao.destino ?? '' },
        ]
      : [
          { rotulo: 'Produto', valor: operacao.produto ?? '' },
          { rotulo: 'Dosagem', valor: operacao.dosagem ?? '' },
        ]),
    { rotulo: 'Área', valor: operacao.area ? formatarArea(operacao.area) : '' },
    { rotulo: 'Equipamento', valor: operacao.equipamento ?? '' },
    { rotulo: 'Operador', valor: operacao.operador ?? '' },
    {
      rotulo: 'Custo',
      valor: operacao.custo == null ? '' : formatarMoeda(operacao.custo),
    },
    // O que o ZARC disse da data quando o plantio foi gravado: só vem no plantio.
    ...linhasDoZarcDaOperacao(operacao.zarc),
  ].filter((linha) => linha.valor !== '')

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && aoFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5">
            {/*
              A cor do tipo vem do mesmo mapa que pinta a pílula no calendário,
              então o que foi clicado e o que abriu se reconhecem de imediato.
              Sem o gradiente vibrante do sistema antigo: destoaria do resto.
            */}
            <span
              className="grid size-8 shrink-0 place-items-center rounded-lg text-white"
              style={{ backgroundColor: cor }}
            >
              <IconeTipo className="size-4" aria-hidden />
            </span>
            {rotulo}
            {concluida && (
              <Badge variant="success">
                <CircleCheck className="size-3.5" aria-hidden />
                Concluída
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            {somenteLeitura
              ? 'Registro de safra encerrada ou sem safra: só leitura.'
              : concluida
                ? 'Operação já realizada — o registro não pode ser reagendado.'
                : 'Operação pendente. Você pode editar ou arrastar no calendário para remarcar.'}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Na leitura da ficha do talhão o contexto já está na tela: só entra o que veio. */}
          {(!somenteLeitura || produtor) && (
            <ItemContexto icone={User} rotulo="Produtor" valor={produtor?.name ?? '—'} />
          )}
          {(!somenteLeitura || fazenda) && (
            <ItemContexto
              icone={Warehouse}
              rotulo="Fazenda"
              valor={fazenda?.name ?? '—'}
            />
          )}
          {(!somenteLeitura || talhao) && (
            <ItemContexto icone={LandPlot} rotulo="Talhão" valor={talhao?.name ?? '—'} />
          )}
          <ItemContexto
            icone={Clock}
            rotulo="Data / Hora"
            valor={dataEHora(operacao.date, operacao.hora)}
          />
        </div>

        {extras.length > 0 && (
          <dl className="border-border mt-5 grid grid-cols-1 gap-x-6 gap-y-2.5 border-t pt-4 sm:grid-cols-2">
            {extras.map((linha) => (
              <div
                key={linha.rotulo}
                className="flex items-baseline justify-between gap-3"
              >
                <dt className="text-muted-foreground text-xs">{linha.rotulo}</dt>
                <dd className="truncate text-sm font-medium">{linha.valor}</dd>
              </div>
            ))}
          </dl>
        )}

        {concluida && operacao.completionNotes && (
          <dl className="border-border mt-5 border-t pt-4">
            <div className="space-y-1">
              <dt className="text-muted-foreground text-xs">O que foi feito</dt>
              <dd className="text-sm font-medium break-words whitespace-pre-line">
                {operacao.completionNotes}
              </dd>
            </div>
          </dl>
        )}

        <DialogFooter className="mt-6">
          {/*
            Excluir à esquerda, longe de Editar: são ações de peso muito
            diferente e um clique errado aqui apaga registro de campo.
          */}
          {!somenteLeitura && aoExcluir && (
            <Button
              variant="destructive"
              size="sm"
              onClick={aoExcluir}
              className="sm:mr-auto"
            >
              <Trash2 aria-hidden />
              Excluir
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={aoFechar}>
            Fechar
          </Button>
          {!somenteLeitura && concluida && aoReabrir && (
            <Button size="sm" onClick={aoReabrir}>
              <RotateCcw aria-hidden />
              Reabrir operação
            </Button>
          )}
          {!somenteLeitura && !concluida && aoEditar && (
            <Button variant="secondary" size="sm" onClick={aoEditar}>
              <Pencil aria-hidden />
              Editar
            </Button>
          )}
          {!somenteLeitura && !concluida && aoFinalizar && (
            <Button size="sm" onClick={aoFinalizar}>
              <CircleCheckBig aria-hidden />
              Finalizar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
