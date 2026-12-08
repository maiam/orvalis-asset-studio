# MOB-01: canvas prioritário em telas de toque

Em touch estreito, ou em paisagem curta de telefone, Arquivos e Propriedades
abrem um por vez por cima da área de trabalho, sem recalcular a largura do
canvas. As ferramentas ficam numa faixa estreita rolável com ícones já
existentes. A timeline começa recolhida e pode ser aberta por botão nativo,
sem recriar frames ou mexer no documento. Os botões principais têm alvos
de pelo menos 44 × 44 px. A interface de mouse/desktop fica inalterada.

A rodada não altera gestos de desenho, zoom, arquivos salvos ou lógica de
exportação. O aviso de navegador continua sob o comportamento da base.

## Verificação

Chromium local/Linux, Playwright sem retries, com toque:
- Retrato 390×720: Arquivos/Propriedades alternam sem reduzir o canvas;
  a timeline abre/recolhe, os alvos principais medem 44 px ou mais.
- Retrato estreito 360×640: cabe sem rolagem horizontal e mantém acesso a
  Créditos; paisagem 844×390: preserva o PNG e o estado não salvo após girar.
- Desktop: sem modo compacto, com a timeline original aberta.
- Regressões: aviso iPhone, catálogo e linha de base MOB-00. O teste inicial
  flagrou o atalho de teclado interceptando a timeline; o layout final
  reserva as extremidades para esses indicadores, sem esconder os atalhos.

A validação em Safari no iPhone físico e Chrome no Android físico permanece
no aceite mobile. CI oficial e autorização de mesclagem são etapas separadas.
