# Fase 04 — Motor procedural e MVP

Versão alvo: 0.5.0. Verificada tecnicamente; sem release publicado.
Entrada: Fase 03 tecnicamente verificada. Saída: todos os critérios abaixo com evidência real.

## Objetivo e entrega

Gerar texturas nativas determinísticas de areia, pedra, terra, grama,
madeira e folhas. Controlar seed, paleta, intensidade, distribuição, geometria e
transparência, com preview e aplicação ao documento existente.

## Incrementos executáveis

04.01. Definir PRNG e versão de algoritmo explícitos; normalizar parâmetros e rejeitar valores inválidos.

04.02. Implementar funções puras que devolvem RGBA com ruído, manchas, faixas de casca, anéis quadrados e máscaras de folhas; compor seis presets iniciais.

04.03. Adicionar preview separado do documento, cancelamento de geração e proteção contra respostas antigas de worker.

04.04. Aplicar resultado em nova camada ou substituir área mediante escolha, como uma transação de histórico.

04.05. Salvar receita versionada e resultado na biblioteca; permitir reconstruir receitas suportadas.

04.06. Validar fluxo completo do MVP: projeto → gerar → editar → validar → revisar → exportar PNG/backup.

## Interfaces existentes a reaproveitar

- `src/js/model/Frame.ts`
- `src/js/model/Layer.ts`
- `src/js/service/HistoryService.ts`
- `src/js/controller/piskel/PublicPiskelController.ts`
- `src/js/rendering/DrawingLoop.ts`

Os contratos adicionais descritos no plano são propostas, não módulos já implementados.

## Critérios observáveis

- **F04-01 — Determinismo:** Mesma receita normalizada, seed e versão de algoritmo produzem exatamente o mesmo RGBA em execuções repetidas em Linux/macOS; comparar RGBA, não bytes comprimidos do PNG.
- **F04-02 — Seis materiais:** Cada um dos seis presets gera nas resoluções suportadas, respeitando paleta e política de alpha; folhas respeitam a máscara/parâmetro de cobertura definido.
- **F04-03 — Aplicação reversível:** Preview/cancelar não altera documento. Aplicar cria um passo de undo; undo/redo restaura todos os pixels e camadas afetados.
- **F04-04 — Receita persistente:** Salvar, reabrir e regenerar receita suportada reproduz RGBA; algoritmo desconhecido mantém a imagem salva e informa que não pode regenerar.
- **F04-05 — MVP integrado:** Criar projeto local, gerar textura 16x16, editar, validar, salvar revisão, exportar PNG e restaurar backup funciona sem serviços externos.

## Verificação

Vetores de teste determinísticos do PRNG e hashes de RGBA por versão;
integração de cancelamento/worker obsoleto e uma transação de undo. Executar
jornada do MVP desconectada de serviços externos em sessão já carregada;
medir duração por preset/resolução e registrar a máquina, sem promessa numérica
antes da medição.

Math.random e comportamento dependente de GPU não servem como fonte de
reprodutibilidade. Receitas antigas devem manter versão de algoritmo ou recusar
regeneração sem sobrescrever a imagem preservada.

## Fora do escopo

Sem IA, 3D, nuvem ou desktop como condição de uso do MVP. Publicar o MVP
continua sendo ação separada da sua verificação técnica.

## Evidência e retomada

Antes de marcar a fase concluída, criar VERIFICATION.md nesta pasta com commit,
ambiente, critério, comando/cenário, resultado, evidência e pendências. Registrar
falhas e correções; revisão visual e publicação não são inferidas de CI verde.
Após cada incremento, atualizar STATE.md com a próxima ação concreta.

## Fechamento

04.01–04.06 implementados e verificados. Ver VERIFICATION.md para commit, CI,
resultados, limites e histórico de falhas. Fase 05 depende de autorização.
