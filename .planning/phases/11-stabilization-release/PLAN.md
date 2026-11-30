# Fase 11 — Estabilização e lançamento

Versão alvo: 1.0.0. Planejada; implementação não iniciada e condicionada às fases anteriores.
Entrada: Fase 10 tecnicamente verificada. Saída: todos os critérios abaixo com evidência real.

## Objetivo e entrega

Consolidar todas as jornadas, formatos, migrações, recuperação e documentação
em uma versão candidata verificável, com publicação separada e controlada.

## Incrementos executáveis

11.01. Revisar rastreabilidade de todos os requisitos e tratar bugs de perda de dados, corrupção, falhas de exportação ou publicação incorreta como impeditivos.

11.02. Executar instalação limpa, matriz funcional/visual, testes de migração desde as fixtures suportadas e recuperação de backups.

11.03. Medir uso e desempenho em projetos de referência pequenos, médios e grandes, definir limites suportados com evidência e comunicar restrições.

11.04. Revisar dependências, licenças, credenciais, permissões e destinos; atualizar documentação de uso, instalação, formatos e recuperação.

11.05. Preparar release candidate, changelog, artefatos, hashes, instruções de atualização e rollback.

11.06. Realizar revisão humana das jornadas principais; publicar somente os artefatos e destinos autorizados após aceitação explícita.

## Interfaces existentes a reaproveitar

- `.planning/REQUIREMENTS.md`
- `.github/workflows/ci.yml`
- `THIRD_PARTY_NOTICES.md`
- `package.json`

Os contratos adicionais descritos no plano são propostas, não módulos já implementados.

## Critérios observáveis

- **F11-01 — Cobertura e defeitos:** Todos os requisitos obrigatórios têm evidência atual e nenhum defeito crítico conhecido permanece nos fluxos essenciais; itens não implementados são declarados, não marcados PASS.
- **F11-02 — Instalação e migração:** Web e desktop nas versões suportadas passam instalação limpa, backup/restauração, migração e recuperação sem perda em fixtures reais de referência.
- **F11-03 — Candidato reproduzível:** Artefatos do candidato são associados a commit, ambiente, dependências, hashes e resultados; processo de construção é repetível, sem prometer bytes idênticos quando houver timestamps conhecidos.
- **F11-04 — Aceitação e publicação:** Revisão humana e decisão de lançamento ficam registradas; nenhuma publicação ocorre apenas porque testes passaram. Retorno à versão anterior é ensaiado antes de distribuição.

## Verificação

Executar a estratégia de verificação integral e jornadas de ponta a ponta,
com relatório por plataforma, commit e requisito. Revisar formatos com consumidor
externo de teste, comparar hashes de dados e fazer ensaio de recuperação/rollback.

Não é possível provar ausência absoluta de bugs. Critério é evidência atual,
limites conhecidos e nenhum defeito crítico conhecido; risco residual fica explícito
sem converter itens pendentes em sucesso.

## Fora do escopo

Sem prometer compatibilidade com plataformas não testadas ou expandir o
escopo do produto durante a estabilização. Publicação é decisão final separada.

## Evidência e retomada

Antes de marcar a fase concluída, criar VERIFICATION.md nesta pasta com commit,
ambiente, critério, comando/cenário, resultado, evidência e pendências. Registrar
falhas e correções; revisão visual e publicação não são inferidas de CI verde.
Após cada incremento, atualizar STATE.md com a próxima ação concreta.
