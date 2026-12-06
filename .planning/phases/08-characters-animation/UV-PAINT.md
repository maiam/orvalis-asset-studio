# 08.03 — Pintura UV em um cubo

## Recorte e uso

Em `?uv=demo`, abra **Arquivos → Pintar faces do cubo (demo)**.
O mapa mostra seis texturas independentes de 16×16, inicialmente as faces
de um bloco de grama original. Escolha a cor e clique/arraste para pintar.
Clique no nome de uma face para apenas selecioná-la. **Ver face de frente**
alterna entre cubo e inspeção da face selecionada. Com o teclado, selecione
um quadro, mova com as setas e pinte com Espaço. **Desfazer traço** desfaz
um gesto completo (até 32). **Baixar PNG da face** exporta os bytes em
16×16. As pinturas sobrevivem ao fechamento da janela na mesma página;
recarregar restaura o exemplo. Não altera o documento, associações, fontes da
Biblioteca ou histórico do editor. Sem WebGL, a pintura e a exportação 2D
continuam disponíveis. Não há dependência nova nem serviço remoto.

## Orientação e isolamento (F08-03)

A planificação é um seletor visual, não um atlas rotacionado. Cada face
é vista de fora, com linha zero no topo, conforme os cantos e eixos do
ADR-039. A pintura mapeia a posição visual para coordenadas inteiras
dentro da face original; o traço não cruza a borda para outra face.
Apenas o buffer RGBA da face modificada é substituído e enviado para o
renderizador voxel existente, sem flip, com NEAREST. O modo de inspeção
mostra a face exatamente na orientação da grade.

## Evidência local

Linux/Chromium: build, lint/TypeScript (oito avisos herdados), 324 claims,
255 unitários e nove integrações de voxel/articulação passaram. A leitura
WebGL confirmou, para cada face, um texel pintado na orientação correta,
outro texel intacto e apenas um novo upload. No editor real: topo, comparação
byte a byte das seis faces, PNG baixado, undo, teclado e fallback sem WebGL.
CI multiplataforma e publicação são verificações separadas.
