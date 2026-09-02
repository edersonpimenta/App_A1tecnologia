/**
 * Comparativo de arquitetura reutilizável — seção 5.5 do briefing ("ex.:
 * GPON com ONT x AP em corredor... como bloco reutilizável"). Pontos de
 * comparação padrão do setor; a Antena1 deve revisar/ajustar os argumentos
 * com seus próprios números antes de usar em propostas reais — trocar aqui
 * não exige mudar nenhuma tela, é o mesmo bloco em toda proposta que o
 * incluir.
 */
export interface ArchitectureComparisonRow {
  aspect: string;
  wifiCorridor: string;
  gponOnt: string;
}

export const GPON_VS_WIFI_CORRIDOR_COMPARISON: ArchitectureComparisonRow[] = [
  {
    aspect: "Velocidade por UH",
    wifiCorridor: "Compartilhada entre os quartos vizinhos ao mesmo AP; cai com a distância e paredes",
    gponOnt: "Dedicada por UH — não depende de quantos hóspedes estão conectados no corredor",
  },
  {
    aspect: "Segurança e isolamento",
    wifiCorridor: "Hóspedes na mesma célula de Wi-Fi compartilham o mesmo meio de transmissão",
    gponOnt: "Cada ONT é um ponto fisicamente isolado — sem esse tipo de exposição",
  },
  {
    aspect: "Escopo de obra",
    wifiCorridor: "Menos cabeamento (a fibra/cabo para no corredor)",
    gponOnt: "Fibra até dentro da UH — mais infraestrutura e mais dias de instalação",
  },
  {
    aspect: "Escalabilidade",
    wifiCorridor: "Satura conforme cresce o nº de dispositivos por hóspede (hoje 3 a 5, em média)",
    gponOnt: "Cada UH tem seu próprio link — upgrade é pontual, não afeta o andar inteiro",
  },
  {
    aspect: "Manutenção",
    wifiCorridor: "Um AP com defeito derruba vários quartos ao mesmo tempo",
    gponOnt: "Falha fica isolada na UH afetada",
  },
  {
    aspect: "Investimento inicial",
    wifiCorridor: "Menor",
    gponOnt: "Maior — compensado por menor custo de retrabalho/expansão ao longo do contrato",
  },
];
