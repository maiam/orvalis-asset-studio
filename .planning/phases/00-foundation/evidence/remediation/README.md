# Evidências de remediação da Fase 00

Relatórios correntes:

- ci-run.json / ci.log: execução final do código b29ec205; conferir conclusão.
- npm-audit-final.json: zero ocorrências na árvore atualizada.
- vendor-audit-after.json: Retire.js 6.1.2, zero alertas reportados.
- dependency-licenses.json: declarações de licença do lockfile atualizado.
- validation.log: lint/spec-check, 121 unitários e cenário 16x16 3 vezes localmente.
- palette-drag.log: três direções de ordenação, repetidas 3 vezes, 9 PASS.
- mask-scroll-contract.log: máscara externa não rolável e lista interna rolável.
- check-sprites.log: 74 ícones conferidos em RGBA/CSS, com decoder independente.
- distribution-licenses.log: 9 arquivos de licença/atribuição presentes no build.
- license-provenance.txt: fontes e limites de rastreabilidade.

Contexto anterior/intermediário:

- ci-initial.json / ci-initial.log: primeira CI da atualização, que FALHOU.
- vendor-audit.json: alertas encontrados nas versões antigas do navegador.
- audit-fix.log / audit-after-compatible.json: tentativa com npm 11 que falhou
  internamente; as 26 ocorrências ainda apareciam nesse momento.
- audit-fix-node22.log, npm-install.log, jquery-install.log, install-audit.log,
  build-sprites.log, build-vendors.log, lint-build.log e npm-audit.json documentam
  etapas intermediárias; os resultados finais de CI têm precedência.

Os relatórios originais em ../ continuam preservando a auditoria do baseline
antes da remediação. Caminhos locais foram normalizados para `<repo>`/`<user>`.
Os scanners e metadados de licença não constituem certificação integral de
segurança nem aprovação de distribuição. Ver ../../REMEDIATION.md.
