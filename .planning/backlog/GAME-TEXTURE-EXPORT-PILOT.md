# GSD — Prova de saída para o jogo

Primeiro recorte: uma revisão da Biblioteca, um destino local, um atlas.
Em `?gameExport=demo`, a Biblioteca baixa **Exportar topo da pedra para o
Orvalis (piloto)** apenas para revisões aprovadas. A seleção do destino é
fixa em `orvalis/pedra-topo`. O exportador valida 32 × 32 nativo, um quadro,
alpha opaco e a paleta de projeto quando definida, sobre o RGBA composto.
A revisão salva é a fonte, nunca o canvas corrente.

O arquivo `pedra-topo.orvalis-texture.json` contém formato
`orvalis-game-texture`, versão 1, destino, ID/digest da revisão, um PNG em
Base64 e o SHA-256 do PNG. O arquivo não inclui segredos, arquivos editáveis
ou dados de outro projeto; o hash não é assinatura.

No jogo, o importador local tem prévia sem escrita e aplicação explícita em
branch de teste. A validação compara os pixels dos atlas gerados fora da face
alvo; a ordem e os IDs não mudam. Ver `docs/STUDIO_TEXTURE_PILOT.md` no
repositório do jogo. Fora de escopo: publicação remota, itens, animação,
normal maps no motor e mudança da prioridade entre fontes 16/32.

## Segundo teste: duas fontes para a areia

O mesmo fluxo exporta para `orvalis/areia`. Quando o alvo já possui fonte
Krita, o importador mostra a de 16 px como efetiva e bloqueia a escrita.
A escolha explícita `--prefer-32` permite uma nova prévia e aplicação da
fonte de 32 px, registrada por tile. O original de 16 px continua no
repositório, e nenhuma regra de precedência dos demais alvos muda.
