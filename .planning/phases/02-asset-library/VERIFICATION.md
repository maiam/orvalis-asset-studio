# Fase 02 — verificação técnica concluída

Implementada na branch gsd/02-asset-library e verificada tecnicamente em
2026-11-30. Código executado pela CI: 2b2689a8810746c4930b6f2920906cd4b4b124d9.
O fechamento documental posterior não modifica o código validado. Integração
por fast-forward; sem publicação ou início da Fase 03.

## Critérios e provas

| Critério | Verificação | Situação |
|---|---|---|
| F02-01 | IndexedDB real: projetos isolados, rename preserva UUID, cópia tem IDs/revisão próprios | PASS local e CI |
| F02-02 | UI importa PNG/.piskel, filtra nome/categoria, abre e salva documento de duas camadas/dois quadros; compara cada uint RGBA, alpha, FPS e hiddenFrames após reload | PASS local e CI |
| F02-03 | revisão aprovada permanece aprovada; edição cria draft; reabrir revisão antiga recupera bytes originais | PASS local e CI |
| F02-04 | duas conexões e duas abas; quota/abort injetados; fechar aba com transação IDB real pendente mantém snapshot anterior | PASS local e CI |
| F02-05 | v0→v1 por cópia contra fixture fixa; schema futuro recusado; exportar/limpar só banco de teste/restaurar compara IDs/documentos/bytes | PASS local e CI |

144 unitários locais PASS (126 anteriores + 18 de biblioteca/compatibilidade).
Oito cenários de biblioteca passaram localmente, incluindo arquivos Piskel v0/v1/v2. Testes usam perfis/bancos
isolados; nenhum banco do usuário foi apagado para verificação.

## Correções observadas durante os testes

1. Decodificador legado arredondava alpha parcial. createFramesFromChunk recebeu
   parâmetro opcional (default antigo preservado); Deserializer usa preservação.
   Teste unitário independente verifica RGBA 255,0,0,128.
2. Mesmo com alpha preservado, o canvas do navegador arredonda RGB com alpha baixo:
   #12345633 mudou de bytes ao reabrir PNG. O contrato v1 guarda bytes RGBA exatos
   por camada/quadro como complemento do .piskel, cobertos pelo digest. Abertura
   valida os dados e aplica os bytes antes de inserir documento no editor. Teste
   de documento inteiro passou sem trocar a comparação por tolerância.
3. Captura de documento/PNG/bytes é síncrona até montar o snapshot, para evitar
   combinar momentos distintos do desenho. Persistência e digest são posteriores.
   Só se marca salvo se o documento ainda corresponde ao digest capturado.
4. Falha de quota é reportada como erro de armazenamento; promise resolve somente
   no commit da transação, nunca no sucesso de um request intermediário.
5. Nome e categoria editados são gravados atomicamente junto ao documento; teste
   independente confirma nome/categoria/head após commit. Importação também
   preserva FPS do arquivo, independentemente do FPS do editor atual.
6. Undo/redo e resize publicam PISKEL_RESET por reconstruir o modelo. O vínculo
   da biblioteca pertence à sessão da aba e agora permanece nesses resets;
   teste reproduziu o botão indevidamente desativado antes da correção, depois
   salvou revisão após desfazer/refazer/resize. Salvar revisão fica desativado ao
   selecionar outro projeto, impedindo gravar no projeto errado.
7. A rodada visual 46465290638 teve 251/252 PASS; 51 pixels de diferença eram
   exclusivamente segundos no horário do histórico. O relógio dessa fixture foi
   fixado com setFixedTime (timers continuam normais), sem máscara/tolerância.
   Quinze execuções locais do trio de cenários passaram depois da correção.
8. Layouts de chunks com colunas de alturas diferentes poderiam ser armazenados,
   mas não lidos pelo decoder legado. Validação recusa antes de escrever; teste
   constrói PNG/layout inválido com checksum válido para proteger a estrutura.
9. Importação reaproveita os decodificadores Piskel v0/v1/v2. Validam-se grids,
   cores e dimensões antes de alocar frames; teste cobre alpha em ambos os legados.
10. A rodada 46466985263 passou na biblioteca mas falhou em duas dicas antigas
    por capturar o fundo durante o layout inicial. Setup aguarda fontes e relayout
    antes do hover; 60 execuções locais PASS. Proposta 46481441438: 252 PASS,
    com as dicas idênticas às referências anteriores, sem nova tolerância.
11. As primeiras falhas restantes de teste eram leitura antes de a abertura
   assíncrona concluir; asserção agora espera o modal fechar. IDs UUID não têm
   ordem de revisão; testes ordenam pelo número da revisão.

## Resultado final

| Verificação | Resultado | Evidência |
|---|---|---|
| Instalação limpa, Node 22 e lockfile | PASS nos jobs | final-*-ci.log |
| Biome/TypeScript/padrões proibidos | PASS; oito avisos herdados | final-lint-ci.log |
| Ícones originais reproduzíveis | 132 derivados PASS | final-lint-ci.log |
| Spec-check | 324 claims cobertos, zero sem teste | final-lint-ci.log |
| npm audit | zero vulnerabilidades | final-lint-ci.log |
| Build e exclusão de recursos aposentados | PASS | final-lint-ci.log |
| Unitários Linux / macOS | 144 / 144 PASS | final-linux-ci.log; final-macos-ci.log |
| Integração Chromium Linux / macOS | 808 / 808 PASS | final-linux-ci.log; final-macos-ci.log |
| Visual no container fixado | 252 PASS (84 × 3), zero retries | final-visual-ci.log |
| Referências UI | 96 revistas: 83 idênticas, 9 alteradas, 4 novas | VISUAL-REVIEW.md |

Nenhum teste flaky reportado na matriz final. Instalação e build executados em
checkouts limpos; testes de armazenamento usam IndexedDB real. Casos adicionais
estão em tests/unit-tests/studio/LibraryRepositoryTest.ts e
 tests/e2e/playwright/integration/library/test-library.spec.ts. Os 800 cenários
anteriores continuam presentes, incluindo criação, exportação e reabertura.

## Limites e continuidade

Os dados pertencem à origem do navegador; o backup portátil é parte da entrega.
Nenhum dado do usuário foi apagado para testar: bancos/perfis temporários foram
usados para limpeza/restauração e falhas. Documentos/PNGs até 100 MB e arquivos de
backup até 150 MB são os limites do importador atual; não houve ensaio de escala
nesses tetos. Testes de navegador usam Chromium, sem certificação adicional de
outros navegadores. Revisão técnica de capturas não é aprovação artística.

F02-01 a F02-05 verificados. Fase 03 continua planejada, não iniciada. Nenhuma
tag, pacote ou release aprovado/publicado. LICENSE, avisos, dependências/lockfile,
histórico e visibilidade pública preservados.

## Referências e matriz final

Proposta visual aprovada tecnicamente em 46481441438: 84 cenários e 252 repetições
PASS. Revisadas 96 imagens: 83 idênticas, nove mudanças limitadas ao novo botão e
quatro estados novos da biblioteca. Ver evidence/VISUAL-REVIEW.md e mapas JSON.

Matriz final concluída com sucesso no código 2b2689a8810746c4930b6f2920906cd4b4b124d9:
https://github.com/maiam/orvalis-asset-studio/actions/runs/46484869154
Todos os jobs e seus logs foram inspecionados antes da integração.

Primeira matriz (46483007740): lint e 252 visuais PASS; Linux teve 144 unitários
PASS e 807/808 integrações. O teste de créditos usava locator genérico dialog,
que agora encontra também a biblioteca fechada. Corrigido para o diálogo de
créditos específico, preservando asserções de visibilidade, atribuição e foco.
Mac foi cancelado pelo fail-fast da matriz. Dezoito casos locais de studio e
biblioteca passaram após o ajuste; matriz completa reiniciada no código acima e concluída com sucesso.
