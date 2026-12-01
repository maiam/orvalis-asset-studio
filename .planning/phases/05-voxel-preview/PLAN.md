# Fase 05 — Visualização voxel

Versão alvo: 0.6.0. Autorizada em 2026-12-01; implementação e verificação em andamento.
Entrada: Fase 04 tecnicamente verificada. Saída: todos os critérios abaixo com evidência real.

## Objetivo e entrega

Visualizar um cubo 3D real com texturas independentes nas seis faces e uma
pequena composição de blocos para conferir repetição, orientação e alpha.

## Incrementos executáveis

05.01. Fazer prova técnica e ADR do renderizador WebGL, priorizando compatibilidade, tamanho e isolamento do editor 2D.

05.02. Definir convenção de faces, UV e orientação; associar cada face a asset/revisão ou documento ativo.

05.03. Implementar nearest filtering, câmera orbital e atualização por mudança de pixels; liberar recursos gráficos ao fechar painel.

05.04. Adicionar composição pequena repetida e controles de fundo/luz para inspeção, sem gravar esses efeitos nos pixels.

05.05. Tratar ausência/perda de WebGL com mensagem e manter edição/exportação 2D disponíveis.

## Interfaces existentes a reaproveitar

- `src/js/Events.ts`
- `src/js/model/Frame.ts`
- `src/js/rendering/PiskelRenderer.ts`
- `src/js/controller/preview/PreviewController.ts`

Os contratos adicionais descritos no plano são propostas, não módulos já implementados.

## Critérios observáveis

- **F05-01 — Seis faces:** Atribuir seis fixtures assimétricas produz faces e orientação esperadas; salvar/reabrir restaura o mapeamento por ID/revisão.
- **F05-02 — Atualização e nitidez:** Editar pixel atualiza somente a textura associada; zoom mantém texels nítidos, sem alterar RGBA do documento.
- **F05-03 — Resiliência:** Fechar/reabrir preview não acumula texturas; perda de contexto ou WebGL indisponível não interrompe salvar/exportar 2D.

## Verificação

Fixture com nomes/setas nas faces; inspeção real em navegador com WebGL,
testes de associação e atualização de eventos, perda de contexto e contagem de
recursos. Registrar navegador/GPU; screenshot 3D não terá igualdade entre GPUs
como único critério de correção.

Cor e transparência no preview podem diferir conforme iluminação/composição.
Separar comparação numérica dos pixels de aparência do material renderizado.

## Fora do escopo

Sem modelador 3D, física, geração de mundos ou acoplamento ao motor dos jogos.
A biblioteca gráfica será escolhida por ADR na entrada desta fase.

## Evidência e retomada

Antes de marcar a fase concluída, criar VERIFICATION.md nesta pasta com commit,
ambiente, critério, comando/cenário, resultado, evidência e pendências. Registrar
falhas e correções; revisão visual e publicação não são inferidas de CI verde.
Após cada incremento, atualizar STATE.md com a próxima ação concreta.

## Progresso atual

05.01–05.05 implementados inicialmente; prova WebGL e integrações locais PASS.
Ver CONTRACT.md, USAGE.md e VERIFICATION.md. Próxima ação: revisão das
referências oficiais e CI Linux/macOS/visual via PR. Sem iniciar Fase 06.
