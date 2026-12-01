# Fase 04 — verificação técnica

Implementação autorizada pelo usuário. Base `f23c1cd7`, branch
`feat/phase-04-procedural-engine`. Código verificado: `25dc0e92dd5ac1d1b9da1e77ca1a70ba2faf80d5`.
CI completa: https://github.com/maiam/orvalis-asset-studio/actions/runs/46549053739 (tentativa 1).
PR: https://github.com/maiam/orvalis-asset-studio/pull/3.
O fechamento documental passa novamente pelos quatro checks antes do merge.
Sem aprovação artística ou de release inferida.

## Critérios observáveis

Ambiente: Node 22, Chromium/Playwright 1.61.1, Ubuntu 26.04 e macos-latest.
Visual no container `mcr.microsoft.com/playwright:v1.61.1-noble`.
Cada linha refere-se ao código e à execução completa acima.

| Requisito | Cenário/comando | Resultado | Evidência | Limite |
|---|---|---|---|---|
| F04-01 | ProceduralTest.ts: 35 receitas/hash RGBA congelados nos seis materiais e cinco presets; três streams uint32 e aritmética BigInt independente; worker real com bytes iguais ao motor | PASS | Unitários Linux/macOS e fixtures/procedural-v1.json | SHA do RGBA, sem comparar bytes comprimidos; contrato de algoritmo v1 explícito |
| F04-02 | Seis materiais em todos os presets; mesma paleta confirma padrões distintos; RGBA parcial, binary/opaque, máscara de folhas em 0/1/50/75/100 e quatro geometrias | PASS | Unitários, fluxos reais por material e capturas procedurais | Cores transparentes são máscara, não preenchimento; paleta/política incompatível é recusada sem reduzir alpha |
| F04-03 | Preview/cancel/fechar preservam documento; mensagens atrasadas e mudança de documento não aplicam; nova camada/substituição delimitada, um snapshot; undo/redo com seleção; cancelar/editar durante digest antes da escrita | PASS | test-procedural.spec.ts em Linux/macOS; 14 regressões de histórico herdadas | Aplica só no frame atual e em área que cabe; limites antes da alocação; não redimensiona implicitamente |
| F04-04 | Biblioteca/reload/backup/.piskel preservam receitas; regenerar conhecido produz hash original e deixa edições intactas; versão futura mantém imagem e recusa execução | PASS | Integrações de persistência/versão futura e NativeHistory; teste real de alpha parcial salvo | Destino é histórico; nova aplicação exige escolha explícita; formatos derivados legados mantêm limitações anteriores |
| F04-05 | Projeto/perfil 16×16 → gerar → editar → validar → salvar/revisar/aprovar → PNG decodificado → backup/restaurar, com rede desligada após carga inicial | PASS | Jornada offline em ambos os sistemas | Sessão já carregada; não certifica PWA/primeira carga offline, arte, bordas contínuas ou publicação |

## Resultados completos

- Instalação limpa por lock, lint/TypeScript/padrões proibidos, 324 claims,
  audit zero, 132 derivados e build/gates: PASS; oito avisos de lint herdados.
- Linux/macOS: 184 unitários e 837 integrações por sistema, todos PASS.
  Nenhum flaky reportado na execução de verificação.
- Visual: 288 execuções (96×3), PASS; zero retries/tolerância extra.
- Proposta visual 46547573476, código 0bed0da0: 96 cenários + 288 comparações PASS.
  Revisadas 109 capturas: 92 idênticas, oito apenas no botão lateral, nove novas.
  Nenhuma referência antiga removida ou redimensionada; hashes/bboxes em evidence/.
- Clone limpo independente, código 0bed0da0, Node 22.22.2/macOS arm64: npm ci
  (163 pacotes/audit 0) e build PASS. Fonte de produto não mudou após esse commit;
  mudanças seguintes foram referências e evidência documental.
- Medição local do motor puro: Node 22.22.2, macOS arm64/Apple M2, seis materiais
  × cinco presets, uma execução de aquecimento e dez amostras. Maior amostra
  observada: 16,169 ms. Não inclui worker/UI/hash e não é SLA. Dados completos
  em evidence/benchmark-local.json, com ambiente/hashes/min/máx/média.

## Falhas, correções e revisão

Histórico local preservado em evidence/LOCAL-VERIFICATION.md. Primeira integração
teve 5/13 PASS e oito falhas: seis revelaram seleção da camada incorreta no redo
(snapshot já preservava pixels/camadas). HistoryService passou a restaurar a
seleção do snapshot e limitar o estado seguinte ao caminho de undo. Os outros
erros eram dos testes (Events não exposto no global e leitura antes da abertura
assíncrona do asset). Corrigidos e repetidos: 13/13, depois 15/15; matriz dirigida
final 30/30, incluindo todos os 16 cenários procedurais e 14 regressões de histórico.
Nove cenários visuais locais passaram, sem usá-los como referência oficial.

Worktree inicial falhou por mmap/Operation canceled no armazenamento local.
Clone remoto limpo superou a falha e confirmou instalação/build sem alterar
arquivos do usuário. Testes usam perfis/IndexedDB temporários; nenhuma biblioteca
real foi limpa. Revisão visual é técnica, sem aprovação artística presumida.

## Preservação e limites

Contrato em CONTRACT.md; guia em USAGE.md. Receita/paleta/parâmetros são
versionados e independentes de Math.random, GPU e tempo. Worker cancelável e token
de documento/projeto impedem escrita obsoleta. Proveniência opcional não altera
arquivos antigos sem receitas; versões desconhecidas ficam inertes.

PNG nativo e bytes da biblioteca mantêm RGBA exato. Exports ampliados/Pixi/ZIP/GIF
e o pipeline raster legado de .piskel não receberam garantias adicionais de
precisão. Até 128 registros, 256 camadas e orçamento de 64 milhões de amostras
camada/frame/pixel. MVP sem serviços externos; início offline/PWA, IA, voxel,
integrações externas e desktop não foram declarados como implementados.

F04-01 a F04-05 verificados tecnicamente. Fase 05 não iniciada e requer autorização.
Histórico upstream/documental, LICENSE, dependências/lockfile, visibilidade pública
e proteção de main preservados. Sem tag, pacote ou release publicado/aprovado.

## Verificação do fechamento e portabilidade visual

A execução 46551895936 no fechamento documental encontrou três falhas visuais
no mesmo cenário herdado precision--profile: 16, 14 e 6 pixels, restritos aos
cantos arredondados. Os demais 285 cenários passaram. Os PNGs decodificados
revelam diferenças de arredondamento de canais nos cantos, sem alteração de
conteúdo, dimensão, layout, fonte ou produto entre os commits. Auto-merge foi
desabilitado para diagnóstico.

Foi fixado o caminho básico de rasterização Skia apenas no projeto visual com
--disable-skia-runtime-opts, mantendo GPU desabilitada, tolerância zero e zero
retries. A [definição oficial Chromium](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/content/public/common/content_switches.cc)
explica que a opção evita otimizações de CPU detectadas em runtime para web tests.
Hipótese a verificar em novas execuções: diferenças entre instruções dos runners
causam o arredondamento divergente. Não há mascaramento ou redução da área
comparada. Novas referências só serão adotadas após revisão e repetição.

A primeira hipótese isolada não bastou: proposta 46553205471 gerou 96 referências,
mas repetição teve 285/288 PASS, com seis pixels em precision--profile e quatro
em preview--default em duas repetições. Nenhuma dessas referências foi adotada.
Foi acrescentado --deterministic-mode, [modo oficial do headless Chromium para
renderização determinística, incluindo border radius](https://github.com/GoogleChrome/chrome-launcher/blob/main/docs/chrome-flags-for-tools.md).
Nova proposta/repetição obrigatória antes de aceitar referências.

O meta-modo foi descartado: a proposta 46554228203 permaneceu sem concluir
nenhum cenário por mais de seis minutos no Linux (local macOS 1/1 PASS). Foi
cancelada para diagnóstico; nenhum resultado foi aprovado. O meta-modo também
habilita controle externo de begin-frame, incompatível com esse caminho headless.
Em seu lugar, usam-se somente estágios de composição completos antes da captura
e animação/rolagem sem threads, sem ativar controle externo de frames.

A proposta 46555317495 teve 96+288 PASS, mas a CI independente 46555324318
revelou seis pixels de canto em uma captura de precision--profile. Portanto
a configuração de composição isolada não comprovou estabilidade suficiente.
A comparação decodificada da proposta preserva 108/109 imagens; a única
alteração é frames--overflow-both, 48 pixels com delta máximo 1 no fade à direita.
A referência dessa proposta não foi adotada isoladamente como solução.

Foi simplificada a borda real do painel de precisão para cantos retos, alinhados
aos pixels. Isso altera explicitamente o produto e suas referências, preservando
conteúdo, tamanho, padding e área de captura. Não há CSS exclusivo para teste,
máscara, corte, tolerância ou retry. A proposta seguinte deve revisar todos os
quatro estados do painel e a referência de fade com rasterização fixa.

## Referências finais após correção de portabilidade

Proposta 46556438951, código fcb3fea2: 96 cenários e 288 comparações PASS,
zero retries/tolerância extra. Comparação RGBA em evidence/visual-portability.json:
105/109 imagens idênticas e dimensões preservadas. Três estados de precisão
têm os cantos retos; profile também muda a rasterização das letras após a
remoção da composição arredondada, sem deslocar conteúdo ou controles.
O quarto delta é o fade de frames: 48 pixels, máximo 1 por canal, mesma coluna.
As quatro imagens foram inspecionadas e adotadas. Nenhum teste, captura ou área
foi eliminado. A verificação independente completa no HEAD com essas referências
continua obrigatória antes do merge; a PR registra sua execução e resultado final.

## Sincronização do preview herdado

A CI 46557468809 passou 287/288 visuais e revelou uma falha independente em
preview--default: quatro pixels RGBA vermelhos esperados ainda estavam mostrando
o checker de transparência. PNGs decodificados confirmam coordenadas (95,95),
(96,95), (95,96), (96,96); não é variação de antialias. O fixture substituía o
modelo e capturava antes do renderer assíncrono do preview concluir. Auto-merge
foi desarmado. O teste agora espera os pixels de todos os dez por dez elementos
da imagem visível corresponderem ao fixture usando o leitor já existente, antes
da captura. Nenhuma referência, área, tolerância ou retry foi alterado por isso.
