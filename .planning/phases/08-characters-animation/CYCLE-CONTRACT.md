# 08.01a — Contrato e núcleo dos ciclos

A primeira entrega é interna: valida ciclos e permite amostragem temporal
e de pixels em uma cópia do documento. Ainda não salva ciclos em .piskel
nem altera a régua de quadros, a UI de preview ou os exportadores.
Arquivos antigos sem ciclos continuam seguindo o fluxo anterior.

## Dados v1

`{version:1, cycles:[...]}`. Cada ciclo contém:

- ID curto e explícito, nome, direção (`none` ou oito pontos de bússola)
  e repetição `loop`/ `once`. Mesmo nome pode aparecer em direções
  distintas. IDs e pares nome/direção são únicos.
- Pivô inteiro no espaço nativo, origem no canto superior esquerdo,
  aceitando as bordas direita/inferior. Um passo pode sobrescrever seu pivô.
- Uma lista ordenada de passos `{frame,durationMs,pivot?}`, com quadros
  de índice zero. Um quadro pode ser repetido e a lista pode usar ordem
  diferente da timeline. Nenhuma quantidade de poses é fixada.
- Durações inteiras de 1 a 60.000 ms por passo, até dez minutos por ciclo,
  64 ciclos e até 1.024 passos por ciclo. O FPS e as preferências de quadros
  ocultos do editor não mudam a lista explícita.

O início do passo é inclusivo, o fim exclusivo. Um loop volta ao primeiro
passo no limite total; tocar uma vez mantém o último e indica final.
O consumidor recebe quadro, índice do passo, pivô e RGBA composto nativo.
O preview inicial usa cópia do histórico nativo (máximo de um milhão de
amostras). Edições após a captura não alteram essa cópia.

## Editar a estrutura sem trocar poses silenciosamente

Os pontos relevantes são `PiskelController.addFrameAt`, `removeFrameAt`,
`duplicateFrameAt`, `moveFrame`, importação e comandos da fase 06. Antes
de ligar a gravação, garantir que todos os fluxos emitem ou usam o mapa
correto de quadros antigos para novos na mesma etapa do histórico. O
núcleo já aceita mapeamento explícito (um destino por quadro preservado,
`null` para remoção). Ele preserva a ordem dos passos, ajusta os índices,
remove passos de quadros excluídos e remove um ciclo que perde todos os
passos. Não adivinha remapeamento ausente, nem aplica redimensionamento
de pivôs silenciosamente. Essas integrações, UI e ida/volta de arquivo são
o restante de 08.01; F08-01 só fecha com evidência de ponta a ponta.

## ADR-043 — Articulação 2D e UV, direção técnica

Ciclos e poses reaproveitam o quadro composto RGBA e o histórico nativo.
O rig futuro é árvore acíclica de partes 2D; pivôs em pixels nativos e
ordem de composição explícita, com transformação de pai para filho.
Primeiro raster determinístico em memória com nearest-neighbor e edição
reversível. A primeira versão não promete interpolação curvilínea, malha,
skinning ou rig 3D. A ferramenta UV futura limita-se às seis faces do
cubo, reaproveitando a orientação e as regras de amostragem da fase 05.
Nenhum raster de partes ou alteração UV está incluído neste PR.
