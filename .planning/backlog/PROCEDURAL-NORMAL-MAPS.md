# Backlog GSD — normal map junto da textura procedural

Estado: NM-01/NM-02 entregues para areia e pedra na PR #29; ver [nota de implementação](PROCEDURAL-NORMAL-MAPS-IMPLEMENTATION.md). NM-03/NM-04 seguem planejados.
Não reabre o MVP verificado da Fase 04 nem bloqueia o piloto da Fase 09 ou o Desktop.

## Por que e onde entra

O gerador mantém a saída RGBA determinística e pode também gerar um normal map
para areia e pedra. A prévia RGB do mapa não altera o documento. O preview voxel
continua aplicando iluminação por face e não consome normal maps.

## Experiência proposta

No painel de geração, **Gerar normal map** é opcional. A mesma receita retorna
a cor (albedo) e, quando solicitado, o normal map alinhado pixel a pixel.
Apresentar uma prévia e controle de intensidade. Exportar
`material.png` e `material_normal.png` na resolução nativa, sem interpolar.
A cor segue intacta, inclusive se gerar só o normal map posteriormente.

O relevo deve vir de um campo derivado da estrutura da receita, e não da
luminosidade da cor final. Um veio escuro pode ser só cor. Começar com dois
materiais contrastantes: **areia 16×16** de relevo suave, sem faixas artificiais,
e **pedra 16×16**, em que o relevo fica perceptível com uma luz lateral.
Aplicar intensidade zero como superfície plana.

## Sequência e critérios de aceitação

- **NM-01 — Dados e determinismo.** Derivar altura escalar dos sinais do material
  no worker, com algoritmo versionado. Mesma receita, seed, resolução,
  versão e intensidade geram os mesmos pixels do normal map em Linux/macOS;
  os hashes RGBA das texturas existentes não mudam com a opção ligada.
  Começar por areia/pedra; demais presets entram após validar o comportamento.
- **NM-02 — Bordas, orientação e exportação.** Para materiais repetíveis,
  calcular vizinhos com wrap nos dois eixos e testar a junção de 2×2 blocos.
  Áreas transparentes do albedo não influenciam o vizinho opaco e recebem
  normal plana. A máscara de transparência continua no PNG de cor; não
  presumir que o motor leia alpha da normal. Usar PNG RGB linear e
  espaço tangente com +Y no primeiro recorte, testar rampas assimétricas
  nos dois eixos e documentar a orientação. Testar região plana com
  `(128,128,255)`, mesma resolução, posição e escala nos dois PNGs.
  Referência de convenção: [glTF 2.0, normal texture](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#reference-material-normaltextureinfo).
- **NM-03 — Preview sob luz.** Mostrar a diferença com e sem normal map
  na mesma textura, com uma luz móvel e sem alterar geometria ou arquivo de
  cor. O preview pode começar em um plano; usar o cubo só depois de testar
  a orientação e espelhamento de cada face. Sem WebGL, preview RGB e
  exportação continuam disponíveis.
- **NM-04 — Revisão e consumo.** Se persistir na Biblioteca, vincular
  derivado à revisão/receita/versão de origem e indicar quando está
  desatualizado após edição. Confirmar a orientação e a leitura como dados
  lineares no consumidor escolhido antes de declarar integração. Exportação
  de um derivado da revisão nunca substitui o albedo nem aplica mudanças
  automaticamente ao motor.

Fora do primeiro recorte: inferir relevo de PNG importado ou pintado (seria
uma aproximação), mapas de rugosidade, exportador PBR completo, atualização
automática de assets no jogo. Ampliar esses itens apenas mediante priorização.
