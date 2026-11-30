# Fase 03 — verificação em andamento

Implementação autorizada em 2026-11-30. Branch `feat/phase-03-precision-editor`,
base `7c2c1ffa`. Ainda não concluída, nem aprovada para release.

## Resultados locais preliminares

- Node 22.22.2, macOS arm64, Chromium Playwright 1.61.1.
- 157 unitários PASS, incluindo 13 novos cenários de precisão/perfil/histórico.
- Lint, TypeScript, padrões proibidos e 132 derivados originais PASS; oito avisos herdados.
- Primeira integração de precisão: 5/12 PASS, 7 falhas. Revelou perda de RGBA no
  histórico antigo (PNG/canvas e alpha arredondado) e três erros nos testes:
  export drawer não aberto, locator de paleta ambíguo e seletor de preview errado.
- Corrigido histórico interno com bytes nativos e metadados exatos; formatos de
  arquivo e backups existentes preservados. Corrigidos os seletores e abertura.
- Segunda execução: presets 16/32/64/128 PASS (pixels, undo/redo e PNG decodificado).
  Interrompida no preset 256: 65.536 asserções individuais consumiam CPU excessiva.
  Comparação mudou para uma asserção de arrays completos, mantendo todas as amostras.
- UI apresenta diagnósticos legíveis em pt-BR/inglês; contrato estruturado fica
  no validador. Sem correção automática de cor/alpha.

## Matriz de critérios

| Requisito | Cenário | Estado |
|---|---|---|
| F03-01 | PNG nativo decodificado, cada amostra RGBA por preset | Em verificação |
| F03-02 | Nearest neighbor, metadados, simetrias x/y/ambos, undo/redo | Em verificação |
| F03-03 | Perfil/paleta por projeto, validação sem mutação, concorrência, backup legado | Em verificação |
| F03-04 | Grade/zoom/repetição e atualização ao desenhar sem ampliar documento | Em verificação |

Integração principal: 12/12 PASS sem retry (37,9 s); PNGs decodificados com png-ts.
Cenário adicional de zoom e preview: 1/1 PASS (16,8 s incluindo build), comprovando
mudança da imagem de preview e o pixel azul decodificado, sem alterar dimensões.
A primeira tentativa de zoom falhou por apontar o canvas sob a camada de eventos;
passou após usar o container que recebe os eventos, sem mudança de produto.

Spec-check: 324/324 claims cobertos. Auditoria: zero vulnerabilidades.
Revisão local das quatro capturas: controles/diagnósticos legíveis em inglês e
pt-BR, rolagem em 800×600, repetição visível sem pixels extras no documento.
Corrigida grade inicialmente invisível (spacing 0 → 1) durante a revisão visual.
Capturas locais não são referências da CI.

Pendente: instalação limpa/build na CI, revisão visual
no container fixado, PR e CI completa Linux/macOS/visual. Fase 04 não iniciada.

## Evidência adicional

- Checkout limpo separado `/tmp/orvalis-phase03-clean-20261130`, commit 022c7c01,
  Node 22.22.2/macOS arm64: `npm ci` PASS (163 pacotes; audit 0) e `npm run build`
  PASS, incluindo gates de UI original. Nenhuma dependência/lockfile alterado.
- Spritesheet nativo de dois frames e frame selecionado: PASS (15,3 s incluindo
  build), RGBA com alpha parcial e composição de camada 50% verificados.
  Tentativas anteriores corrigiram apenas o teste: orientação automática vertical,
  campo de coluna antes de abrir aba PNG e importação CommonJS do decoder.
- Proposta visual do código 022c7c01 em execução:
  https://github.com/maiam/orvalis-asset-studio/actions/runs/46496034301

Proposta visual final 46496034301 concluída: 87 cenários e 261 comparações PASS;
100 capturas revisadas (87 idênticas, 9 alteradas só no botão, 4 novas).
Ver evidence/VISUAL-REVIEW.md e visual-comparison.json. Tolerância zero, zero retry.
Execução manual 46496572966 cancelada antes da integração das referências: não
conta como evidência de aprovação. CI completa da PR ainda é obrigatória.
