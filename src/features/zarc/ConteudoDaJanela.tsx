import { Link } from 'react-router-dom'
import { Mountain, SearchX, Sprout } from 'lucide-react'
import type { JanelaPlantio } from '@/api/tipos'
import { Aviso } from '@/components/Aviso'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import type { ContextoDaJanela } from './contextoDaJanela'
import { JanelaDisponivel } from './JanelaDisponivel'
import { SeletorDeSolo } from './SeletorDeSolo'

/**
 * Por que falta o grupo de solo, nas palavras de quem usa. Laudo que já tem a argila não pede outro laudo: pede o
 * grupo, porque o silte e a areia que a classe AD usa não estão nele. Servidor antigo (sem o motivo) mantém a frase geral.
 */
function faltaDoSolo(motivo: JanelaPlantio['soilDataGap']): string {
  if (motivo === 'MISSING_FRACTIONS') {
    return 'O laudo de solo do talhão traz a argila, mas não o silte e a areia, que o ZARC usa para saber o grupo de solo desta cultura. Escolha o grupo abaixo.'
  }
  if (motivo === 'NO_LAB_TEXTURE') {
    return 'Nenhum laudo deste talhão traz a argila, o silte e a areia que o ZARC usa para saber o grupo de solo (camada de 0 a 40 cm; para os tipos por argila, de 0 a 50 cm). Envie o laudo ou escolha o grupo abaixo.'
  }
  return 'Falta o grupo de solo do talhão. O ZARC calcula o grupo pela argila, o silte e a areia do laudo de solo (camada de 0 a 40 cm; para os tipos por argila, de 0 a 50 cm). Envie o laudo ou escolha o grupo abaixo.'
}

/** O que a janela mostra para cada situação do ZARC: o aviso do que falta, ou a régua quando há janela. */
export function ConteudoDaJanela(props: ContextoDaJanela) {
  const { janela, fazendaId, aoDefinirCultura } = props

  switch (janela.status) {
    case 'SOURCE_NOT_LOADED':
      return (
        <Aviso
          className="py-8"
          icone={SearchX}
          titulo="A tabela do ZARC ainda não está disponível"
          texto="Ela é carregada pelo administrador do sistema. Peça a ele para ativar a importação do ZARC."
        />
      )
    case 'CROP_NOT_SET':
      return (
        <Aviso
          className="py-8"
          icone={Sprout}
          titulo="Este talhão está sem cultura"
          texto="Informe a cultura do talhão para ver em quais períodos o plantio tem menos risco."
          acao={
            aoDefinirCultura && (
              <Button variant="secondary" onClick={aoDefinirCultura}>
                Informar a cultura
              </Button>
            )
          }
        />
      )
    case 'CROP_NOT_ZONED':
      return (
        <Aviso
          className="py-8"
          icone={SearchX}
          titulo={`Sem janela de plantio para ${janela.cropText ?? 'esta cultura'}`}
          texto="O sistema mostra a janela de soja, milho, feijão, trigo, algodão, arroz e café. Se a cultura é uma delas, confira como ela está escrita no talhão."
          acao={
            aoDefinirCultura && (
              <Button variant="secondary" onClick={aoDefinirCultura}>
                Conferir a cultura
              </Button>
            )
          }
        />
      )
    case 'MUNICIPALITY_NOT_FOUND':
      return (
        <Aviso
          className="py-8"
          icone={SearchX}
          titulo="Não achamos o município da fazenda no ZARC"
          texto="Confira o nome da cidade e a UF no cadastro da fazenda: o zoneamento é feito por município."
          acao={
            fazendaId !== undefined && (
              <Link
                to={`/fazendas/${fazendaId}`}
                className={buttonVariants({ variant: 'secondary' })}
              >
                Conferir a fazenda
              </Link>
            )
          }
        />
      )
    case 'SOIL_DATA_MISSING':
      return (
        <div className="space-y-4">
          <p className="text-corpo">{faltaDoSolo(janela.soilDataGap)}</p>
          <SeletorDeSolo {...props} />
        </div>
      )
    case 'SOIL_NOT_ZONABLE':
      return (
        <Aviso
          className="py-8"
          icone={Mountain}
          titulo="O solo deste talhão não tem indicação no ZARC"
          texto="A textura é arenosa demais: com menos de 10% de argila, ou água disponível abaixo de 0,34 mm por cm, o solo fica fora dos tipos e das classes do zoneamento, e o ZARC não publica janela de plantio para ele. Se a textura do laudo parece errada, confira o laudo de solo do talhão."
        />
      )
    case 'NO_WINDOW':
      return (
        <div className="space-y-4">
          <p className="text-corpo">
            O ZARC não indica plantio de {janela.cropText ?? 'esta cultura'}
            {janela.municipality
              ? ` em ${janela.municipality.name}, ${janela.municipality.uf}`
              : ''}{' '}
            para este solo.
          </p>
          {janela.soilOptions.length > 0 && <SeletorDeSolo {...props} />}
        </div>
      )
    case 'AVAILABLE':
      return <JanelaDisponivel {...props} />
  }
}
