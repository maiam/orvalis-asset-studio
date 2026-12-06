# Fase 06 — API interna de comandos

Versão alvo: 0.7.0. Incremento 06.01: [contrato v1 documentado](CONTRACT.md).
Incrementos 06.01–06.05 executados. A aprovação final exige os quatro checks da PR de fechamento e sua integração na main.
Veja [a verificação](VERIFICATION.md) e [os exemplos e limites](USAGE.md).
Entrada: Fase 05 tecnicamente verificada. Saída: todos os critérios abaixo com evidência real.

## Objetivo e entrega

Controlar criação, edição, geração, validação, exportação e biblioteca sem
simular mouse/teclado. Uma fachada transacional usará os controladores e serviços
validados, sem duplicar o motor de pixels.

## Incrementos executáveis

06.01. Definir protocolo versionado de comandos, validação, resultados, erros e capacidades; documentar IDs e coordenadas.

06.02. Implementar createAsset, setPixel, fillRectangle, replaceColor, setAlpha, createLayer, createFrame, generateTexture, setPalette, validateAsset, exportPNG e saveAsset.

06.03. Adicionar begin/commit/cancel de lote e undo/redo, com retorno previsível se qualquer comando falhar.

06.04. Executar fluxo completo por teste consumidor da API e comparar resultado com fixture conhecida.

06.05. Documentar exemplos executáveis e limites; preparar adaptador futuro MCP sem abrir servidor remoto por padrão.

## Interfaces existentes a reaproveitar

- `src/js/controller/piskel/PublicPiskelController.ts`
- `src/js/service/HistoryService.ts`
- `src/js/service/palette/PaletteService.ts`
- `src/js/utils/serialization/Serializer.ts`
- `src/js/Events.ts`

Os contratos executáveis atuais estão no módulo de comandos; MCP e transporte remoto continuam propostas.

## Critérios observáveis

- **F06-01 — Automação completa:** Um script cria asset 16x16, camadas/frames, desenha, aplica receita, valida, exporta PNG e salva na biblioteca sem eventos de mouse/teclado.
- **F06-02 — Validação:** Comando inválido, coordenada fora dos limites ou ID inexistente retorna erro estruturado sem alteração parcial.
- **F06-03 — Lotes e histórico:** Lote concluído corresponde a um passo de undo; falha/cancelamento restaura documento e índices de histórico; undo/redo reproduz o resultado.
- **F06-04 — Contrato público:** Exemplos documentados executam em teste; versão incompatível é rejeitada e capabilities informa comandos disponíveis.

## Verificação

Testes consumidores que importam somente a fachada; fixtures RGBA,
rollback com falha intermediária, exportação e persistência; verificar também
editor interativo depois de operações por API.

UI, API e gerador precisam compartilhar as mesmas transações. Não escrever
arrays de pixels por caminho paralelo que ignore histórico, caches ou eventos.

## Fora do escopo

Sem endpoint público, servidor MCP instalado ou execução arbitrária de
JavaScript como comando. Um transporte externo será uma extensão separada.

## Evidência e retomada

Antes de marcar a fase concluída, criar VERIFICATION.md nesta pasta com commit,
ambiente, critério, comando/cenário, resultado, evidência e pendências. Registrar
falhas e correções; revisão visual e publicação não são inferidas de CI verde.
Após cada incremento, atualizar STATE.md com a próxima ação concreta.
