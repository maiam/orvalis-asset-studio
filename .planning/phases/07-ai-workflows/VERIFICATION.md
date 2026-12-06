# Verificação — Fase 07

## 07.01 — Interface e capacidades

Base: `5aa6af377740eef671787310fdf5b5424fbf4fae` (Fase 06 integrada).
Ambiente local: Linux, Node 24.22.3, Chromium 158 headless.

| Cenário | Evidência | Resultado |
| --- | --- | --- |
| Editor sem provedor | `ProposalProviderTest.ts`: ausência de adaptador não oferece capacidades | PASS |
| Descoberta sem inferência | Adaptador de teste lançaria erro caso fosse invocado | PASS |
| Compatibilidade | Versão futura não anuncia capacidades da v1 | PASS |
| Regressão local | `npm run unit-tests -- --config .oa07-vitest-local.mjs` | 223/223 em 42 arquivos |
| Verificação estática | `npm run lint`, `npm run spec-check`, `git diff --check` | PASS |
| Build estático existente | `npm run build` | PASS |

O download do navegador oficial via CDN retornou HTTP 403 no ambiente local.
A execução local usou um Chromium separado e uma configuração temporária,
ambos fora da entrega. Isso não substitui os quatro checks oficiais da PR.
O lint apontou oito avisos herdados e inicialmente rejeitou um cast duplo
na nova fixture; o contrato de descoberta foi corrigido para ler um número
de versão e o teste não usa mais o cast.

F07-01 a F07-04 ainda não estão aceitos integralmente: geração, revisão,
aplicação, falhas/concorrência e o ensaio autorizado com provedor real não
fazem parte de 07.01. Nenhum segredo, serviço, release ou deploy alterado.
