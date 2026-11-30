# GSD — Estado

Fase 00: remediação técnica anterior verificada; substituição autorizada dos
ícones herdados por geometria original v01 em verificação visual e CI.
Fase 01 não iniciada. Release v0.1.0 não aprovado e não publicado.

## Histórico preservado

- Upstream: https://github.com/piskelapp/piskel.git
- Baseline: `13ada0e22d71712cd5b06586c9a13a48a389689e`, 2.090 commits.
- Merge de importação: `bd191f42e5f5c429c0a3b5ef12fbc1cebdec6874`.
- Os oito commits GSD originais e todo o baseline continuam ancestrais de main.
- LICENSE intacta; conteúdo README upstream preservado abaixo de aviso do fork; sem force push.
- Visibilidade pública e branch main preservadas; publicação automática desativada.

## Remediação atual

- npm audit: 26 → 0; varredura adicional das bibliotecas: 0 alertas reportados.
- Removidos spritesmith/request e rmdir; Vite/adm-zip/nw-builder/transitivas atualizados.
- jQuery 3.7.1 e UI 1.14.2 custom gerados de pacotes fixados no lock.
- 74 PNGs da interface substituídos por originais; atlas verificado em RGBA e CSS/retina.
- Fechamento HTML do Spectrum, alvo de soltura da paleta e máscara de frames corrigidos.
- Textos MIT recuperados e avisos NeuQuant incluídos; 9 arquivos de licença no build.
- Node 22 validado; verificação definitiva em checkout limpo fora de Documents,
  após bloqueios de leitura do ambiente local.

## Verificações

- Instalação, lint (8 avisos herdados), build e spec-check (324 claims): PASS.
- Unitários locais: 121 PASS; cenário 16x16: 3/3; ordenação da paleta: 9/9.
- CI final do código `b29ec205a8569efc748d3e439ca8a46fe379d66c`:
  https://github.com/maiam/orvalis-asset-studio/actions/runs/46324501602
- CI: 121 unitários e 789 integrações por sistema (Linux/macOS), todos PASS.
- Visual: 237 execuções (79 testes × 3), sem retries; todas PASS.
- Nenhum teste flaky foi reportado na execução final.
- Referências visuais preservadas; zero retries no projeto visual.
- Ver phases/00-foundation/REMEDIATION.md e evidence/remediation/.

## Substituição original em verificação

O usuário autorizou criar substitutos originais após não encontrar registros da
pasta herdada. 37 funções raster + 18 glifos criados com geometria própria;
fontes antigas arquivadas fora do build e créditos históricos preservados.
Ver phases/00-foundation/ORIGINAL-ICONS.md. Testes iniciais passaram; referências
visuais e CI final da substituição ainda pendentes. Não avançar à Fase 01.
