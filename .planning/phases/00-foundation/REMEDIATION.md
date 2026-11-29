# Fase 00 — Remediação de dependências e atribuições

Data: 2026-11-29. O histórico e o baseline importados continuam preservados.
Esta entrega permanece na Fase 00; não representa aprovação de release.

## Dependências

- Removido spritesmith (request/get-pixels e dependências antigas). Compositor
  local com pngjs 7.0.0, sem decodificadores de URLs. Atlas normal e retina usam
  o mesmo layout com escala exata 2x; os 74 PNGs originais não foram alterados.
- Verificador independente usa png-ts para comparar todos os pixels RGBA dos
  ícones com os atlas através das coordenadas CSS geradas; executado em cada build.
- Três PNGs upstream contêm bytes após IEND: o leitor usa o stream até IEND,
  mantendo os arquivos originais e a verificação de CRC do pngjs.
- rmdir substituído por fs.rm recursivo no copiador legado manual.
- adm-zip 0.6.1, nw-builder 4.26.1 e Vite 8.4.0, com transitivas corrigidas no lock.
- npm audit: de 26 ocorrências (7 críticas/7 altas/12 moderadas) para zero.
  npm 11 encontrou erro interno edgesOut; instalação e correção concluídas com
  Node 22 / npm 10, compatíveis com a CI. .nvmrc fixa a linha 22.

## Bibliotecas do navegador

Retire.js 6.1.2 encontrou sete alertas em jQuery 1.8.0 e quatro por versão do
jQuery UI 1.10.3 custom. Os alertas Datepicker/checkboxradio do UI são por versão;
esses widgets não integravam o custom antigo, não constituindo prova de exploração.

jQuery foi atualizado para 3.7.1 e o UI para 1.14.2. O build reconstitui cópias a
partir dos pacotes npm fixados e com integridade no lockfile, mantendo somente
Sortable e seu grafo de dependências/utilitários. Não foi incluído jQuery Migrate.
A compatibilidade desse par é registrada pelo projeto jQuery UI:
https://blog.jqueryui.com/2026/01/jquery-ui-1-14-2-released/

A varredura posterior retornou 0, sem findings entre as bibliotecas detectadas.
Scanners por versão não provam ausência de falhas e não cobrem todo código/vendor.
CI verifica npm audit a partir de agora. Nenhuma publicação automática foi ativada.

## Licenças e atribuições

- gif.js v0.1.6 README: MIT 2013 Johan Nordberg; preservados avisos adicionais
  NeuQuant/Anthony Dekker, LZW e autores do encoder.
- libgif: licença MIT de 2011, anterior à importação Piskel de 2014; o código
  Piskel permanece identificado como derivado modificado, sem alegar igualdade binária.
- jQuery e UI: textos MIT dos pacotes fixados também incluídos.
- Build inclui LICENSE, THIRD_PARTY_NOTICES.md e licenses/ no produto gerado.
- canvas-toBlob não está mais em src; o crédito histórico do README foi mantido.
- Páginas originais confirmam Sheep #8389 e Undo #10033 e seus autores.
  Arquivos originais de concessão CC Attribution sem versão permanecem preservados.
- Origem exata do Folder by Simple Icons e versão histórica das concessões CC
  ainda precisam de confirmação antes de release. Não foi adotada a licença
  do projeto moderno simpleicons.org como se fosse prova da autoria antiga.

## Verificação

Em andamento: instalação limpa, lint, spec-check, unitários, cenário 16x16 e CI
com suíte completa Linux/macOS e 79 comparações visuais. Evidências definitivas
serão registradas aqui após a execução do código final.

Evidências e relatórios estão em evidence/remediation/. Os relatórios originais
em evidence/ documentam o baseline anterior e não devem ser confundidos com os
resultados atuais. Não iniciar Fase 01 nem publicar v0.1.0 com lacunas pendentes.
