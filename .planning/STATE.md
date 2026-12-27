# GSD — Estado

Fase 00: remediação técnica e substituição autorizada dos ícones herdados por
geometria original v01 verificadas. CI final concluída com sucesso. Fechamento técnico em
phases/00-foundation/CLOSURE.md.
Plano completo das fases 01–11 detalhado a pedido do usuário.
Fases 01–05 verificadas tecnicamente: interface, biblioteca, precisão, procedural/MVP e preview voxel.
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

A Fase 02 foi autorizada e implementada posteriormente; fechamento abaixo. Não há arte,
tag, pacote ou release aprovado/publicado. O fechamento técnico não presume
aprovação artística do usuário.

## Fechamento da Fase 02

- Código verificado: 2b2689a8810746c4930b6f2920906cd4b4b124d9.
- CI final: https://github.com/maiam/orvalis-asset-studio/actions/runs/46484869154
- Linux/macOS: 144 unitários e 808 integrações por sistema, todos PASS.
- Visual: 252 execuções (84 × 3), todas PASS; zero retries e tolerância extra.
- Nenhum flaky reportado. Instalação, lint (8 avisos herdados), TypeScript,
  spec-check (324 claims), audit (0), 132 derivados e build/gates: PASS.
- Biblioteca com projetos, importação PNG/.piskel v0/v1/v2, busca, filtro,
  edição/rename/clone, revisões, aprovação por revisão e backup portátil.
- IndexedDB próprio; transações, conflitos em duas abas e fechamento durante
  gravação testados. RGBA exato preservado por complemento versionado do documento.
- 96 capturas revistas: 83 idênticas, 9 alteradas apenas no botão e 4 novas.
- Falhas intermediárias e correções registradas na verificação da fase.
- Banco legado preservado; histórico, licença, dependências e visibilidade pública
  mantidos; publicação automática continua desativada.

Ver phases/02-asset-library/VERIFICATION.md, SCHEMA.md e evidence/.
Próxima ação do roteiro: incremento 03.01 de phases/03-precision-editor/PLAN.md.
Fases 03–11 continuam planejadas, sem implementação. Não há arte, tag, pacote ou
release aprovado/publicado. Aprovação local de asset é estado da revisão, não
aprovação de lançamento do produto.

## Fluxo de entrega atualizado

Usuário autorizou branch → PR para main → mesclagem após CI. Ver DELIVERY.md e
AGENTS.md. As fases 00–02 mantêm sua integração histórica; a alteração de fluxo é
uma nova entrega por PR. Fase 03 continua não iniciada. Não há release publicado.

## Fase 03 em implementação

Usuário autorizou a Fase 03 em 2026-11-30. Branch `feat/phase-03-precision-editor`.
03.01 inventariado em phases/03-precision-editor/INVENTORY.md. Implementados
presets/perfis por projeto, diagnóstico somente leitura, seleção de eixos, grade
/repetição e caminhos RGBA exatos de resize, PNG nativo e histórico em memória.
Verificação ainda em andamento; resultados e falhas reais em VERIFICATION.md.
Próxima ação: concluir integrações de precisão, revisar referências no container
fixado e entregar via PR com os quatro checks obrigatórios. Fase 04 não iniciada.

## Fechamento da Fase 03

- Código verificado: be98f88e422be68ba386ccf74a832667d60552ab.
- CI completa: https://github.com/maiam/orvalis-asset-studio/actions/runs/46497605766
- Linux/macOS: 157 unitários e 821 integrações por sistema, todos PASS.
- Visual: 261 execuções (87 × 3), PASS; zero retries/tolerância extra e nenhum flaky.
- Presets, perfil/paleta por projeto, validador sem mutação, mirror x/y/ambos,
  grade/zoom/repetição, RGBA de resize/histórico/PNG nativo e undo/redo verificados.
- Instalação limpa, lint (8 avisos herdados), TypeScript, audit (0), 324 claims,
  132 derivados e build/gates PASS. 100 capturas revisadas e falhas registradas.
- Ver phases/03-precision-editor/VERIFICATION.md, USAGE.md e evidence/.
- Fechamento documental deve passar pelos quatro checks atuais da PR #2 antes
  da mesclagem. Próxima fase planejada: 04, ainda não iniciada nem autorizada.
- Histórico, licença, lockfile, banco legado e visibilidade pública preservados.
  Nenhum pacote, tag ou release aprovado/publicado.

## Fase 04 em implementação

Usuário autorizou iniciar a Fase 04. Branch `feat/phase-04-procedural-engine`,
base f23c1cd7 (PR #2 integrada). Contrato em phases/04-procedural-engine/CONTRACT.md.
04.01–04.05 implementados inicialmente: receita estrita/versionada, seis campos
inteiros determinísticos, worker cancelável, preview separado, aplicação em um
snapshot e proveniência preservada no documento/biblioteca. Ainda não verificados.
Próxima ação: vetores/hashes e testes de cancelamento/aplicação/persistência;
executar jornada offline do MVP e revisão visual/CI por PR. Fase 05 não iniciada.

## Fechamento da Fase 04

- Código verificado: 25dc0e92dd5ac1d1b9da1e77ca1a70ba2faf80d5.
- CI completa: https://github.com/maiam/orvalis-asset-studio/actions/runs/46549053739
- Linux/macOS: 184 unitários e 837 integrações por sistema, todos PASS.
- Visual: 288 execuções (96×3), PASS, zero retries/tolerância extra; nenhum flaky.
- Seis materiais/35 vetores RGBA, PRNG uint32, paletas/alpha/máscara, worker real,
  cancelamento/obsolescência, um undo, receitas/versões futuras e MVP offline verificados.
- Instalação limpa, lint (8 avisos herdados), TypeScript, audit (0), 324 claims,
  132 derivados e build/gates PASS. 109 capturas revisadas; medições/falhas preservadas.
- Ver phases/04-procedural-engine/VERIFICATION.md, CONTRACT.md, USAGE.md e evidence/.
- Fechamento documental aguarda os quatro checks atuais da PR #3 antes de mesclar.
  Próxima fase planejada: 05, ainda não iniciada nem autorizada.
- Sem nova dependência, force push, alteração da visibilidade pública ou release.
  Aprovação técnica do MVP não presume aprovação artística ou de publicação.

## Fase 05 autorizada e em implementação

Usuário autorizou em 2026-12-01. Base main 1482add4, Fase 04 integrada pela PR #3;
CI final 46558759166 com quatro checks SUCCESS. Ressalva posterior: um teste
herdado de dithering foi flaky no Linux (passou no retry), com 10/10 repetições
locais sem retry; não se declara estabilidade absoluta. Nenhum release aprovado.

Branch feat/phase-05-voxel-preview. Contrato/ADRs em phases/05-voxel-preview/CONTRACT.md.
Renderizador WebGL nativo com seis fontes, revisão fixa ou documento ativo,
nearest, câmera orbital, composição de três blocos e recursos descartáveis.
Prova local inicial: 15 testes unitários novos PASS, incluindo leitura real das
quatro amostras assimétricas nas seis faces. Próxima ação: integrações reais de
persistência/undo/backup, atualização seletiva e perda/ausência de WebGL;
revisão visual e CI completa. Fase ainda não verificada. Fase 06 não iniciada.

## Fechamento da Fase 05

- Código verificado: 8c1b84376d5e176c48d540904b6b7dde79f71cb4.
- CI completa: https://github.com/maiam/orvalis-asset-studio/actions/runs/46643669852
- linux: 203 unitários; 843 integrações PASS e 0 flaky.
- mac: 203 unitários; 843 integrações PASS e 0 flaky.
- Visual: 297 comparações PASS, zero retries/tolerância extra.
- Seis fontes/UVs, revisão fixa, persistência/IDs remapeados, atualização seletiva,
  NEAREST/alpha, composição real, descarte e fallback/contexto restaurado verificados.
- Ver phases/05-voxel-preview/VERIFICATION.md, CONTRACT.md, USAGE.md e evidence/.
- Fechamento documental deve passar pelos quatro checks atuais da PR #4 antes
  do merge. Fase 06 não iniciada; requer autorização própria.
- Sem nova dependência, alteração de workflow/licença/visibilidade ou release.
  Backend software testado; hardware GPU e aprovação artística não presumidos.

## Endereço de hospedagem registrado

Em 2026-12-01, o usuário definiu o domínio previsto do site:
https://orvalis-asset-studio.pensamentos.online. Ver PROJECT.md e ADR-041.
Este registro é documental; DNS, TLS, provedor e deploy não foram configurados
ou verificados nesta entrega. Fase 06 não iniciada; publicação não autorizada.

## Fase 06 iniciada: contrato da API interna

O usuário autorizou começar pelo incremento 06.01. Contrato v1 definido em
[CONTRACT.md](phases/06-command-api/CONTRACT.md): envelope e erros, capacidades,
IDs e RGBA, edição em lote, histórico e fronteira da biblioteca local.
A fachada e os comandos ainda não foram implementados. F06-01 a F06-04 aguardam
verificação executável. Sem mudança de runtime, endpoint, dependência ou release.
Próxima ação: 06.02, implementar a fachada e os primeiros comandos usando o
controlador, o histórico e os serviços reais do Studio.

## Fase 06.02 em andamento: primeira fatia da API interna

A fachada v1 foi iniciada no módulo `src/js/studio/commands/CommandApi.ts`.
Descoberta, rascunho 16×16, operações RGBA, camada e quadro funcionam via
controlador real, sem cliques. Um comando inválido ou obsoleto não altera o
desenho. Validação local em [VERIFICATION.md](phases/06-command-api/VERIFICATION.md).
Não há endpoint, botão novo, publicação ou dependência adicional.
Próximo passo ainda no 06.02: perfil/paleta, validação, geração, exportação PNG e
persistência no repositório existente; lotes e undo/redo da API ficam no 06.03.

## Fase 06.02: comandos previstos implementados na branch

A fachada interna já integra paleta de trabalho, perfil/validação, worker
procedural, PNG nativo e revisão da biblioteca local. A biblioteca só é
habilitada por injeção do repositório pelo host. Testes com IndexedDB isolado
verificam persistência e conflito de revisão; não há ativação na UI nem
endpoint remoto. A confirmação de entrega segue o fluxo de PR/CI do projeto.
Próximo incremento: 06.03, lote transacional e undo/redo usando o histórico
existente, sem incluir a gravação da biblioteca no lote.

## Fase 06.03: lotes e histórico implementados na branch

A fachada agrupa edições num rascunho isolado, publica no controlador uma vez
e reaproveita o histórico nativo. Cancelamento, erro intermediário e mudança
externa descartam a cópia sem reverter outra edição. A versão confirmada e o
IndexedDB não participam do rascunho. Paleta de trabalho preservada somente no
histórico em memória. Próximo: 06.04, fixture consumidora integral e comparação
com o editor; 06.05, exemplos executáveis e limites. CI obrigatória via PR
continua pendente e não houve publicação.

## Fase 06.04: jornada consumidora com fixture fixa

O teste usa apenas a fachada v1 para criar o asset, rejeitar e cancelar lotes,
gerar a textura, compor duas camadas e dois quadros, desfazer/refazer, validar,
exportar PNG e salvar em IndexedDB isolado. Hashes RGBA independentes
fixam a saída nos dois quadros. Ver [VERIFICATION.md](phases/06-command-api/VERIFICATION.md).
Próximo: 06.05, documentação com exemplos executáveis e fronteira de transporte.

## Fase 06.05: documentação executável e fechamento

Guia em [USAGE.md](phases/06-command-api/USAGE.md), com primeiro pixel e
jornada integral executados por testes. A futura fronteira MCP fica descrita,
sem expor servidor ou integrar transporte. O gate final são os quatro checks
da PR de fechamento e sua integração em main; não há etapa funcional
remanescente na Fase 06. Fase 07 não iniciada, sem release ou deploy.

## Fase 07.01: contrato inicial de propostas de IA

Base: fase 06 integrada em main pelos PRs #6–#8. A descoberta de
capacidades e o contrato de provedor são independentes do editor e de rede.
A decisão de integração está em [CONTRACT.md](phases/07-ai-workflows/CONTRACT.md).
Próximo: 07.02, fluxo de referência artística isolada com adaptador de teste,
sem aplicar ao documento ou enviar arte. O ensaio real F07-04 é pendente.

## Fase 07.02: prévia de referência artística simulada

A opção de teste `?ai-preview=demo` abre uma referência local e descartável
em 32×32, com PNG e dados de origem. Não altera a arte nem o histórico.
Ver [REFERENCE-DEMO.md](phases/07-ai-workflows/REFERENCE-DEMO.md).
Próximo: 07.03, preparar propostas de precisão validadas pela API da Fase 06;
não ativar provedor real nem aplicar comandos de forma automática.

## Fase 07.03: sugestões de precisão sem aplicação

A demo local converte instruções limitadas em propostas de pixel ou retângulo,
valida o alvo e o perfil e apresenta uma lista sem executar comandos. Ver
[PRECISION-DEMO.md](phases/07-ai-workflows/PRECISION-DEMO.md).
Próximo: 07.04, revisão visual antes/depois e aceitação explícita em lote.

## Fase 07.04: comparação e aplicação parcial

O modo demo monta antes/depois em lote temporário e só publica a seleção
quando a pessoa confirma. Ver [PRECISION-REVIEW.md](phases/07-ai-workflows/PRECISION-REVIEW.md).
Próximo: 07.05, limites, timeouts e proveniência da aplicação.

## Fase 07.05: resiliência e registro local

Propostas são limitadas no tempo e não retomam após cancelamento. Lotes de
precisão confirmados registram somente parâmetros estruturados no documento.
Ver [RESILIENCE.md](phases/07-ai-workflows/RESILIENCE.md). Próximo: 07.06,
adaptadores opcionais e ensaio real mediante autorização de uso.

## Fase 07.06: preparação dos adaptadores

A demo revisa PNG estático exportado de Ilustrador ou Ateliê sem upload,
aplicação ou conta remota. Ver [EXTERNAL-HANDOFF.md](phases/07-ai-workflows/EXTERNAL-HANDOFF.md).
F07-04 e o fechamento da fase 07 seguem abertos: falta ensaio com provedor
real autorizado e evidência da integração. Fase 08 não iniciada.

## Fase 08.01a: base dos ciclos de animação

A fase 07 local está integrada (PRs #9–#14) e verificada com cinco cenários
no site publicado. O ensaio externo F07-04 segue adiado; não é requisito
de execução do núcleo local de animação.
Contrato, temporização, amostragem de quadro composto e remapeamento
explícito em [CYCLE-CONTRACT.md](phases/08-characters-animation/CYCLE-CONTRACT.md).
Próxima entrega: associar ciclos à timeline, ao histórico e à persistência
com UI e verificação de ida/volta. Rig e UV ainda não implementados.

## Fase 08.01b: ciclos na timeline e no documento

A opção `?animation=demo` edita e reproduz ciclos e salva seus dados no
.piskel e na Biblioteca. Mudanças estruturais preservam as poses originais
pelo remapeamento e o histórico permite desfazer. Ver
[CYCLE-EDITOR.md](phases/08-characters-animation/CYCLE-EDITOR.md).
Próximo: 08.02, montagem de partes 2D e hierarquia. UV e manifesto pendentes.

## Fase 08.02: primeiro recorte de articulação 2D

O modo `?rig=demo` monta até oito partes, com pivôs inteiros, giro em
passos de 90°, hierarquia acíclica e duas poses rasterizáveis na timeline.
Preservam-se o desenho original, a pose no documento e o histórico.
Ver [RIG-POSES.md](phases/08-characters-animation/RIG-POSES.md).
Próximo: verificar CI e publicação deste recorte. UV e manifesto não iniciados.

## Fase 08.02: exemplo visual para experimentar a articulação

Boneco original com ombro marcado, braço e luva distintos, comparação lado a
lado e atalho para testar a herança da pose sem montar camadas. Ver
[RIG-POSES.md](phases/08-characters-animation/RIG-POSES.md).
UV e manifesto não iniciados.

## Fase 08.03: demonstração de pintura UV do cubo

Seis faces em uma planificação 2D, com pintura por pixel e prévia ao vivo
no renderizador voxel existente. O exemplo usa um bloco de grama original
e isolado do documento; cada face pode ser baixada como PNG nativo.
Ver [UV-PAINT.md](phases/08-characters-animation/UV-PAINT.md).
Próximo no roteiro: 08.04, spritesheet e manifesto (não iniciados).

## Fase 08.04: ZIP de animações

A pintura UV foi verificada em produção após a PR #20. Os ciclos salvos
agora podem ser exportados juntos como spritesheet PNG e manifesto JSON v1.
Ver [ANIMATION-EXPORT.md](phases/08-characters-animation/ANIMATION-EXPORT.md).
Ainda não há integração com um motor específico. 08.05 fica para validação
integrada de compatibilidade e edição após rasterização.

## Fase 08.05: validação integrada

[VERIFICATION.md](phases/08-characters-animation/VERIFICATION.md) registra
a compatibilidade de arquivos legados, a edição pós-rasterização, o
histórico e a ida/volta pela Biblioteca e exportação. A PR de fechamento
contém evidência e testes; não altera o editor entregue pelas PRs anteriores.
A Fase 09 (armazenamento e integrações) não foi iniciada nem autorizada.

## Fase 09.01–09.02: contrato e prévia em modo local

Após a integração da PR #22, o usuário autorizou começar pelo fluxo local.
A opção `?storage=demo` mostra os arquivos e hashes de backup ou publicação
de uma revisão aprovada e compara com três cenários simulados, sem gravação
ou envio. Ver [LOCAL-PREVIEW.md](phases/09-storage-integrations/LOCAL-PREVIEW.md)
e [VERIFICATION.md](phases/09-storage-integrations/VERIFICATION.md).
Próxima ação após revisão/CI: 09.03, simular execução e retomada de falhas;
nenhuma integração real ou lançamento autorizado.

## Fase 09.03: execução simulada e retomada

Após a PR #23, o usuário autorizou testar a execução simulada sem contas
ou uploads. Na prévia de uma revisão aprovada, o Studio simula interrupção
após o primeiro arquivo, retoma sem duplicação e emite comprovante
somente quando conclui. A sessão vive apenas na Biblioteca aberta;
alterar a prévia ou fechar descarta o progresso. Ver
[LOCAL-PREVIEW.md](phases/09-storage-integrations/LOCAL-PREVIEW.md).
Próxima ação após revisão/CI: decidir escopo e modelo de autenticação
em 09.04, sem presumir autorização de conexão ou de destino real.

## Fase 09.04: isolamento de destino e revogação simulada

Com a PR #24 integrada, o usuário autorizou preparar controle de acesso
sem conectar contas. A demo vincula a permissão à pasta ou repositório,
branch e caminho selecionados; troca de destino e revogação invalidam
uma tentativa pendente sem alterar a Biblioteca. [ACCESS.md](phases/09-storage-integrations/ACCESS.md)
registra os escopos recomendados, a fronteira de credenciais e os limites
do simulado. Próximo: escolher, com autorização do usuário, um destino de
teste para 09.05; o fechamento completo depende de evidência real.

## Backlog: normal map procedural

Pedro pediu planejar normal maps junto da geração de texturas. O recorte,
critérios e dependências estão em [Normal map procedural](backlog/PROCEDURAL-NORMAL-MAPS.md).
A PR #29 entregou NM-01/NM-02 para areia e pedra; ver [Implementação dos normal maps](backlog/PROCEDURAL-NORMAL-MAPS-IMPLEMENTATION.md). NM-03 (prévia sob luz) e NM-04 (vínculo à revisão e consumo) seguem planejados. Isso não reabre o MVP nem altera o piloto do Drive.

## Fase 09.05a: adaptador isolado do piloto do Drive

Após a PR #25, o usuário autorizou preparar o piloto. O adaptador prepara e
valida o backup local, limita o alvo a uma pasta própria e não compartilhada,
simula escrita com ID reservado e restaura após conferir bytes e RGBA.
Ver [DRIVE-PILOT.md](phases/09-storage-integrations/DRIVE-PILOT.md).
O ensaio por transporte injetado não comprova OAuth ou Drive reais. Próximo:
autorizar pasta privada de teste e preparar o cliente OAuth Web do Studio
para a primeira execução com arquivo fictício. GitHub real não iniciado.

## Manutenção de segurança: ws e flatted (2026-12-27)

A pedido do Pedro, para tirar as 6 falhas altas que a Hostinger lista no site
(ws 8.23.0 e flatted 3.4.4, ambas dependências de teste via Vitest), o
lockfile passou para ws 8.23.4 e flatted 3.6.1, dentro das faixas que o
Vitest 5.1.0 já aceita. Nenhuma dependência nova nem mudança em `package.json`,
código, workflow ou publicação. Lockfile gerado com npm 11 (mantém os campos
`libc`). Local: lint PASS (8 avisos herdados) e `npm audit` 0; unitários e e2e
ficam com a CI da PR (o navegador do Playwright não está neste ambiente).
Não abre nem fecha fase do roteiro.
