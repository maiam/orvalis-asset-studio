# Roadmap — plano completo

| Fase | Versão | Entrega |
|---|---|---|
|00|0.1.0|Fundação e auditoria|
|01|0.2.0|Interface|
|02|0.3.0|Biblioteca|
|03|0.4.0|Editor de precisão|
|04|0.5.0|Motor procedural (MVP)|
|05|0.6.0|Preview voxel|
|06|0.7.0|API de comandos|
|07|0.8.0|IA|
|08|0.9.0|Personagens e animações|
|09|0.10.0|Integrações|
|10|0.11.0|Desktop|
|11|1.0.0|Estabilização|

Nenhuma fase posterior começa antes da verificação técnica da anterior.
Versões são alvos; não indicam releases publicados. Fases 00–05 verificadas tecnicamente. Fase 06: contrato, comandos, lotes, verificação integral e exemplos executados; aceite conforme a CI da PR final. Fase 07 local verificada. O teste externo F07-04 está adiado por decisão do usuário. Fase 08 verificada tecnicamente no recorte de demonstração; Fase 09 iniciada com prévia local; fases 10–11 não iniciadas.

## Planos de execução

- [Plano completo](PLAN.md)
- [Requisitos](REQUIREMENTS.md) e [rastreabilidade](TRACEABILITY.md)
- [Estratégia de verificação](VALIDATION.md)
- [01-identity-interface](phases/01-identity-interface/PLAN.md)
- [02-asset-library](phases/02-asset-library/PLAN.md)
- [03-precision-editor](phases/03-precision-editor/PLAN.md)
- [04-procedural-engine](phases/04-procedural-engine/PLAN.md)
- [05-voxel-preview](phases/05-voxel-preview/PLAN.md)
- [06-command-api](phases/06-command-api/PLAN.md)
- [07-ai-workflows](phases/07-ai-workflows/PLAN.md)
- [08-characters-animation](phases/08-characters-animation/PLAN.md)
- [09-storage-integrations](phases/09-storage-integrations/PLAN.md)
- [10-desktop-app](phases/10-desktop-app/PLAN.md)
- [11-stabilization-release](phases/11-stabilization-release/PLAN.md)

## Melhorias a priorizar

- [Normal map junto da textura procedural](backlog/PROCEDURAL-NORMAL-MAPS.md): saída opcional de relevo para areia e pedra (NM-01/NM-02, entregues na PR #29; [implementação](backlog/PROCEDURAL-NORMAL-MAPS-IMPLEMENTATION.md)). Prévia sob luz, vínculo com revisão e consumo (NM-03/NM-04) seguem planejados. Sem alterar os marcos em andamento.
