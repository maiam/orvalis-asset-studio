# 08.02 — Pose articulada 2D (primeiro recorte)

ADR-043, detalhamento: a montagem guarda cópias das camadas visíveis do quadro
capturado. Mover, renomear ou excluir camadas no editor não troca a origem de uma
parte silenciosamente. As partes são compostas na ordem capturada, com posição
e pivô em pixels; a transformação do pai se aplica aos descendentes. IDs locais
à montagem, pais ausentes ou cíclicos não são aceitos. Até 8 partes em 128×128.

Versão inicial: repouso e pose, giro em passos de 90°, deslocamento em pixels
inteiros, quadro cortado no limite do canvas, composição RGBA e transição em
degrau (sem interpolação). Pose e montagem são metadados opcionais de .piskel e
backup; nenhuma dependência externa. O rig mantém o tamanho capturado, mesmo
quando o documento muda de tamanho. A rasterização só é liberada com dimensões
iguais e acrescenta repouso e pose ao fim da timeline, em uma nova camada,
sem reescrever pixels antigos. Desfazer reverte a operação inteira.

Entrada opcional: `?rig=demo` → Arquivos → Articulação 2D (demo). Montar
exemplo, ou capturar duas ou mais camadas do quadro atual. Selecionar a peça,
marcar pivô na prévia em repouso, escolher pai/giro/deslocamento, aplicar/salvar e
comparar a pose. UV, interpolação contínua e exportação de manifesto ficam fora.

## Evidência local

Linux/Chromium, 06/12/2026: build, lint/TypeScript (8 avisos herdados), 324
claims e 247 testes unitários passaram. 11 integrações de ciclos, biblioteca,
Tiny Town e rig passaram. O cenário do editor verifica botão ausente sem a
flag, três partes, pivô por clique, giro, recusa de ciclo, alternância, dois
quadros novos, undo/redo e reabertura pela Biblioteca com a mesma pose.
Unitários também cobrem herança, clipping, alpha, metadado corrompido,
captura independente e equivalência dos quadros rasterizados com a prévia.
CI em outros sistemas e implantação são evidências separadas.

## Demo revisada: personagem original

O exemplo geométrico foi trocado por um boneco de pixel art original de
32×32, com cabeça, tronco, braço azul e luva amarela. Ao abrir sem montagem
salva, o painel mostra o exemplo com o ombro marcado e o braço já selecionado.
**Levantar o braço** gira pelo ombro; a comparação mantém a pose em repouso
visível à esquerda. **Montar exemplo** reinicia apenas a prévia do exemplo.
O botão rápido não aparece ao editar a montagem salva ou as camadas capturadas.

Sem arquivo externo, mudança de schema ou aplicação automática ao documento.
Em telas menores que 32×32 ou fora do limite do rig, a prévia usa um exemplo
independente de 32×32; rasterizar continua exigindo dimensões iguais.
