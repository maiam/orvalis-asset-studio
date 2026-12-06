# Piloto GSD — Coleção local Tiny Town

Autorizado como piloto separado, sem mudar o escopo da fase 08.
Entrada: coleção Tiny Town 1.1, pelo próprio Kenney, licença CC0 1.0.
Origem da revisão: https://opengameart.org/content/tiny-town (publicação do autor).
ZIP: https://opengameart.org/sites/default/files/kenney_tiny-town.zip
SHA-256: `9768692dccff1d706408a5aedd6ca4f6cd1409506cbc84cb2f862919764be977`.
O aviso do ZIP está em `licenses/kenney-tiny-town-CC0.txt`. Os 27 PNGs individuais
de `Tiles/` são mantidos byte a byte no catálogo; os nomes e categorias são
curadoria do Studio. Sem copiar prévias, mapas, logotipos nem o ZIP.

## Entrega e aceite

- Com `?assets=demo`: Arquivos → Biblioteca de assets → Coleção Tiny Town
  (demo). Filtrar terreno, natureza, construções e objetos; escolher uma
  miniatura inteira 16×16, sem interpolação. Navegar não grava nada.
- Abrir como cópia cria um novo rascunho editável no projeto escolhido. A
  biblioteca e seu fluxo PNG existentes preservam RGBA. O original não muda.
  Sem projeto ou com descarte de alterações recusado não cria cópia.
- Origem, versão, licença e ID da peça aparecem no detalhe do asset e
  acompanham duplicação, revisão no mesmo asset e backup/restauração. A
  extensão opcional do manifesto de projeto não requer migração do IndexedDB.
  PNG puro ou exportação de arquivo isolado não carregam esse manifesto.
- Sem serviço ou credencial externa, sem importação do Pixel Art Atlas, sem
  publicação no jogo. Fora do modo demo o botão não aparece.

## Verificação

O teste Playwright `test-tiny-town.spec.ts` cobre interface, filtro, proteção
sem projeto, criação, RGBA/alpha, reload, duplicação, backup com origem,
recusa de URL adulterada e restauração que abre o asset com os mesmos pixels.

Verificado em 06/12/2026 (Linux/Chromium): os 27 PNGs correspondem byte a byte
ao ZIP; build, TypeScript, lint (8 avisos preexistentes), 324 claims, 244
unitários e 9 integrações da Biblioteca passaram. Após ampliar o cenário para
recusa de descarte de edição, o teste do piloto passou novamente. CI do PR e
implantação não foram usadas como evidência desta rodada local.
