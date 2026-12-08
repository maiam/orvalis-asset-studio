# Pipeline local de sprites originais

Este fluxo transforma **temas** em novas artes para o Orvalis. Não importa
imagens, paletas, contornos, descrições criativas ou metadados visuais do Atlas.
Não instala um catálogo remoto, não inclui os PNGs no build e não escreve nos
manifestos do jogo. Não é o início do SB-01 remoto.

## 1. Inventariar e selecionar

- Fonte textual: Angais/pixel-art-atlas-1.4m, revisão
  `bf78f8c8cbafa6d07718111a94d41e2dd79ddaa7`. Para repetir a extração, ler
  apenas os membros `objects.json` e `split.npy` de
  `pixel-art-16x16-1.4m.zip` em intervalos HTTP 206; não coletar pixels.
  Agrupar por rótulo exato, sem traduzir ou fundir os nomes no inventário.
- Evidência: 6.194 temas distintos, 1.405.308 registros de treino e 4.096 de
  validação. CSV textual entregue separadamente ao responsável.
- Selecionar famílias úteis ao jogo, descartar temas de marcas e verificar o
  catálogo atual para evitar duplicidade. Brief em português, com função,
  tamanho e direção visual. Frequência no Atlas não define prioridade no jogo.

## 2. Criar e validar

Desenhar a partir do brief, sem abrir PNGs do Atlas como referência visual.
O padrão de ícones deste fluxo é 32×32 PNG RGBA, fundo transparente, contorno
legível no tamanho nativo e cor coerente com os outros ícones do lote. O
validador também aceita 16×16 e 64×64 quando o brief justificar.
Gerar uma prancha ampliada sem suavização para revisão, mais arquivos
individuais em `PNGs/<id>.png` e um `manifesto.json`.

O manifesto é uma lista de objetos com `id` (slug estável), `nome`, `grupo`,
`origem` (declaração de desenho original), `arquivo`, `dimensoes` [w, h]
e `sha256` do PNG. A declaração de origem é responsabilidade de quem criou
o lote; passar no teste não comprova direitos nem substitui revisão.

```sh
npm ci
npm run test:original-sprite-lot
npm run --silent check:original-sprite-lot -- /caminho/do/lote/manifesto.json > catalogo-candidato.json
```

Se qualquer item falhar, corrigir antes de revisar a prancha. A saída é privada
e sempre candidata: o comando não publica arquivos nem altera o Studio.

## 3. Revisar e destinar

Estados de produção: fila → desenhado → validado tecnicamente → aprovado
visualmente → integrado. Na revisão, conferir silhueta a 100%, fundo claro e
escuro, consistência e papel no jogo. Registrar aprovação pelos hashes do
lote; edição muda o hash e exige nova revisão. Só depois abrir uma entrega
separada para incluir no catálogo local do Studio ou fazer a integração com
o jogo. Ícones não são tiles nem texturas de bloco.

## Lote piloto: Objetos da aldeia

Lanterna de cais, pão de viagem, baú de ferragens, bolsa de runas, tônico de
orvalho e framboesas do vale. Seis PNGs originais 32×32 transparentes, todos
passaram pelo verificador. A prancha, os PNGs e o manifesto foram entregues
para revisão separadamente e não estão no Git. Próxima família sugerida:
horta e coleta (regador, envelope de sementes, repolho e foice), a confrontar
com os assets existentes antes de desenhar.

## Catálogo local: piloto no editor

Entrada de teste: `/?sprites=demo` → **Arquivos → Sprites originais (demo)**.
O lote candidato v2, com o baú redesenhado, está incluído nativamente no
bundle, sem requisição externa. A busca ignora acentos e encontra nomes e
categorias. O catálogo funciona sem rede depois que o Studio carrega.

**Abrir no editor** abre um novo desenho em 32×32 com a transparência do
PNG e o identificador de origem na descrição. Se o desenho atual estiver
sujo, o Studio pede confirmação; cancelar preserva o desenho. A ação não
escreve na Biblioteca nem altera a revisão de um asset já aberto. Para
guardar o sprite editado, usar **Salvar desenho como novo asset**.

O lint valida o manifesto e os seis originais. Os testes de integração
cobrem a busca, os pixels exatos em modo offline, o cancelamento e a
navegação por toque em viewport de iPhone. A prévia vai ao Git para
revisão; não inclui o Atlas, não habilita o catálogo por padrão e não
altera os manifestos do jogo. Validação em Safari de um iPhone físico e
abertura por padrão são decisões posteriores.
