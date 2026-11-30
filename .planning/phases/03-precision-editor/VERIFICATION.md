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

Pendente: finalizar cenários locais, instalação limpa/build/audit, revisão visual
no container fixado, PR e CI completa Linux/macOS/visual. Fase 04 não iniciada.
