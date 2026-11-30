# Verificação da Fase 00 — 2026-11-29

> Estado consolidado atual: [CLOSURE.md](CLOSURE.md).
>
> Registro do baseline inicial. A remediação posterior e os resultados atuais estão em [REMEDIATION.md](REMEDIATION.md). As 26 ocorrências abaixo são históricas.


## Estado e escopo

Fase 00 retomada no ambiente local/Work; o bloqueio anterior de DNS foi superado.
A importação e a auditoria foram executadas. **Release v0.1.0 não aprovado**;
Fase 01 não iniciada. Resultados históricos de DNS/HTTP 409 foram substituídos
pelas verificações atuais, sem apagar os commits documentais originais.

## Importação e preservação — F00-01

PASS: clone completo de maiam/orvalis-asset-studio e fetch do upstream por Git.
`git rev-parse --is-shallow-repository` retornou false; `git fsck --full` retornou 0.
Baseline escolhido e importado: `13ada0e22d71712cd5b06586c9a13a48a389689e`,
com **2.090 commits alcançáveis**, sem squash, cherry-pick ou rebase.

Merge `bd191f42e5f5c429c0a3b5ef12fbc1cebdec6874` tem dois pais:
`c66a9ba9602d23ec7bd52cff0d6c7c72a8c9c6a4` (oito commits documentais) e o
baseline upstream. Os dois são ancestrais do main entregue. Push normal,
sem force push e sem envio de tags upstream como releases Orvalis.
Visibilidade PUBLIC e branch main preservadas.

## Licença e dependências — F00-02 / F00-03

PASS de preservação: LICENSE e README upstream permanecem sem alteração.
SHA-256 de LICENSE: cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30.
Não havia NOTICE no baseline. Cabeçalhos e arquivos de licença de terceiros
foram preservados; THIRD_PARTY_NOTICES.md registra atribuições e lacunas.

PASS: `npm ci`, pelo lockfile original, instalou 370 pacotes. Versões do lockfile
não foram alteradas. Ambiente local: macOS arm64, Node 23.7.0, npm 11.5.2;
CI usa Node 22. A reprodução aqui é de instalação pelo lockfile; o build
upstream usa timestamps e não foi declarado binariamente determinístico.

PENDÊNCIA DE RELEASE: `npm audit --json` retornou 1, com **26 vulnerabilidades**
(12 moderadas, 7 altas, 7 críticas). Ver DEPENDENCIES.md, relatório bruto e
inventário de licenças em evidence/. Não foi aplicado audit fix --force.
Confirmar textos completos/proveniência de GIF e termos dos ícones antes de
redistribuir; não há aceite de risco ou aprovação jurídica implícitos.

## Instalação, lint e build — F00-04

| Verificação local | Resultado | Evidência |
|---|---|---|
| npm ci | PASS | evidence/npm-ci.log |
| npm run lint | PASS, 8 avisos upstream de variáveis não usadas | evidence/lint.log |
| npm run build | PASS, gera dest/prod e partials; rebuild diagnóstico também passou | evidence/build.log e evidence/build-recheck.log |
| npm run spec-check | PASS, 324 claims referenciadas por testes | evidence/spec-check.log |
| npm run unit-tests | PASS, 33 arquivos / 121 testes | evidence/unit-tests.log |
| npm run e2e -- --workers=4 | PASS, 788 testes upstream, 7,5 min | evidence/e2e.log |
| Cenário integrado 16x16, sem retries, repeat-each=3 | PASS, 3/3 | evidence/baseline-16.log |
| npm run visual local | FAIL de inicialização: servidor não pronto em 60s, sem executar comparações | evidence/visual.log |

Os avisos de sourcemap de bibliotecas vendorizadas são mantidos nos logs;
os códigos de saída e as contagens acima são os resultados reais.
Os 324 vínculos de claims não equivalem a prova completa de cobertura semântica.

## Propagação de falhas e publicação — F00-04 / F00-06

PASS: npm test usa &&, preservando a falha unitária. test-ci executa ambas as
suítes e retorna 1 se qualquer uma falhar. Injeção controlada com npm simulado
validou pares de códigos (0,0), (1,0), (0,1), (255,1); o último não pode mais
virar sucesso por soma 256. Ver evidence/test-failure-propagation.log.

PASS: private=true; postversion com git push/npm publish removido.
Não foram executados scripts de release, npm publish, npm version ou criação de
release/tag. Os scripts manuais de cópia upstream permanecem preservados,
mas não são chamados pela CI. O workflow manual de baselines agora exporta
artefatos para revisão e não faz commit/push. Workflows usam contents: read.

## Fluxos essenciais — F00-05

Validação automatizada em navegador real, não aprovação manual humana:

| Fluxo | Evidência executável |
|---|---|
| Criar 16x16, desenhar e desfazer/refazer | integration/foundation/test-baseline-16.spec.ts, passou 3 vezes |
| Camadas, frames e reabertura de .piskel após reload | mesmo cenário; suite layers/, frames/ e save-and-storage/ |
| Alpha e spritesheet PNG, tamanho e pixels exportados | mesmo cenário; export/test-export-png-spritesheet.spec.ts |
| Importação PNG e transparência | import/test-import-image-basic.spec.ts e demais testes de import/ |
| Undo/redo de operações compostas | undo-redo/test-undo-redo.spec.ts |
| Persistência e recuperação | save-and-storage/ e settings/test-settings-persistence.spec.ts |

Caminhos acima são relativos a tests/e2e/playwright/. O teste 16x16 foi ajustado
para escolher explicitamente duas colunas PNG e respeitar o throttle upstream
de 50ms entre atalhos de histórico; após ajuste passou 3 vezes sem retry.

## CI — F00-06

CI em push/PR para main e despacho manual: lint, TypeScript, padrões,
spec-check e build; unitários/integração em Linux/macOS; comparação visual no
container mcr.microsoft.com/playwright:v1.61.1-noble, igual ao baseline.
Artefatos de falha e storyboard disponíveis. Nenhum job publica pacotes/releases.

Execução do código final `2e3dc4cc928a5fa5f2ac73065aaed6dfb258d59f`:
https://github.com/maiam/orvalis-asset-studio/actions/runs/46318548106

PASS: todos os jobs concluíram com sucesso. Cada sistema executou 121 testes
unitários e **789 testes de integração** (788 upstream + cenário 16x16).
Comparação visual: **79 testes passaram** no container Linux fixado, sem retry.
Ver evidence/ci-run.json e evidence/ci.log. A execução visual local foi tentada,
mas o build de inicialização ultrapassou 60s; isso não é uma comparação de pixels
aprovada ou reprovada. O rebuild diagnóstico posterior passou, mas registrou
lentidão de inicialização/build (Vite: 3m40s), suficiente para exceder o limite
upstream de 60s. Não foi atribuída causa definitiva à lentidão; Node 23 local
não é declarado ambiente suportado por esta auditoria. O container da CI é a
referência visual oficial.

O commit posterior de evidências altera apenas documentação e logs; usa [skip ci]
para não repetir a matriz sem mudança do código já verificado.
A execução anterior 46318476784 foi cancelada por estar substituída pelo ajuste
do cenário 16x16; não é apresentada como resultado da versão final.

## Critério de saída

A auditoria não equivale a aprovação de release. Tratar as vulnerabilidades e
lacunas de licença dentro da Fase 00, revisar evidências e repetir verificações
afetadas antes de propor v0.1.0. Nenhuma autorização para Fase 01 foi inferida.
