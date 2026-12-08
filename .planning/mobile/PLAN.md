# GSD: rodada mobile do Orvalis Asset Studio

Escopo: editor web em telas de toque. Jornada alvo: localizar o baú do catálogo
ou importar PNG, retocar um pixel, desfazer, salvar como cópia e exportar PNG.
Preservar a experiência desktop. Sem novos assets, Drive, PWA ou integração com
o jogo. Cada fase tem branch e PR próprias; mesclagem depende de Pedro.

| Fase | Entrega e critério de saída |
|---|---|
| MOB-00 | Linha de base do aviso, acesso ao catálogo e isolamento do toque da UI. Registrar emulação e aparelhos separadamente. |
| MOB-01 | Canvas prioritário, painéis leves e timeline recolhível em telas pequenas; alvos principais 44×44 px, sem scroll horizontal da página nem perda de estado ao girar. |
| MOB-02 | Separar desenho de navegação. Zoom e modo Mão primeiro; pinça só com evidência. Toque pinta o pixel esperado, navegação não muda RGBA nem cria revisão. |
| MOB-03 | Completar busca com teclado, importação, edição, desfazer, cópia e exportação. Comparar dimensões, alfa e RGBA após reabrir. |
| MOB-04 | Aceite em Safari no iPhone e Chrome no Android físicos, emulação como regressão e quatro checks de CI; sem regressão no desktop. |

## MOB-00: evidência inicial

Base: main `5653bd3b02ce10998e42a609c5fcbcf335a63570`, sem alteração
no produto. Os testes exercitam o aviso existente, canvas e prévia
`?sprites=demo`; não declaram compatibilidade de um aparelho real.

- Chromium 158/Linux, Playwright: iPhone 390×720 e 844×390 com perfil Safari;
  Android 360×640 com perfil Chrome. Os três cenários de acesso, busca do baú,
  saída com retorno de foco, zero erros JS e PNG inalterado passaram.
- Regressões executadas: os dois cenários do aviso e os três do catálogo novo.
  Total local: 8/8. Sem retries.
- WebKit emulado do aviso já tem evidência histórica em
  [MOBILE-ACCESS.md](../MOBILE-ACCESS.md). Catálogo no Safari/WebKit e teste
  em aparelhos físicos não foram executados nesta rodada. Não remover o aviso
  nem anunciar suporte completo a iOS a partir do User-Agent simulado.

### Roteiro para aparelho real (pendente)

Anotar modelo, OS, navegador, orientação e build. Abrir `?sprites=demo`;
fechar o aviso se aparecer; tocar em Arquivos, abrir Sprites originais,
buscar “bau”, fechar o catálogo e conferir que o desenho não mudou. Em
retrato e paisagem, confirmar que um toque voluntário no centro do canvas
pinta um pixel. Repetir com barra do navegador expandida e recolhida.
Não usar biblioteca ou desenho real; registrar reprovação com foto/vídeo ou
descrição e ambiente. O resultado físico é gate do aceite MOB-04, não evidência
já disponível na MOB-00.
