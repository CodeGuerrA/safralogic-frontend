import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { calcularCalagemMg, listarCulturasCalagem, salvarCalagemMg } from '@/api/recursos'
import type { CulturaCalagem } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import { CampoArgila } from './CampoArgila'
import { CamposAmostra } from './CamposAmostra'
import { CamposCalcario } from './CamposCalcario'
import { CLASSE_SUPERFICIE_PAINEL } from './PaineisAmostra'
import { Registrador } from './Registrador'
import { OrigemDaCultura } from './OrigemDaCultura'
import { comoDigitado, montarCalagemMg } from './entradas'
import { leituraCalagemMg } from './leituras'
import { origemPelaCultura } from './origemPelaCultura'
import { CLASSE_GRUPO, CLASSE_LEGENDA, CLASSE_SELECT, type PropsPainel } from './painel'
import { usePainelAoVivo } from './usePainelAoVivo'

/** As culturas por grupo, na ordem do Quadro 8.1. */
/** Resumo da cultura escolhida: mt e X do quadro, o limite por aplicação e a nota, quando houver. */
function ajudaDaCultura(cultura: CulturaCalagem) {
  const partes = [
    `${cultura.label}: mt ${cultura.maxAluminumSaturation}% e X ${comoDigitado(cultura.requiredCalciumMagnesium)} cmolc/dm³.`,
  ]
  if (cultura.maxDosePerApplicationTons != null) {
    const limite = comoDigitado(cultura.maxDosePerApplicationTons)
    partes.push(`O manual limita a ${limite} t/ha de calcário por aplicação.`)
  }
  if (cultura.note) partes.push(`${cultura.note}.`)
  return partes.join(' ')
}

function porGrupo(culturas: readonly CulturaCalagem[]): [string, CulturaCalagem[]][] {
  const grupos = new Map<string, CulturaCalagem[]>()
  for (const cultura of culturas) {
    grupos.set(cultura.group, [...(grupos.get(cultura.group) ?? []), cultura])
  }
  return [...grupos.entries()]
}

/**
 * Calagem pela neutralização do Al e elevação de Ca+Mg (5ª Aproximação, MG):
 * NC = Y [Al − (mt × t/100)] + [X − (Ca + Mg)]. A cultura do Quadro 8.1 preenche
 * mt e X, que continuam editáveis (o manual admite que faltam calibrações).
 */
export function PainelCalagemMg({
  talhaoId,
  camadaLaudoId,
  uf,
  entradas,
  alterar,
  aoLer,
  padroesDaCultura,
}: PropsPainel) {
  const montagem = useMemo(() => montarCalagemMg(entradas, uf), [entradas, uf])
  const culturas = useQuery({
    queryKey: ['culturas-calagem'],
    queryFn: listarCulturasCalagem,
    staleTime: Infinity,
  })
  const cultura = culturas.data?.find((c) => c.code === entradas.limingCrop)
  const origemCultura = origemPelaCultura(
    padroesDaCultura,
    'limingCrop',
    entradas.limingCrop,
  )

  usePainelAoVivo({
    chave: 'calagem-mg',
    talhaoId,
    camadaLaudoId,
    montagem,
    calcular: calcularCalagemMg,
    salvar: salvarCalagemMg,
    ler: leituraCalagemMg,
    aoLer,
  })

  function escolherCultura(codigo: string) {
    const escolhida = culturas.data?.find((c) => c.code === codigo)
    alterar(
      escolhida
        ? {
            limingCrop: codigo,
            maxAluminumSaturation: comoDigitado(escolhida.maxAluminumSaturation),
            requiredCalciumMagnesium: comoDigitado(escolhida.requiredCalciumMagnesium),
          }
        : { limingCrop: '' },
    )
  }

  return (
    <div className={CLASSE_SUPERFICIE_PAINEL}>
      <CamposAmostra
        entradas={entradas}
        alterar={alterar}
        erros={montagem.erros}
        exigidos={['aluminum']}
      />

      <fieldset className={CLASSE_GRUPO}>
        <legend className={CLASSE_LEGENDA}>
          Capacidade-tampão (Y), camada de 0–20 cm
        </legend>
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <div className="sm:col-span-2 sm:max-w-sm">
            <Registrador
              id="mg-prem"
              rotulo="P-remanescente"
              unidade="mg/L"
              faixa="de 0 a 60"
              exemplo="9,4"
              valor={entradas.remainingPhosphorus}
              aoMudar={(valor) => alterar({ remainingPhosphorus: valor })}
              erro={montagem.erros.remainingPhosphorus}
              ajuda="O manual prefere o P-rem para o Y: ele reflete a mineralogia e a matéria orgânica, não só a argila."
            />
          </div>
          <CampoArgila
            id="mg-argila"
            rotulo="Argila (0–20 cm)"
            valor={entradas.limingClayContent}
            unidade={entradas.limingClayUnit}
            aoMudarValor={(valor) => alterar({ limingClayContent: valor })}
            aoMudarUnidade={(limingClayUnit) => alterar({ limingClayUnit })}
            erro={montagem.erros.limingClayContent}
            ajuda="Usada para o Y só quando o P-rem não é informado."
          />
        </div>
      </fieldset>

      <fieldset className={CLASSE_GRUPO}>
        <legend className={CLASSE_LEGENDA}>Cultura (Quadro 8.1)</legend>
        <div className="space-y-1.5">
          <Label htmlFor="mg-cultura">Cultura</Label>
          <select
            id="mg-cultura"
            value={entradas.limingCrop}
            onChange={(evento) => escolherCultura(evento.target.value)}
            disabled={!culturas.data}
            aria-describedby="mg-cultura-ajuda"
            className={CLASSE_SELECT}
          >
            <option value="">
              {culturas.isError
                ? 'Quadro indisponível: informe mt e X'
                : 'Escolha para preencher mt e X'}
            </option>
            {porGrupo(culturas.data ?? []).map(([grupo, itens]) => (
              <optgroup key={grupo} label={grupo}>
                {itens.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <p
            id="mg-cultura-ajuda"
            className="text-muted-foreground space-y-1 text-xs leading-relaxed"
          >
            <OrigemDaCultura origem={origemCultura} />
            {cultura
              ? ajudaDaCultura(cultura)
              : 'Os valores do quadro preenchem os campos abaixo; você pode ajustá-los.'}
          </p>
        </div>
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Registrador
            id="mg-mt"
            rotulo="Saturação por Al tolerada (mt)"
            unidade="%"
            faixa="de 0 a 100"
            valor={entradas.maxAluminumSaturation}
            aoMudar={(valor) => alterar({ maxAluminumSaturation: valor })}
            erro={montagem.erros.maxAluminumSaturation}
            ajuda="A saturação por Al que a cultura suporta sem perder produção."
          />
          <Registrador
            id="mg-x"
            rotulo="Ca+Mg exigido (X)"
            unidade="cmolc/dm³"
            faixa="até 5"
            valor={entradas.requiredCalciumMagnesium}
            aoMudar={(valor) => alterar({ requiredCalciumMagnesium: valor })}
            erro={montagem.erros.requiredCalciumMagnesium}
            ajuda="O teor mínimo de Ca+Mg que a cultura exige no solo."
          />
        </div>
      </fieldset>

      <CamposCalcario entradas={entradas} alterar={alterar} erros={montagem.erros} />
    </div>
  )
}
