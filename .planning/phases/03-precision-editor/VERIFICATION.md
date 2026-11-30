# Fase 03 — verificação técnica

Implementação autorizada em 2026-11-30. Branch `feat/phase-03-precision-editor`,
base `7c2c1ffa`. Código verificado: `be98f88e422be68ba386ccf74a832667d60552ab`.
CI completa: https://github.com/maiam/orvalis-asset-studio/actions/runs/46497605766 (tentativa 2). PR: https://github.com/maiam/orvalis-asset-studio/pull/2.
Fase tecnicamente verificada; nenhuma aprovação artística ou release presumido.
O fechamento documental passa novamente pelos quatro checks da PR antes do merge.

## Matriz de aceitação

Ambiente: Node 22, Playwright 1.61.1/Chromium, Linux ubuntu-26.04 e runner
macos-latest. Visual no container `mcr.microsoft.com/playwright:v1.61.1-noble`.
Cada linha refere-se ao commit e à execução completa acima.

| Requisito | Cenário / comando | Resultado | Evidência | Limite |
|---|---|---|---|---|
| F03-01 | `test-precision.spec.ts`: presets 16/32/64/128/256, PNG decodificado com png-ts, comparação de todas as amostras; spritesheet de dois frames e frame selecionado com opacity 50% | PASS | Jobs e2e em ambos os sistemas; 16×16 = 256 amostras RGBA | PNG em escala nativa 1×; outros formatos mantêm caminhos anteriores |
| F03-02 | Mesmo teste: cada pixel 16→32 vira bloco 2×2; demais presets por amostragem central; espelhamento x/y/ambos através do lápis real, undo/redo; testes unitários de metadados | PASS | e2e Linux/macOS, PrecisionTest.ts e regressão existente de resize/mirror/history | Modificadores legados mantidos como padrão; histórico novo é efêmero |
| F03-03 | Alternância/reload de projetos/paletas, regra de dimensões/cor/alpha com localização, pixels invariáveis; duas abas conflitantes; IndexedDB real e backup/migração legada | PASS | test-precision.spec.ts, LibraryRepositoryTest.ts, fixtures v0/v1; logs de e2e/unitários | Paleta compara RGBA nativo por camada; vazios ignoram cor; alpha considera opacity; até 1.000 detalhes e contagem total |
| F03-04 | Grade e roda de zoom não alteram bytes; desenhar atualiza imagem de preview, pixel azul decodificado; PNG/documento mantêm 16×16; revisão visual da repetição | PASS | e2e Linux/macOS e capturas precision--grid-repeat.png / evidence/VISUAL-REVIEW.md | Suavização/composição de visualização não altera o modelo; não há certificação de outros navegadores |

## Resultados completos

- Instalação por lock, lint/TypeScript/padrões proibidos, 324 claims, audit zero,
  132 derivados e build/gates: PASS. Oito avisos de lint herdados.
- 157 unitários e 821 integrações por sistema: PASS. Nenhum flaky reportado.
- Visual: 261 execuções (87 × 3): PASS, zero retries e tolerância extra.
- Proposta de referências 46496034301: 87 cenários + 261 comparações PASS.
  Revisadas 100 capturas: 87 idênticas, nove restritas ao novo botão lateral,
  quatro novas; nenhuma dimensão antiga mudou. Hashes/mapa em evidence/.
- Checkout limpo separado do Documents, commit 022c7c01, Node 22.22.2/macOS arm64:
  `npm ci` PASS (163 pacotes; audit 0), `npm run build` PASS. A única alteração de
  produto posterior foi limite do campo de paleta 2.800→4.000 caracteres; CI
  completa verificou o código final com a extensão.
- Guia de uso: USAGE.md. Inventário e decisões: INVENTORY.md / DECISIONS.md.

## Falhas e correções preservadas

Primeira integração: 5/12 PASS, sete falhas. O histórico antigo perdia RGBA por
PNG/canvas e alpha arredondado; substituído apenas o histórico em memória por
bytes nativos e metadados. Os demais erros eram nos testes: drawer de export não
aberto, locator de paleta ambíguo e seletor de preview inexistente. Corrigidos.

Segunda tentativa: presets 16/32/64/128 PASS; interrompida no 256 por 65.536
asserções individuais consumindo CPU. Mudou para uma comparação de arrays
completos, mantendo cada amostra. Repetição: 12/12 PASS, sem retry (37,9 s).

Cenário adicional de grade/zoom/preview falhou por hover no canvas sob a camada de
eventos; passou usando o container normal (16,8 s com build). Revisão visual
corrigiu spacing 0→1. Spritesheet/frame selecionado passou (15,3 s com build)
após corrigir pressuposto de layout, aba PNG e importação CommonJS no teste.
Execução manual 46496572966 foi cancelada antes de integrar referências e não
conta como aprovação.

A primeira tentativa da CI 46497605766 teve Linux (157/821), lint/build/audit e visual
(261) PASS, mas o macOS não obteve runner após múltiplas tentativas e foi cancelado
pelo GitHub. A anotação registrou restrição de capacidade ARM64; sem execução de
teste nessa tentativa. Rerun apenas do job pendente adquiriu Apple Silicon e
passou sem mudança na configuração de CI, sem retirar checks ou usar bypass.
Anotação preservada em evidence/mac-capacity.json. A tentativa final da PR acima
passou, sem flaky.

## Preservação e limites

Perfil opcional e versão otimista própria mantêm projetos/backups antigos
compatíveis. Banco legado, arquivos .piskel, licença, lockfile, upstream e
histórico preservados. PNG nativo RGBA8 usa blocos sem compressão (arquivo maior),
com composição source-over e arredondamento final. Downloads ampliados, Pixi,
ZIP e GIF continuam pelos caminhos anteriores. Nenhum dado real foi apagado para
testar: navegadores/IndexedDB temporários e fixtures de teste.

F03-01 a F03-04 verificados. Fase 04 não iniciada; requer autorização específica.
Sem force push, alteração de visibilidade, tag, pacote ou release publicado.
