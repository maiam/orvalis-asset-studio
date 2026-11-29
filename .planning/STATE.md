# GSD — Estado

Fase 00: remediação técnica verificada; CI final concluída com sucesso.
A rastreabilidade de atribuições dos ícones herdados continua pendente.
Fase 01 não iniciada. Release v0.1.0 não aprovado e não publicado.

## Histórico preservado

- Upstream: https://github.com/piskelapp/piskel.git
- Baseline: `13ada0e22d71712cd5b06586c9a13a48a389689e`, 2.090 commits.
- Merge de importação: `bd191f42e5f5c429c0a3b5ef12fbc1cebdec6874`.
- Os oito commits GSD originais e todo o baseline continuam ancestrais de main.
- LICENSE e README upstream permanecem byte a byte; sem force push.
- Visibilidade pública e branch main preservadas; publicação automática desativada.

## Remediação atual

- npm audit: 26 → 0; varredura adicional das bibliotecas: 0 alertas reportados.
- Removidos spritesmith/request e rmdir; Vite/adm-zip/nw-builder/transitivas atualizados.
- jQuery 3.7.1 e UI 1.14.2 custom gerados de pacotes fixados no lock.
- 74 ícones fonte preservados e verificados em RGBA e coordenadas CSS/retina.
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

## Pendência de liberação

O SVG interno da pasta existe, mas não identifica autor/licença da fonte externa
Folder by Simple Icons citada no README. Também não foi comprovada a versão
histórica das concessões CC Attribution herdadas. Créditos e concessões originais
permanecem preservados; nenhuma permissão paga foi presumida.

Próxima ação: resolver essa proveniência/permissão, ou preparar substituição
identificada como própria e revisar explicitamente a diferença visual, ainda na
Fase 00. Não iniciar Fase 01 nem publicar release com essa pendência aberta.
