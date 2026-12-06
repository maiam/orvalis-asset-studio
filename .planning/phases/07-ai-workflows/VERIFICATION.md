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

## 07.02 — Prévia isolada e descartável

Base: `213079f843b549c6d0d4c847f966d018794e0ef2` (07.01 integrada).
Linux, Node 24, Chromium headless alternativo; sem tráfego ao provedor.

- 226/226 testes unitários (43 arquivos), incluindo saída determinística e
  cópia dos pixels, limites, provedor remoto recusado e resposta tardia.
- 2/2 testes locais no build estático com Playwright: modo normal sem botão;
  demo em português, validação de texto, prévia, PNG 32×32, JSON de origem,
  descarte, foco, nenhum pedido de rede e documento/histórico idênticos.
- Lint/TypeScript, 324 claims de especificação, build e diff check: PASS.
  O TypeScript inicialmente exigiu o retorno explícito de `parseReference`;
  corrigido antes da verificação final. CI obrigatória ainda fica a cargo da PR.
- A referência não é aplicada nem convertida automaticamente. F07-01 só
  comprovado no caminho de prévia e descarte; revisão com aplicação integrada
  e ensaio de provedor real continuam pendentes.
