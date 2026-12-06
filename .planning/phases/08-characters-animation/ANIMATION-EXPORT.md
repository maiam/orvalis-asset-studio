# 08.04 — Spritesheet e manifesto de animações v1

## Uso

Abra o Studio com `?animation=demo`, entre em **Arquivos → Ciclos de
animação (demo)** e salve pelo menos um ciclo. **Baixar ZIP das animações**
exporta todos os ciclos salvos do documento atual, incluindo suas direções.
Rascunhos não salvos no formulário não entram. O download não muda pixels,
ciclos, histórico nem arquivos nativos.

## Contrato

O ZIP contém somente `spritesheet.png` (PNG RGBA8) e `animation.json` (UTF-8).
O manifesto identifica `format: "orvalis-animation"` e `version: 1`.
Um consumidor deve verificar ambos antes de interpretar o restante.

| Campo | Conteúdo |
| --- | --- |
| `image` | `file`, `width`, `height` do PNG, em pixels |
| `frames[]` | `sourceFrame` (índice 0 da timeline para rastreio) e `rect: {x,y,width,height}` na prancha |
| `cycles[]` | `id`, `name`, `direction`, `repeat`, `pivot: {x,y}` padrão e `steps[]` |
| `steps[]` | `atlasFrame` (índice 0 em `frames`), `durationMs` e `pivot: {x,y}` efetivo |

Os retângulos têm origem no canto superior esquerdo da prancha, sem rotação,
recorte ou redimensionamento. Retângulos são semifechados: incluem x,y e
excluem x+width,y+height. O pivô usa a origem do próprio quadro e pode estar
na borda direita ou inferior. Para alinhar o sprite a uma posição, desenhe
o retângulo com o canto superior esquerdo em posição menos pivô. Use
amostragem nearest-neighbor no consumidor e, se necessário, desabilite
mipmaps; não há espaçamento entre células. Células sem quadros são
transparentes.

A prancha inclui cada quadro referenciado uma vez, em ordem crescente de
`sourceFrame`. A ordem animada vem de `steps`, que pode reusar quadros.
O início do passo é inclusivo; a soma das durações define o limite do ciclo.
`loop` volta ao primeiro passo nesse limite, `once` mantém o último.
O FPS do editor não é usado. Exemplo: dois passos de 90 e 120 ms em loop
mostram a primeira pose de 0 a 89 ms, a segunda de 90 a 209 ms e a primeira
de novo em 210 ms.

Exportação usa composição RGBA nativa e é limitada a 4096 por lado,
4.194.304 pixels na prancha e 16.777.216 amostras de trabalho das camadas.
Documentos sem ciclos abrem normalmente; não ganham ciclos automáticos.
Não há dependência nova, conversão para formato de motor ou upload externo.

## Evidência local

Linux/Chromium: build, lint/TypeScript (oito avisos herdados), 324 claims,
257 unitários e cinco integrações passaram. Um consumidor separado abriu
o ZIP efetivamente baixado pela interface, decodificou o PNG e recompôs os
quadros comparando RGBA, pivôs, tempos de fronteira, repetição e direções.
Também foi exportado pelo editor o exemplo Acenar, com duas poses do
personagem articulado e conferência da luva nos dois quadros. CI e deploy
são verificações separadas.
