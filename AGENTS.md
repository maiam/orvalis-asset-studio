# Instruções de desenvolvimento

Siga GSD por fases. Leia .planning/STATE.md, requisitos e roadmap antes de alterar
código. Preserve histórico, licença, arquivos do usuário e upstream. Verifique
mudanças com testes e registre evidências reais. Não publique pacotes nem releases
automaticamente. Não inicie uma nova fase sem autorização para aquela entrega.

## Entrega por branch e pull request

Toda entrega autorizada deve usar branch própria e PR com base em main, incluindo
alterações documentais. Não fazer push direto em main nem usar force push.
Não usar [skip ci] no commit que abrir ou atualizar uma PR.

Descreva na PR o problema, a mudança, os critérios GSD atendidos e as verificações.
Espere lint, e2e (ubuntu-latest), e2e (macos-latest) e visual passarem no estado atual
da PR. Falha, cancelamento, check ausente ou pendente não autorizam mesclagem.
Se a base avançar, atualize a branch preservando commits e repita as verificações.

Conforme autorização do usuário, mescle a entrega após os checks obrigatórios
passarem. Use merge commit para preservar os commits documentais e upstream;
não usar squash, rebase destrutivo ou bypass administrativo dos checks.
A mesclagem automática pode ser habilitada com essas mesmas condições. CI verde
não equivale a aprovação artística ou de release, nem autoriza iniciar outra fase.
