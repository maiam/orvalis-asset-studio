# Arquitetura auditada — Fase 00

Baseline Piskel: 13ada0e22d71712cd5b06586c9a13a48a389689e. Nenhum motor foi
reescrito e nenhuma funcionalidade da Fase 01 foi iniciada.

## Estrutura observada

- Entrada: src/index.html e src/js/main.ts; interface HTML/CSS, Canvas e módulos TS.
- Modelo: src/js/model/Piskel.ts, Layer.ts e Frame.ts representam documento,
  camadas e frames. Os controladores em src/js/controller coordenam a interface.
- Renderização: src/js/rendering e processadores de frame; workers auxiliares.
- Histórico: src/js/service/HistoryService.ts; atalhos de undo/redo têm intervalo
  mínimo de 50ms, respeitado pelo cenário integrado de baseline.
- Persistência: src/js/service/storage/LocalStorageService.ts e
  src/js/database/PiskelDatabase.ts, com migração LocalStorage → IndexedDB.
- Bibliotecas clássicas vendorizadas: src/vendor-list.js; carregadas antes do bundle.
- Build: sprites → Vite 8 → scripts/partials.js, saída dest/prod. Plugins próprios
  em vite-plugins mantêm o bundle IIFE e composição HTML/CSS. Nomes de assets
  incluem timestamp: build bem-sucedido não implica saída binária determinística.
- Ferramentas: Biome, TypeScript, verificador de padrões e spec-check; Vitest no
  Chromium; integração e visual por Playwright; NW.js para empacotamento desktop.

## Limites desta fase

Fluxos de editor são verificados pela suíte de integração e pelo cenário 16x16;
comparação visual de referência é válida no container Linux fixado pelo upstream.
Empacotamento e distribuição desktop não foram executados nem aprovados.
A proposta de biblioteca/presets/procedural/voxel/IA continua sendo roadmap;
contratos desses módulos não foram implementados ou aprovados nesta fase.

## Remediação da Fase 00

Build usa Vite 8.4.0, compositor PNG local e verificador independente de RGBA/CSS.
As cópias de jQuery 3.7.1 e UI 1.14.2 (custom Sortable) são geradas dos pacotes
fixados no lock. A máscara externa dos frames recorta os avisos e não é rolável;
a lista interna continua responsável pela rolagem. Licenças/atribuições acompanham
o produto gerado. Ver phases/00-foundation/REMEDIATION.md.
