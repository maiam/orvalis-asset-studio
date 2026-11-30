# Fase 03 — Editor de precisão

Versão alvo: 0.4.0. Implementação autorizada e em verificação desde 2026-11-30.
Entrada: Fase 02 tecnicamente verificada. Saída: todos os critérios abaixo com evidência real.

## Objetivo e entrega

Adaptar os recursos existentes a regras explícitas de produção: presets
16/32/64/128/256, paletas por projeto, grade, simetrias, alpha, redimensionamento
nearest neighbor e preview de repetição.

## Incrementos executáveis

03.01. Inventariar grade, espelhamento, paletas, tile mode e resize já existentes para reutilizar antes de ampliar.

03.02. Conectar presets e perfis de projeto à biblioteca, com regras de dimensões, RGBA e transparência.

03.03. Expor simetria nos dois eixos e repetição 3x3; alterações no preview não gravam pixels extras.

03.04. Implementar validador com resultado estruturado: regra, severidade, localização e sugestão; correções somente por ação explícita e com undo.

03.05. Validar exportação nativa e redimensionamento sem interpolação, incluindo paletas com alpha parcial.

## Interfaces existentes a reaproveitar

- `src/js/controller/settings/resize/ResizeController.ts`
- `src/js/controller/settings/preferences/GridPreferencesController.ts`
- `src/js/controller/settings/preferences/TilePreferencesController.ts`
- `src/js/service/palette/PaletteService.ts`
- `src/js/utils/CanvasUtils.ts`
- `src/js/model/Frame.ts`

Os contratos adicionais descritos no plano são propostas, não módulos já implementados.

## Critérios observáveis

- **F03-01 — Resolução e RGBA:** Exportar 16x16 produz 256 amostras RGBA, com dimensões, cores e alpha previstos em fixture, sem interpolação.
- **F03-02 — Escala e simetria:** Escalar 16x16 para 32x32 replica cada pixel em bloco 2x2; espelhamento horizontal/vertical bate com coordenadas esperadas e pode ser desfeito.
- **F03-03 — Perfil e paleta:** Trocar projeto carrega sua paleta/perfil; o validador aponta cor fora da paleta, dimensões incorretas e alpha proibido sem modificar o asset.
- **F03-04 — Repetição:** Preview 3x3 atualiza ao desenhar, mas o documento/export continuam com o tamanho original; grade e zoom não alteram pixels.

## Verificação

Fixtures pequenas com valores RGBA conhecidos e comparação exata; testes
parametrizados por preset/eixo; exportar e decodificar PNG. Revisar visualmente
grade e repetição, sem usar screenshot como única prova de pixels corretos.

Distinguir suavização de visualização e alteração dos pixels reais. Paletas
podem conter transparência parcial; a validação deve comparar RGBA conforme o
perfil, sem reduzir alpha silenciosamente.

## Fora do escopo

Sem gerador procedural, quantização destrutiva automática ou mudança de
resolução silenciosa. Regras incompatíveis geram diagnóstico, não perda de dados.

## Evidência e retomada

Antes de marcar a fase concluída, criar VERIFICATION.md nesta pasta com commit,
ambiente, critério, comando/cenário, resultado, evidência e pendências. Registrar
falhas e correções; revisão visual e publicação não são inferidas de CI verde.
Após cada incremento, atualizar STATE.md com a próxima ação concreta.

## Andamento dos incrementos

03.01 inventariado em INVENTORY.md. 03.02–03.05 implementados, em verificação.
Ver VERIFICATION.md para resultados, falhas reais e pendências de CI/visual.
