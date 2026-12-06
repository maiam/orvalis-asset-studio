# Rastreabilidade e aceitação

Planejamento não é implementação. Cada requisito detalhado tem uma única fase
responsável, um critério observável no plano e uma evidência exigida no fechamento.

| Requisitos | Fase e plano | Estado | Evidência de saída |
|---|---|---|---|
| F00-01 a F00-06 | [00 — Fundação](phases/00-foundation/CLOSURE.md) | Verificados tecnicamente | CI 46328702422 e evidências de preservação/fluxos |
| F01-01 a F01-05 | [01 — Identidade e interface](phases/01-identity-interface/PLAN.md) | Verificados tecnicamente | [Verificação F01](phases/01-identity-interface/VERIFICATION.md), CI 46456845541 |
| F02-01 a F02-05 | [02 — Biblioteca local de assets](phases/02-asset-library/PLAN.md) | Verificados tecnicamente | [Verificação F02](phases/02-asset-library/VERIFICATION.md), CI 46484869154 |
| F03-01 a F03-04 | [03 — Editor de precisão](phases/03-precision-editor/PLAN.md) | Verificados tecnicamente | [Verificação F03](phases/03-precision-editor/VERIFICATION.md), CI 46497605766 |
| F04-01 a F04-05 | [04 — Motor procedural e MVP](phases/04-procedural-engine/PLAN.md) | Verificados tecnicamente | [Verificação F04](phases/04-procedural-engine/VERIFICATION.md), CI 46549053739 |
| F05-01 a F05-03 | [05 — Visualização voxel](phases/05-voxel-preview/PLAN.md) | Verificados tecnicamente | [Verificação F05](phases/05-voxel-preview/VERIFICATION.md), CI 46643669852 |
| F06-01 a F06-04 | [06 — API interna de comandos](phases/06-command-api/PLAN.md) | Planejados | VERIFICATION.md da fase, ainda não produzido |
| F07-01 a F07-04 | [07 — Inteligência artificial](phases/07-ai-workflows/PLAN.md) | Planejados | VERIFICATION.md da fase, ainda não produzido |
| F08-01 a F08-04 | [08 — Personagens e animações](phases/08-characters-animation/PLAN.md) | Verificados no recorte demo | [VERIFICATION.md](phases/08-characters-animation/VERIFICATION.md): ciclos, articulação, UV, exportação e compatibilidade |
| F09-01 a F09-04 | [09 — Armazenamento e integrações](phases/09-storage-integrations/PLAN.md) | F09-01 e F09-04 parciais no simulado; integrações reais abertas | [Verificação F09](phases/09-storage-integrations/VERIFICATION.md) |
| F10-01 a F10-04 | [10 — Aplicativo desktop](phases/10-desktop-app/PLAN.md) | Planejados | VERIFICATION.md da fase, ainda não produzido |
| F11-01 a F11-04 | [11 — Estabilização e lançamento](phases/11-stabilization-release/PLAN.md) | Planejados | VERIFICATION.md da fase, ainda não produzido |

MVP-01 corresponde às fases 01–04, com jornada integrada em F04-05.
POST-01 corresponde às fases 05–10; a Fase 11 consolida aceitação e lançamento.
Uma fixture, teste simulado ou checklist sem execução não valida integração real,
uso humano ou distribuição de aplicativo. Esses tipos de evidência ficam distintos.
