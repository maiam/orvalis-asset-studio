# Desbloqueio da auditoria durante a Fase 06

Na primeira execução da PR #6, o lint, TypeScript e spec-check passaram, mas
o gate npm audit bloqueou o restante da CI
([execução 47594724684](https://github.com/maiam/orvalis-asset-studio/actions/runs/47594724684)).
A árvore trazia dependências de desenvolvimento desatualizadas. A correção
mantém o gate e atualiza somente os pacotes necessários no manifesto e lockfile:

- NW Builder 4.28.0, com tar transitivo 8.1.3;
- Terser 5.51.4;
- minimatch transitivo 11.0.10.

Instalação limpa, npm audit sem avisos e build web passaram localmente.
O módulo de empacotamento foi importado em smoke local; nenhum binário
desktop foi construído ou publicado nesta entrega.
