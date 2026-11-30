# Fase 00 — Ícones originais v01

Substituição autorizada pelo usuário em 2026-11-29, após informar não possuir
registro da origem do ícone Folder by Simple Icons. Escopo ampliado ao conjunto
da interface para remover também os contornos das fontes herdadas sem inventário
confiável: 37 funções raster (74 PNGs normal/retina) e 18 glifos.

## Autoria e compatibilidade

Geometria construída especificamente para este projeto, em designs.js, sem usar
contornos externos como entrada. Manifesto e SVGs editáveis em
assets-src/ui-original/v01/. Licença Apache-2.0 do projeto. Nomes dos arquivos,
classes, pontos Unicode, dimensões, cores funcionais e avanços da fonte mantidos.
Não é uma alegação de exclusividade sobre símbolos convencionais.

Ferramentas fixadas no lock: @resvg/resvg-js 2.6.2, svg2ttf 6.1.0,
ttf2woff 3.0.0 e svgpath 2.6.0. Data da fonte fixada para reconstrução
reprodutível. check:icons compara os 132 arquivos gerados byte a byte.

## Histórico

PNG antigos continuam no histórico Git, recuperáveis no commit ebdf3f7b934f253760c723a4454cc0e0b2652bde.
Fontes antigas movidas para misc/icons/retired-fonts/. Créditos/concessões
históricos preservados, sem relicenciamento das referências arquivadas.
O build exclui misc e assets-src. check:original-ui rejeita hashes dos arquivos
aposentados e nomes de fontes antigas em dest/prod; check:sprites compara os
74 novos PNGs com o atlas e coordenadas CSS em RGBA.
README upstream recebeu somente um aviso inicial do fork; LICENSE intacta.

## Verificação

- lint: PASS, 8 avisos herdados; check:icons: PASS.
- spec-check: 324 claims, 324 cobertas.
- Build e teste 16x16 com desenho/histórico/camadas/frames/reabertura: PASS.
- Teste adicional carrega a fonte real e mede os 18 avanços públicos: PASS.
- 121 unitários PASS; npm audit: 0 achados reportados.
- Geração de referências e estabilidade no container Playwright fixado: 79 +
  237 execuções PASS, sem retries. Execução 46327838927, commit 38bdc249.
- Revisão explícita das 90 imagens: 42 alteradas, 48 idênticas; dimensões iguais
  em todas. Mapas de diferenças inspecionados nas oito pranchas de evidência:
  pixels alterados concentrados nos ícones substituídos, sem mudança observada
  de texto, tela de desenho ou disposição dos controles. Inspeção adicional das
  imagens reais de layout, transformação e camadas; sem cortes observados.
- Referências aceitas como mudança intencional de desenho e registradas no Git.
  Tolerância visual continua zero, sem retries.
- Integrações locais: 790/790 PASS, zero retries.
- Primeira CI completa (46328520562) detectou diferença textual no SVG da
  engrenagem: últimos bits dos resultados trigonométricos variam entre CPUs.
  Coordenadas normalizadas a dez casas decimais; derivados e CI repetidos.
  A falha foi preservada como evidência, sem afrouxar a comparação.
- Prévia v01 revisada tecnicamente; não há aprovação artística do usuário.
- Evidências: evidence/original-icons/.

Fase 01 não iniciada. Nenhum pacote, tag ou release publicado/aprovado.

## Resultado final

CI https://github.com/maiam/orvalis-asset-studio/actions/runs/46328702422,
código 3c72438ce5918257f7386c01921724efd5972b11: instalação, lint, TypeScript,
check:icons (132 derivados), spec-check (324 claims), npm audit (0 achados),
build e verificações de atlas/exclusão de arquivos aposentados PASS.
Linux e macOS: 121 unitários + 790 integrações por sistema, todos PASS.
Visual: 237 execuções (79 × 3), todas PASS com tolerância zero, sem retries.
Nenhum flaky reportado nos logs finais. Arquivos final-ci.json e final-ci.log
registram os resultados e passos completos; dependency-licenses.json atualiza
as declarações das dependências, incluindo as ferramentas apenas de geração.

O produto atual usa a geometria nova. A falta de rastreabilidade dos desenhos
históricos permanece documentada para impedir reuso inadvertido das referências
arquivadas; não foi inventada uma concessão. Repositório público/main preservado,
sem force push. Nenhum pacote, tag ou release publicado; Fase 01 não iniciada.
