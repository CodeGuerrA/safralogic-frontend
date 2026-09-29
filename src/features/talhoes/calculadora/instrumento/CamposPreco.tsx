import { Registrador } from './Registrador'
import type { CampoNumerico, EntradasCalculadora, Montagem } from './entradas'
import { CLASSE_GRUPO, CLASSE_LEGENDA } from './painel'

interface CamposPrecoProps {
  readonly idPrefixo: string
  /** "calcário" ou "gesso", como aparece nos rótulos. */
  readonly produto: string
  readonly campoPreco: CampoNumerico
  readonly campoFrete: CampoNumerico
  readonly entradas: EntradasCalculadora
  readonly alterar: (mudanca: Partial<EntradasCalculadora>) => void
  readonly erros: Montagem<unknown>['erros']
}

/**
 * Preço e frete do corretivo (CALC-10), para o custo por hectare e do talhão. Os dois
 * são opcionais e nascem em branco: preço é do fornecedor, como o PRNT é do calcário.
 */
export function CamposPreco({
  idPrefixo,
  produto,
  campoPreco,
  campoFrete,
  entradas,
  alterar,
  erros,
}: CamposPrecoProps) {
  return (
    <fieldset className={CLASSE_GRUPO}>
      <legend className={CLASSE_LEGENDA}>Custo da correção</legend>
      <p className="text-muted-foreground text-xs leading-relaxed">
        Opcional. Com o preço, o visor mostra quanto a correção vai custar por hectare e
        no talhão, sobre a dose que se compra.
      </p>
      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
        <Registrador
          id={`${idPrefixo}-preco`}
          rotulo={`Preço do ${produto}`}
          unidade="R$/t"
          exemplo="opcional"
          faixa="maior que 0"
          valor={entradas[campoPreco]}
          aoMudar={(valor) => alterar({ [campoPreco]: valor })}
          erro={erros[campoPreco]}
          ajuda="Do fornecedor, por tonelada do produto. Não há valor padrão."
        />
        <Registrador
          id={`${idPrefixo}-frete`}
          rotulo="Frete até a propriedade"
          unidade="R$/t"
          exemplo="opcional"
          valor={entradas[campoFrete]}
          aoMudar={(valor) => alterar({ [campoFrete]: valor })}
          erro={erros[campoFrete]}
          ajuda="Soma ao preço: o custo usa o preço posto na propriedade."
        />
      </div>
    </fieldset>
  )
}
