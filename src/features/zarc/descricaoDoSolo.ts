/**
 * O que cada grupo de solo do ZARC quer dizer, para o técnico escolher sem decorar a sigla.
 *
 * Códigos vindos do backend: 1 a 3 são os tipos de solo (IN SPA/MAPA nº 2/2021, argila de 0 a 50 cm);
 * 11 a 16 são as classes AD1 a AD6 (IN SPA/MAPA nº 1/2022, arts. 2º e 3º, em mm de água por cm de solo).
 * As mesmas faixas estão no SoilGroupClassifier do backend.
 */
const DESCRICAO_POR_CODIGO: Readonly<Record<number, string>> = {
  1: 'Argila de 10% a 15% (0 a 50 cm)',
  2: 'Argila de 15% a 35% (0 a 50 cm)',
  3: 'Argila de 35% ou mais (0 a 50 cm)',
  11: 'Guarda menos água: de 0,34 a 0,46 mm por cm de solo',
  12: 'De 0,46 a 0,61 mm de água por cm de solo',
  13: 'De 0,61 a 0,80 mm de água por cm de solo',
  14: 'De 0,80 a 1,06 mm de água por cm de solo',
  15: 'De 1,06 a 1,40 mm de água por cm de solo',
  16: 'Guarda mais água: 1,40 mm ou mais por cm de solo',
}

/** Descrição do grupo de solo pelo código; indefinida para código que o front não conhece. */
export function descricaoDoSolo(codigo: number): string | undefined {
  return DESCRICAO_POR_CODIGO[codigo]
}
