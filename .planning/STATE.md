# GSD — Estado

Fase 00: remediação técnica e substituição autorizada dos ícones herdados por
geometria original v01 verificadas. CI final concluída com sucesso. Fechamento técnico em
phases/00-foundation/CLOSURE.md.
Plano completo das fases 01–11 detalhado a pedido do usuário.
Fase 01 verificada tecnicamente: interface, timeline e idiomas.
Nenhuma versão de lançamento aprovada ou publicada.
Ver PLAN.md, ROADMAP.md, REQUIREMENTS.md, TRACEABILITY.md e VALIDATION.md.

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

## Verificações anteriores (remediação)

- Instalação, lint (8 avisos herdados), build e spec-check (324 claims): PASS.
- Unitários locais: 121 PASS; cenário 16x16: 3/3; ordenação da paleta: 9/9.
- CI final do código `b29ec205a8569efc748d3e439ca8a46fe379d66c`:
  https://github.com/maiam/orvalis-asset-studio/actions/runs/46324501602
- CI: 121 unitários e 789 integrações por sistema (Linux/macOS), todos PASS.
- Visual: 237 execuções (79 testes × 3), sem retries; todas PASS.
- Nenhum teste flaky foi reportado na execução final.
- Referências visuais preservadas; zero retries no projeto visual.
- Ver phases/00-foundation/REMEDIATION.md e evidence/remediation/.

## Substituição original verificada

O usuário autorizou criar substitutos originais após não encontrar registros da
pasta herdada. 37 funções raster + 18 glifos criados com geometria própria;
fontes antigas arquivadas fora do build e créditos históricos preservados.
Ver phases/00-foundation/ORIGINAL-ICONS.md e evidence/original-icons/.

- 90 referências visuais revisadas: 42 alteradas nos ícones, 48 idênticas;
  dimensões preservadas. Tolerância visual zero e nenhum retry visual.
- CI final: https://github.com/maiam/orvalis-asset-studio/actions/runs/46328702422
- Código verificado: `3c72438ce5918257f7386c01921724efd5972b11`.
- Linux/macOS: 121 unitários e 790 integrações por sistema, todos PASS.
- Visual: 237 execuções (79 testes × 3), todas PASS. Nenhum flaky reportado.
- Instalação, lint (8 avisos herdados), spec-check (324 claims), npm audit (0),
  reconstrução dos 132 derivados e build/gates de exclusão: PASS.
- Falha inicial de portabilidade corrigida por normalização decimal dos SVGs;
  PNGs e fonte permaneceram idênticos. Evidência da falha preservada.

Ícones v01 disponíveis para revisão visual do usuário; nenhuma aprovação
artística ou de release foi presumida.

## Continuidade autorizada

O usuário autorizou avançar no plano completo após o fechamento técnico da Fase 00.
Foram registrados 11 planos de execução e 46 requisitos F01–F11, com dependências,
interfaces reais a reaproveitar, critérios observáveis, riscos e evidências exigidas.
Não houve alteração de código, schema, dependência ou configuração de publicação.

## Fechamento da Fase 01

- Código verificado: 0965521b17ef10e6cc9d28fc76551a4ee822f8f8.
- CI final: https://github.com/maiam/orvalis-asset-studio/actions/runs/46456845541
- Linux/macOS: 126 unitários e 800 integrações por sistema, todos PASS.
- Visual: 243 execuções (81 × 3), todas PASS, zero retries/tolerância extra.
- Nenhum flaky reportado. Instalação, lint (8 avisos herdados), build, spec-check
  (324 claims), audit (0) e 132 derivados originais: PASS.
- 92 capturas UI e nove referências de canvas revisadas; preservação dos pixels
  fora da sobreposição antiga comprovada. Falhas intermediárias registradas.
- VERIFICATION.md e evidências em phases/01-identity-interface/.
- Histórico, licença, lockfile, visibilidade pública e publicação desativada mantidos.

Próxima ação do roteiro: incremento 02.01 de phases/02-asset-library/PLAN.md.
A Fase 02 e posteriores continuam planejadas, sem implementação. Não há arte,
tag, pacote ou release aprovado/publicado. O fechamento técnico não presume
aprovação artística do usuário.

## Fase 02 iniciada

Autorizada pelo usuário em 2026-11-30. Branch gsd/02-asset-library.
Contrato em phases/02-asset-library/SCHEMA.md; início de 02.01, armazenamento
isolado e fixtures antes da interface e dos dados reais. Não iniciada a Fase 03.
