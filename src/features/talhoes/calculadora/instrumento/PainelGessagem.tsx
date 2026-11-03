import { useMemo, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  calcularGessagem,
  calcularGessagemBoletim100,
  listarCulturasGessoBoletim100,
  salvarGessagem,
  salvarGessagemBoletim100,
} from '@/api/recursos'
import type { CicloCultura, MetodoGesso, UnidadeCation } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import { CLASSE_SUPERFICIE_PAINEL } from './PaineisAmostra'
import { CampoArgila } from './CampoArgila'
import { CamposPreco } from './CamposPreco'
import { OrigemDaCultura } from './OrigemDaCultura'
import { Registrador } from './Registrador'
import {
  montarGessagem,
  montarGessagemBoletim100,
  type EntradasCalculadora,
  type Montagem,
} from './entradas'
import { avisoAtipico, textoFaixa, useFaixasPlausiveis } from './faixas'
import { leituraGessagem } from './leituras'
import { origemPelaCultura } from './origemPelaCultura'
import {
  CLASSE_GRUPO,
  CLASSE_LEGENDA,
  CLASSE_SELECT,
  ROTULO_UNIDADE_CATION,
  type PropsPainel,
} from './painel'
import { usePainelAoVivo } from './usePainelAoVivo'

const MANUAIS: readonly { id: MetodoGesso; titulo: string; descricao: string }[] = [
  {
    id: 'GYPSUM_CLAY_CONTENT',
    titulo: 'Circular Técnica 32',
    descricao: 'Embrapa Cerrados: 50 ou 75 × argila (%)',
  },
  {
    id: 'GYPSUM_BOLETIM_100',
    titulo: 'Boletim 100',
    descricao: 'IAC, São Paulo: 6 × argila (g/kg)',
  },
]

/**
 * Gessagem pela argila, pelo manual que o agrônomo escolher: a Circular Técnica 32
 * (Cerrado) ou o Boletim 100 (SP). Abre no manual da região e diz isso em texto.
 * Argila, área e a camada de 20–40 cm valem para os dois; o critério de indicação
 * e a dose são de cada manual e chegam do backend na fita.
 */
export function PainelGessagem(props: PropsPainel) {
  const { entradas, alterar, gessoDaRegiao } = props
  return (
    <div className={CLASSE_SUPERFICIE_PAINEL}>
      <fieldset className={CLASSE_GRUPO}>
        <legend className={CLASSE_LEGENDA}>Manual do gesso</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {MANUAIS.map((manual) => (
            <label
              key={manual.id}
              className="border-border bg-card has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-primary/30 flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 transition-[border-color,background-color] duration-150 has-focus-visible:ring-4"
            >
              <input
                type="radio"
                name="manual-gesso"
                value={manual.id}
                checked={entradas.gypsumMethod === manual.id}
                onChange={() => alterar({ gypsumMethod: manual.id })}
                className="accent-primary focus-visible:ring-ring mt-1 size-4 shrink-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
              />
              <span className="space-y-0.5">
                <span className="text-foreground block text-sm font-semibold">
                  {manual.titulo}
                </span>
                <span className="text-muted-foreground block text-xs">
                  {manual.descricao}
                </span>
                {gessoDaRegiao === manual.id && (
                  <span className="text-primary block text-xs font-medium">
                    método da região
                  </span>
                )}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {entradas.gypsumMethod === 'GYPSUM_BOLETIM_100' ? (
        <GessoBoletim100 {...props} />
      ) : (
        <GessoCircular32 {...props} />
      )}
    </div>
  )
}

/** CT 32: DG = 50 (anuais) ou 75 (perenes) × argila (%). */
function GessoCircular32({
  talhaoId,
  camadaLaudoId,
  uf,
  entradas,
  alterar,
  aoLer,
  padroesDaCultura,
}: PropsPainel) {
  const montagem = useMemo(() => montarGessagem(entradas, uf), [entradas, uf])
  const origemCiclo = origemPelaCultura(
    padroesDaCultura,
    'cropCycleType',
    entradas.cropCycleType,
  )
  usePainelAoVivo({
    chave: 'gessagem',
    talhaoId,
    camadaLaudoId,
    montagem,
    calcular: calcularGessagem,
    salvar: salvarGessagem,
    ler: leituraGessagem,
    aoLer,
  })

  return (
    <CamposGesso
      entradas={entradas}
      alterar={alterar}
      erros={montagem.erros}
      ajudaArgila="A Circular Técnica 32 pede a argila junto das amostras de 20–40 cm."
      cultura={
        <div className="space-y-1.5">
          <Label htmlFor="gesso-ciclo">Ciclo da cultura</Label>
          <select
            id="gesso-ciclo"
            value={entradas.cropCycleType}
            onChange={(evento) =>
              alterar({ cropCycleType: evento.target.value as CicloCultura | '' })
            }
            aria-describedby="gesso-ciclo-ajuda"
            className={CLASSE_SELECT}
          >
            <option value="">Escolha pela cultura</option>
            <option value="ANNUAL">Anual (50 × argila)</option>
            <option value="PERENNIAL">Perene (75 × argila)</option>
          </select>
          <p
            id="gesso-ciclo-ajuda"
            className="text-muted-foreground space-y-1 text-xs leading-relaxed"
          >
            <OrigemDaCultura origem={origemCiclo} />
            <span className="block">Anuais corrigem 20–60 cm; perenes, 20–80 cm.</span>
          </p>
        </div>
      }
    />
  )
}

/** Boletim 100: NG = 6 × argila (g/kg); a cultura só muda o limite de alumínio. */
function GessoBoletim100({
  talhaoId,
  camadaLaudoId,
  uf,
  entradas,
  alterar,
  aoLer,
  padroesDaCultura,
}: PropsPainel) {
  const montagem = useMemo(() => montarGessagemBoletim100(entradas, uf), [entradas, uf])
  const culturas = useQuery({
    queryKey: ['culturas-gesso-boletim-100'],
    queryFn: listarCulturasGessoBoletim100,
    staleTime: Infinity,
  })
  // Sem escolha, vale o critério geral, que o backend lista primeiro.
  const codigoCultura = entradas.gypsumCrop || (culturas.data?.[0]?.code ?? '')
  const cultura = culturas.data?.find((c) => c.code === codigoCultura)
  const origemCultura = origemPelaCultura(
    padroesDaCultura,
    'gypsumCrop',
    codigoCultura,
    (codigo) => culturas.data?.find((c) => c.code === codigo)?.label ?? codigo,
  )

  usePainelAoVivo({
    chave: 'gessagem-boletim-100',
    talhaoId,
    camadaLaudoId,
    montagem,
    calcular: calcularGessagemBoletim100,
    salvar: salvarGessagemBoletim100,
    ler: leituraGessagem,
    aoLer,
  })

  return (
    <CamposGesso
      entradas={entradas}
      alterar={alterar}
      erros={montagem.erros}
      ajudaArgila="Da mesma amostra de 20–40 cm. O Boletim 100 usa g/kg; em %, a conversão entra na fita."
      cultura={
        <div className="space-y-1.5">
          <Label htmlFor="gesso-cultura">Cultura</Label>
          <select
            id="gesso-cultura"
            value={codigoCultura}
            onChange={(evento) => alterar({ gypsumCrop: evento.target.value })}
            disabled={!culturas.data}
            aria-describedby="gesso-cultura-ajuda"
            className={CLASSE_SELECT}
          >
            {!culturas.data && (
              <option value="">
                {culturas.isError
                  ? 'Lista indisponível: vale o critério geral'
                  : 'Carregando…'}
              </option>
            )}
            {culturas.data?.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
          <p
            id="gesso-cultura-ajuda"
            className="text-muted-foreground space-y-1 text-xs leading-relaxed"
          >
            <OrigemDaCultura origem={origemCultura} />
            {cultura
              ? `${cultura.label}: o gesso é indicado com saturação por alumínio acima de ${cultura.maxAluminumSaturation}%.`
              : 'Café e alfafa toleram mais alumínio; as demais seguem o critério geral.'}
          </p>
        </div>
      }
    />
  )
}

interface CamposGessoProps {
  readonly entradas: EntradasCalculadora
  readonly alterar: (mudanca: Partial<EntradasCalculadora>) => void
  readonly erros: Montagem<unknown>['erros']
  readonly ajudaArgila: string
  /** O campo que muda com o manual: o ciclo (CT 32) ou a cultura (Boletim 100). */
  readonly cultura: ReactNode
}

/** Argila, área e a camada de 20–40 cm: os mesmos nos dois manuais. */
function CamposGesso({
  entradas,
  alterar,
  erros,
  ajudaArgila,
  cultura,
}: CamposGessoProps) {
  const faixasCalcio = useFaixasPlausiveis(entradas.calciumUnit)
  const faixaCalcio = faixasCalcio.get('CALCIUM')
  const unidadeCalcio = ROTULO_UNIDADE_CATION[entradas.calciumUnit]

  return (
    <>
      <fieldset className={CLASSE_GRUPO}>
        <legend className={CLASSE_LEGENDA}>Argila e cultura</legend>
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <CampoArgila
            id="gesso-argila"
            rotulo="Teor de argila"
            valor={entradas.clayContent}
            unidade={entradas.clayUnit}
            aoMudarValor={(valor) => alterar({ clayContent: valor })}
            aoMudarUnidade={(clayUnit) => alterar({ clayUnit })}
            erro={erros.clayContent}
            ajuda={ajudaArgila}
          />
          {cultura}
          <Registrador
            id="gesso-area"
            rotulo="Área a corrigir"
            unidade="ha"
            exemplo="opcional"
            valor={entradas.areaHectares}
            aoMudar={(valor) => alterar({ areaHectares: valor })}
            erro={erros.areaHectares}
            ajuda="Vem do cadastro do talhão; dá o total a comprar."
          />
        </div>
      </fieldset>

      <fieldset className={CLASSE_GRUPO}>
        <legend className={CLASSE_LEGENDA}>
          Camada de 20–40 cm, que decide a indicação
        </legend>
        <p className="text-muted-foreground text-xs leading-relaxed">
          Opcionais, mas sem eles a indicação fica indefinida — nunca “não precisa”.
        </p>
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
          <Registrador
            id="gesso-m"
            rotulo="Saturação por alumínio (m)"
            unidade="%"
            faixa="de 0 a 100"
            exemplo="opcional"
            valor={entradas.subsurfaceAluminumSaturation}
            aoMudar={(valor) => alterar({ subsurfaceAluminumSaturation: valor })}
            erro={erros.subsurfaceAluminumSaturation}
          />
          <Registrador
            id="gesso-ca"
            rotulo="Cálcio (Ca²⁺)"
            unidade={unidadeCalcio}
            exemplo="opcional"
            valor={entradas.subsurfaceCalcium}
            aoMudar={(valor) => alterar({ subsurfaceCalcium: valor })}
            faixa={textoFaixa(faixaCalcio)}
            erro={erros.subsurfaceCalcium}
            atipico={avisoAtipico(entradas.subsurfaceCalcium, faixaCalcio, unidadeCalcio)}
          />
          <div className="space-y-1.5">
            <Label htmlFor="gesso-unidade-ca">Unidade do cálcio</Label>
            <select
              id="gesso-unidade-ca"
              value={entradas.calciumUnit}
              onChange={(evento) =>
                alterar({ calciumUnit: evento.target.value as UnidadeCation })
              }
              className={CLASSE_SELECT}
            >
              <option value="CMOLC_DM3">cmolc/dm³</option>
              <option value="MMOLC_DM3">mmolc/dm³</option>
            </select>
          </div>
        </div>
      </fieldset>

      <CamposPreco
        idPrefixo="gesso"
        produto="gesso"
        campoPreco="gypsumPrice"
        campoFrete="gypsumFreight"
        entradas={entradas}
        alterar={alterar}
        erros={erros}
      />
    </>
  )
}
