# Fase 08 — Personagens e animações

Versão alvo: 0.9.0. Ciclos, recorte inicial da articulação, UV de cubo e ZIP com manifesto implementados; [verificação integrada em 08.05](VERIFICATION.md).
Entrada: escopo local da Fase 07 tecnicamente verificado; ensaio externo F07-04 adiado pelo usuário e independente deste fluxo local. Saída: todos os critérios abaixo com evidência real.

## Objetivo e entrega

Organizar ciclos de personagem e exportação, além de um fluxo inicial de
partes articuladas 2D, pivôs/hierarquia simples e pintura UV de blocos. Reaproveitar
frames/camadas e o preview voxel, preservando a edição pixel a pixel.

## Incrementos executáveis

08.01. Adicionar conjuntos de animação com nome, direção, duração e pivô, sem número fixo de poses. [Base 08.01a: contrato, temporização e snapshot](CYCLE-CONTRACT.md); [08.01b: criação, timeline, preview e persistência](CYCLE-EDITOR.md).

08.02. Criar montagem por partes com transformações 2D, pivôs e hierarquia sem ciclos; interpolação/configuração explícitas e rasterização em frames para exportar. [Recorte inicial: repouso e pose, transição em degrau](RIG-POSES.md).

08.03. Introduzir mapa UV 2D para o cubo da Fase 05 e atualização de suas faces; preservar coordenadas nativas e nearest neighbor. [Demo isolada de pintura](UV-PAINT.md).

08.04. Implementar exportação de spritesheet e manifesto com ordem, retângulos, durações, pivôs e nomes de ciclos; documentar contrato. [ZIP e manifesto v1](ANIMATION-EXPORT.md).

08.05. Testar arquivo legado e novo metadado, edição após rasterização, reabertura e undo de operações compostas.

## Interfaces existentes a reaproveitar

- `src/js/model/Frame.ts`
- `src/js/model/Layer.ts`
- `src/js/controller/FramesListController.ts`
- `src/js/controller/preview/PreviewController.ts`
- `src/js/controller/settings/exportimage/PngExportController.ts`
- `src/js/service/HistoryService.ts`

Os contratos adicionais descritos no plano são propostas, não módulos já implementados.

## Critérios observáveis

- **F08-01 — Ciclos e direções:** Criar personagem com dois ciclos, durações e direções definidas; salvar/reabrir e preview respeitam ordem, tempo e pivôs.
- **F08-02 — Partes e articulação:** Montagem de três partes com pivôs/hierarquia pode ser animada e rasterizada em frames; ciclos de parentesco são recusados e undo restaura estado.
- **F08-03 — UV de cubo:** Pintar região UV atualiza face correta do cubo, com orientação e limites conhecidos, sem contaminar faces não selecionadas.
- **F08-04 — Exportação documentada:** Spritesheet+manifesto permitem a um consumidor de teste reconstruir ciclos, duração, posições e pivôs; arquivos antigos continuam abrindo.

## Verificação

Fixtures de animação e consumidor de manifesto que recompõe cada frame;
comparar RGBA/pivôs/tempos com a fonte. Validar visualmente playback, hierarquia
e orientação UV. Separar fidelidade dos pixels rasterizados de limites de
interpolação declarados para as partes.

Fase de maior variação de escopo: registrar ADR da rasterização e do modelo
de articulação antes de implementar. O recorte inicial é rig 2D e UV de cubo;
malhas arbitrárias/skinning 3D exigiriam nova fase, não uma conclusão fictícia.

## Fora do escopo

Sem editor completo de malhas, rigging 3D, retargeting ou promessa de
exportação universal para todos os motores. Conteúdo artístico não é gerado por
esta fase automaticamente.

## Evidência e retomada

Antes de marcar a fase concluída, criar VERIFICATION.md nesta pasta com commit,
ambiente, critério, comando/cenário, resultado, evidência e pendências. Registrar
falhas e correções; revisão visual e publicação não são inferidas de CI verde.
Após cada incremento, atualizar STATE.md com a próxima ação concreta.
