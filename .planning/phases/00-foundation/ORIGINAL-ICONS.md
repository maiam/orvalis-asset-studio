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

## Verificação em andamento

- lint: PASS, 8 avisos herdados; check:icons: PASS.
- spec-check: 324 claims, 324 cobertas.
- Build e teste 16x16 com desenho/histórico/camadas/frames/reabertura: PASS.
- Teste adicional carrega a fonte real e mede os 18 avanços públicos: PASS.
- Prévia visual v01 inspecionada; diferenças de referências serão revisadas
  explicitamente antes da CI completa. Não há aprovação artística do usuário.
- Evidências: evidence/original-icons/.

Fase 01 não iniciada. Nenhum pacote, tag ou release publicado/aprovado.
