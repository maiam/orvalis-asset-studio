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

## Remediação em andamento — 2026-11-29

As 26 ocorrências npm foram tratadas: audit atualizado retorna zero. Removidos
spritesmith e rmdir; atualizados Vite, adm-zip, nw-builder e transitivas compatíveis.
Novo compositor PNG verifica os pixels dos 74 ícones e suas coordenadas CSS.
Varredura adicional encontrou jQuery 1.8.0 e alertas por versão do UI custom;
substituídos por jQuery 3.7.1 e UI 1.14.2 (Sortable e dependências necessárias).

Licenças MIT de gif.js/libgif e aviso NeuQuant recuperados e incluídos no build,
com atribuições preservadas. Origem exata do ícone Folder by Simple Icons ainda
não confirmada; nenhuma licença paga ou versão histórica foi presumida.

Validação final das correções em andamento; ver phases/00-foundation/REMEDIATION.md.
Fase 01 não iniciada. Sem pacote, tag ou release aprovado/publicado.
