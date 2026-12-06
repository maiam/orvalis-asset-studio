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

## 07.03 — Lista de comandos de precisão sem aplicação

Base técnica: `95515e7bda77f1c60fb4bc7a5a432efa342ed801` (conteúdo da 07.02).
- 229 testes unitários em Chromium (44 arquivos). Os novos testes verificam
  compatibilidade dos comandos em lote descartado na API v1 real, sem etapa
  de histórico; geometria, tamanho, paleta, alpha, comandos/IDs extras e
  obsolescência/cancelamento. A compatibilidade do lote é exercitada apenas
  no teste, não pelo fluxo da UI.
- Três integrações passaram no build estático no Chromium: duas da referência
  artística e uma da proposta de precisão em português, com comparação da
  arte/histórico antes e depois, rejeição de coordenadas e foco ao fechar.
  O primeiro ensaio detectou o download local do cursor após fechar a janela;
  a verificação admite apenas esse GET estático e continua recusando chamadas
  a provedores e outros pedidos durante a revisão.
- Lint/TypeScript, build, 324 claims e diff check passaram. A CI de Linux/macOS
  continua obrigatória na PR. Sem rede de IA, execução automática ou deploy
  manual; aceitação e comparação do efeito ficam para 07.04.

## 07.04 — Prévia nativa, seleção e aplicação em lote

Base técnica: `482c9c60b709cbca1b92d24173cb07861c47d668` (conteúdo da 07.03).
- 231 testes unitários (44 arquivos), incluindo prévia por PNG do lote,
  descarte sem alterar histórico, aplicação parcial, rejeição de propostas
  não emitidas pelo fluxo, reuso bloqueado e recusa após edição externa.
- Quatro testes Playwright passaram no Chromium contra build estático.
  A jornada nova confere antes/depois sem tocar no original, invalida a
  prévia ao trocar a seleção, aplica só o retângulo e verifica desfazer e
  refazer com uma ação cada. A referência artística continua passando:
  seu teste admite apenas o cursor GET local já esperado após fechar a janela.
- Lint/TypeScript, build, 324 claims e diff check: PASS. CI oficial pendente.
- Diagnóstico é do documento proposto, não do modelo. O fluxo só é visível
  na demo opt-in e não oferece escrita em arquivo nem provedor remoto.

## 07.05 — Resiliência e proveniência local

Base: `3999183323bd4bf815c9028f6bdeb8bb5d10a3c3` (07.04 integrada).
- 236 unitários em Chromium (45 arquivos): timeout interrompe a espera mesmo
  se o adaptador não cooperar, rejeição tardia é observada sem efeito e falhas
  não vazam erros internos. Commit parcial grava apenas comandos escolhidos;
  cancelamento, edição obsoleta e no-op não gravam histórico. O registro
  sobrevive ao ciclo de serialização e reabertura da Biblioteca.
- Quatro integrações em Chromium no build estático: prévias, descarte, aplicar
  parte da seleção com registro, desfazer/refazer também o registro, e
  ausência de chamadas de serviço. Lint/TypeScript, build e spec-check (324
  claims) passaram. CI oficial segue necessária no PR.
- O primeiro ensaio tratou instrução fora da gramática local como falha do
  adaptador; o parser passou a devolver uma proposta inválida para o
  validador, e os testes passaram depois. Nada enviado a um provedor real.

## 07.06 — Adaptadores locais; provedor real pendente

Base técnica `565c77fa7f532e663032fce61f5e21834484ca64` (conteúdo da 07.05).
- 238/238 unitários (46 arquivos) em Chromium: atribuição das duas origens,
  imagem sem redimensionamento, rejeição de chunks truncados, dimensão
  excessiva, animação e arquivo que apenas declara MIME de PNG.
- 5/5 integrações no build estático: as quatro jornadas anteriores e a de
  escolher PNG local, revisar a resolução, rebaixar bytes idênticos,
  rejeitar PNG inválido, nenhum upload, manter foco e não alterar
  desenho/histórico. Lint/TypeScript, build, diff check e 324 claims PASS.
- O handoff é manual e foi verificado com arquivo sintético, não com
  conta ou serviço de IA. F07-04 ainda **não** está integralmente aceito.
  Ver [EXTERNAL-HANDOFF.md](EXTERNAL-HANDOFF.md) para o ensaio real pendente.
- A checagem estática final encontrou um spread opcional na fixture. O teste
  foi corrigido, formatado e a suíte de 238 unitários foi executada novamente
  com lint e TypeScript aprovados.
