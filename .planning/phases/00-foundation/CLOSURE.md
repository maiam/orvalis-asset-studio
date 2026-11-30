# Fechamento técnico da Fase 00

Fundação e auditoria verificadas. Este é o índice atual de aceitação; os registros
anteriores permanecem preservados como histórico. Não é aprovação de release.

## Critérios de aceitação

| Requisito | Resultado | Evidência |
|---|---|---|
| F00-01 — histórico completo e baseline fixado | PASS | VERIFICATION.md; merge bd191f42, 2.090 commits upstream e oito commits GSD preservados |
| F00-02 — licença e atribuições | PASS para o produto atual; referências antigas têm lacunas documentadas e não são usadas no build | THIRD_PARTY_NOTICES.md; REMEDIATION.md; ORIGINAL-ICONS.md |
| F00-03 — instalação pelo lock e dependências | PASS; npm audit sem achados reportados | evidence/original-icons/final-ci.log e dependency-licenses.json |
| F00-04 — lint, build, testes e propagação de falhas | PASS; 8 avisos herdados no lint | evidence/original-icons/final-ci.log; evidence/test-failure-propagation.log; run-test-ci.sh |
| F00-05 — fluxos essenciais | PASS em navegador automatizado; não representa aprovação manual do usuário | integration/foundation/test-baseline-16.spec.ts e suítes de integração; 790 PASS por sistema |
| F00-06 — CI sem publicação e evidências | PASS; conteúdos somente leitura e private=true | .github/workflows/ci.yml; package.json; evidence/original-icons/final-ci.json |

Caminhos de evidências sem prefixo são relativos a esta pasta. O cenário 16x16
verifica criação, desenho, undo/redo, camadas, frames, spritesheet PNG e reabertura.
As demais suítes incluem alpha, importação/exportação e persistência.

## Execução de referência

- Código: 3c72438ce5918257f7386c01921724efd5972b11.
- CI: https://github.com/maiam/orvalis-asset-studio/actions/runs/46328702422.
- Linux e macOS: 121 testes unitários e 790 integrações por sistema, todos PASS.
- Visual: 237 execuções (79 testes × 3), todas PASS, tolerância zero e sem retries.
- Nenhum flaky reportado. Instalação, TypeScript, spec-check (324 claims), auditoria,
  reconstrução dos ícones e build passaram. Consulte logs para avisos mantidos.
- Alterações posteriores ao código verificado são apenas documentos e evidências.

## Limites e continuidade

Ícones originais v01 substituem os desenhos de proveniência incompleta no produto.
Referências arquivadas e créditos históricos continuam preservados, sem concessão
inventada para reusá-los. A revisão técnica de imagens não presume aprovação
artística do usuário. npm audit não é uma certificação completa de segurança.

LICENSE permanece intacta; README tem aviso adicional do fork e mantém o conteúdo
upstream. Repositório público, main e ancestralidade foram reconferidos no fechamento.
Não houve force push, publicação de pacote, criação de tag ou release.

A implementação da Fase 01 permanece não iniciada. A conversa original “Análise do Piskel”
(6b0ca3fa-f94c-83e9-a81f-6a991ea7d429, mensagem de planejamento
298f8cf4-4197-47ff-82c3-4570de2851e6) foi recuperada no fechamento. Ela propõe
identidade e interface com biblioteca lateral, ferramentas, canvas central,
propriedades e linha do tempo. Critério original: preservar o acesso a todas
as funções essenciais. A biblioteca funcional pertence à Fase 02; sua presença
visual não deve antecipar funcionalidades sem critérios definidos.

O roadmap resumido do repo registra apenas “Interface”. A próxima ação, após
confirmar a mudança de escopo solicitada nesta conversa, é desdobrar o conceito
original em requisitos observáveis e um plano executável, antes da implementação.
Não houve criação de tag ou aprovação de release para encerrar este registro.


Atualização de continuidade: o usuário autorizou o plano completo; o conceito foi
desdobrado em [PLAN.md](../../PLAN.md), planos por fase e requisitos rastreáveis.
O planejamento da Fase 01 está pronto; a implementação permanece não iniciada.
