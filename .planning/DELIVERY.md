# Entregas por pull request

Decisão autorizada pelo usuário em 2026-11-30: cada entrega segue branch própria,
PR para main e mesclagem após sucesso da CI. As fases 00–02 já tinham sido
integradas diretamente por fast-forward; não se criam PRs retroativas vazias.
A primeira PR deste fluxo registra e aplica a regra de entrega.

## Verificações obrigatórias

- lint: instalação, Biome, TypeScript, padrões proibidos, derivados originais,
  spec-check, npm audit e build.
- e2e (ubuntu-latest): testes unitários e integração no Linux fixado no workflow.
- e2e (macos-latest): testes unitários e integração no macOS.
- visual: container Playwright fixado, três repetições, tolerância zero e sem retries.

O workflow .github/workflows/ci.yml já executa em PRs para main, em pushes em main
e manualmente. A proteção de main exige os quatro checks do GitHub Actions,
branch atualizada, PR e aplicação das regras também a administradores. Force push
e exclusão de main ficam desabilitados. Não se exige revisão humana adicional;
o usuário autorizou mesclar quando as verificações passarem.

Auto-merge habilitado no repositório. Só armar auto-merge para entrega autorizada,
com merge commit e sem bypass. Se uma execução falhar, corrigir na branch e
aguardar nova execução. Não reduzir checks nem enfraquecer a proteção para mesclar.
Uma nova fase continua exigindo autorização própria. Releases não são automáticos.

Regra de main é configuração do GitHub, não efeito de apenas versionar este texto.
Conferir a configuração ativa antes de concluir a entrega; manter visibilidade pública.
