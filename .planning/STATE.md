# GSD — Estado

Fase 00: importação e auditoria executadas em 2026-11-29; aprovação bloqueada por pendências de segurança/licenças.
Fase 01 não iniciada. Release v0.1.0 não aprovado e não publicado.

- Upstream: https://github.com/piskelapp/piskel.git
- Baseline: `13ada0e22d71712cd5b06586c9a13a48a389689e` (2.090 commits).
- Merge: `bd191f42e5f5c429c0a3b5ef12fbc1cebdec6874`, com os oito commits
  documentais preservados no primeiro pai e baseline no segundo pai.
- Ajuste do teste 16x16: `2e3dc4cc928a5fa5f2ac73065aaed6dfb258d59f`.
- Push normal em main, sem force push ou tags; visibilidade PUBLIC preservada.
- DNS local resolvido: clone/fetch completos, sem shallow clone; git fsck passou.
- Instalação, lint, build, spec-check e 121 testes unitários passaram.
- Cenário 16x16 passou 3 vezes; 788 testes upstream passaram localmente.
- CI passou: 121 unitários + 789 integrações em cada SO (Linux/macOS), 79 visuais.
- Visual local: timeout de 60s na inicialização, sem comparação executada;
  rebuild diagnóstico posterior passou, com lentidão registrada.
- Evidências: phases/00-foundation/VERIFICATION.md e evidence/ci-run.json.
- Publicação npm automática removida; pacote privado; workflows sem push automático.

Pendências de aprovação: 26 vulnerabilidades na árvore npm (7 críticas, 7 altas,
12 moderadas) e confirmação de textos/proveniência de algumas licenças de terceiros.
Ver phases/00-foundation/DEPENDENCIES.md e THIRD_PARTY_NOTICES.md.

Próxima ação: tratar as pendências de segurança/licenças da Fase 00 e a lentidão
de inicialização local, repetir verificações afetadas e revisar antes de propor
aprovação. Não avançar à Fase 01.
