# Fase 00 — Remediação e verificação

Data: 2026-11-29. Código final: `b29ec205a8569efc748d3e439ca8a46fe379d66c`.
CI: https://github.com/maiam/orvalis-asset-studio/actions/runs/46324501602

A importação e o baseline permanecem preservados. Fase 01 não iniciada.
Nenhum pacote, tag ou release foi publicado; v0.1.0 não está aprovado.

## Dependências e instalação

- npm audit: **26 → 0** ocorrências conhecidas na árvore npm. O lockfile atualizado
  foi reinstalado com npm ci, sem audit fix --force.
- spritesmith/request/get-pixels removidos. O compositor usa pngjs 7.0.0 somente
  para PNGs locais, sem decodificação de URLs. Retina segue exatamente o layout 2x.
- Verificador independente com png-ts compara os **74 ícones** com os atlas,
  pixel RGBA por pixel, através das coordenadas CSS efetivamente geradas.
  Os PNGs fonte não foram alterados. Três fontes têm bytes após IEND: o leitor
  delimita o stream PNG, preservando CRC e arquivos originais.
- rmdir foi substituído por fs.rm recursivo no copiador legado manual.
- Vite 8.4.0, adm-zip 0.6.1, nw-builder 4.26.1 e transitivas corrigidas no lock.
- Node 22/npm 10 usados na verificação local; .nvmrc fixa a linha 22.
  npm 11 apresentou erro interno edgesOut, registrado nos logs.

## Bibliotecas do navegador e compatibilidade

Retire.js 6.1.2 identificou sete alertas em jQuery 1.8.0 e quatro por versão do
UI 1.10.3 custom. Os alertas Datepicker/checkboxradio não demonstram exploração
no custom antigo, que não incluía esses widgets. O relatório por versão foi
preservado, sem confundir detecção com prova de alcance.

Atualizados jQuery para **3.7.1** e UI para **1.14.2**, par compatível segundo
https://blog.jqueryui.com/2026/01/jquery-ui-1-14-2-released/.
O build gera as cópias vendorizadas a partir de pacotes fixados e com integridade
no lockfile. Inclui somente Sortable, suas dependências e utilitários necessários;
não inclui jQuery Migrate. Importações das declarações de tipos foram ajustadas.
A varredura posterior retorna **0, sem alertas reportados**. Isso não constitui
prova de ausência de vulnerabilidades em bibliotecas não detectadas ou no app.

As primeiras verificações identificaram regressões, corrigidas sem alterar as
referências visuais nem tolerar diferenças de pixels:

- Spectrum antigo usava span autocontido. Fechamento HTML explícito preserva os
  dois swatches com jQuery 3.5+, sem restaurar o antigo HTML prefilter vulnerável.
- Soltura da paleta usa tolerância pelo ponteiro, preservando a posição desejada
  ao arrastar para trás, para frente e para a posição seguinte.
- A máscara externa dos frames usa overflow: clip; somente a lista interna rola.
  O aviso inferior podia criar 20px de overflow em uma máscara overflow: hidden.
  O teste de contrato em navegador confirma máscara antiga rolável em 20px,
  máscara com clip fixa em 0 e lista interna ainda rolável em 40px com 13 frames.
  Ver evidence/remediation/mask-scroll-contract.log.
- Diagnóstico temporário de layout foi removido. CI visual repete cada teste
  três vezes, com zero retries e as referências Linux originais.

## Licenças e atribuições

- Apache-2.0 e README upstream preservados byte a byte.
- gif.js v0.1.6 README: MIT 2013 Johan Nordberg; recuperados avisos adicionais
  NeuQuant/Anthony Dekker, LZW e autores do encoder.
- libgif: texto MIT de 2011 anterior à importação Piskel de 2014. Os arquivos
  modificados continuam identificados como derivados, sem alegar igualdade binária.
- Textos MIT de jQuery e UI dos pacotes fixados incluídos.
- Build inclui **9 arquivos de licença/atribuição**, conferidos byte a byte:
  LICENSE, THIRD_PARTY_NOTICES.md e licenses/. Nenhum texto upstream foi apagado.
- canvas-toBlob não está em src; seu crédito histórico no README foi mantido.
- Fontes originais confirmam Sheep #8389 e Undo #10033 e seus autores. Os arquivos
  de concessão CC Attribution sem versão permanecem preservados e distribuídos.

### Pendência de rastreabilidade

O SVG de trabalho do Folder by Simple Icons existe em
misc/icons/source/settings-open-folder-white.svg (histórico a96bc0c7), mas seus
metadados RDF não informam criador, direitos ou licença. O arquivo não confirma
o vínculo com a fonte externa citada no README. Nenhum registro adicional da
origem está disponível. Os termos atuais do Noun Project apontam CC BY 3.0,
mas não provam a versão histórica das concessões baixadas.

Não foi presumida licença paga nem aplicada a licença do projeto moderno
simpleicons.org a um crédito antigo de identidade não confirmada. Preservar
atribuições e resolver a fonte/permissão, ou preparar substituição identificada
como própria com revisão visual explícita, antes de aprovar distribuição.

## Verificações

| Verificação | Resultado |
|---|---|
| npm ci pelo novo lockfile | PASS |
| npm audit | PASS — 0 ocorrências |
| Retire.js após atualização | PASS — 0 alertas reportados |
| Lint + TypeScript | PASS — 8 avisos herdados |
| Spec-check | PASS — 324 claims referenciadas |
| Build e 74 ícones RGBA/retina | PASS |
| Licenças no build | PASS — 9 arquivos idênticos às fontes |
| Unitários locais | PASS — 121 testes |
| Cenário 16x16 local, sem retries | PASS — 3/3 |
| Ordenação de paleta, três direções, sem retries | PASS — 9/9 |
| CI final — unitários e integração Linux/macOS | PASS — 121 unitários + 789 integrações por sistema |
| CI final — 79 testes visuais × 3, sem retries | PASS — 237 execuções |

As leituras de arquivos travaram em cópias locais sob Documents. As verificações
específicas foram repetidas em checkout temporário limpo com as mesmas mudanças.
Os dois testes visuais locais isolados divergiram das referências Linux em
cerca de 1% dos pixels, com geometria estável. A CI no container upstream fixado
é a referência visual de aprovação; a execução macOS não foi declarada aprovada.
O empacotamento desktop não foi executado nem aprovado nesta fase.

## Evidências e limite da entrega

Relatórios atuais em evidence/remediation/. Os arquivos do diretório evidence/
original continuam documentando o baseline anterior, inclusive as 26 ocorrências
iniciais. ci-initial.json/log registram uma tentativa que falhou; não são o
resultado do código final. Não houve atualização de snapshots para aceitar falhas.

CI final concluída com sucesso em todos os jobs, sem testes flaky reportados.
Os arquivos ci-run.json e ci.log registram o código verificado e as contagens.
O commit posterior altera apenas documentação/evidências, usando [skip ci].
A pendência de atribuições impede declarar release aprovado. Nenhuma fase posterior
foi iniciada.
