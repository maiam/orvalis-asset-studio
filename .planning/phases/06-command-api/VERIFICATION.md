# Fase 06 — verificação parcial do incremento 06.02

Base: contrato `df6d998da2c9c7a93c0b09511c3ca61ca1ee9cde`. Esta evidência
valida uma fatia, não conclui a fase. O commit que contém este registro inclui
somente os comandos iniciais, testes e atualização do plano.

| Cenário | Resultado local |
|---|---|
| Envelope v1, negociação de versão, descoberta e comando não implementado | PASS: capacidades anunciam só o que é executável; versão maior e comando indisponível retornam erros estruturados. |
| Rascunho 16×16 e pintura RGBA | PASS: controlador real recebe a nova arte/edição; alpha e bytes RGBA exatos, vizinho intacto; no-op não gera evento de histórico. |
| Camadas e quadros | PASS: IDs preservados ao anexar, quadro sincronizado em todas as camadas. |
| Operações em região | PASS: preenchimento, troca de cor exata e alteração de alpha, inclusive RGB preservado sob alpha zero. |
| Erros e concorrência da sessão | PASS: coordenada/área fora da tela, argumentos inválidos, ID inexistente e revisão obsoleta; bytes e histórico não mudam após rejeição. Concorrência serializada. |
| Limite e substituição de documento | PASS: sem substituição implícita nem sem a política explícita do host; dimensões acima do limite recusadas. |

Linux, Node 24.22.3. Instalação pelo lockfile, lint/TypeScript (oito avisos
herdados), spec-check (324 de 324) e build PASS. Chromium oficial esperado pelo
Playwright não baixou (HTTP 403). A suíte Vitest foi executada localmente com
Chromium headless 158.0.8127.0 e configuração temporária fora do commit:
39 arquivos, 208 testes PASS, dos quais cinco novos em
`tests/unit-tests/studio/CommandApiTest.ts`. Não houve mudança de dependências
do projeto. CI multiplataforma, suíte de integração e comparação visual não
foram executadas nesta entrega local.

A fachada é importável, sem registro global e sem ativação na interface.
Para uso futuro com o editor compartilhado, o adaptador deve proteger alterações
não salvas e desvincular o documento novo da revisão aberta da biblioteca.
Faltam os comandos restantes do 06.02 e a jornada integral F06-01–04. A API
não expõe undo, redo, lotes, geração, exportação nem armazenamento nesta fatia.

## Continuação do 06.02: conjunto de comandos implementado

Base: `f30a8a001717a8194aaf7eab98cc0b2313a86f97`. A primeira execução do
salvamento pelo consumidor isolado falhou porque o serializador lia FPS do
controlador global. Foi corrigido para ler o FPS do documento recebido, sem
alterar o formato salvo. A biblioteca não precisa trocar o editor ativo para
capturar um rascunho.

| Cenário | Resultado |
|---|---|
| Paleta e perfil | PASS: normalização, ordem, duplicatas, no-op, cor fora da política e validação sem mutação. |
| Geração, exportação e armazenamento | PASS: worker real, receita determinística, digest da proveniência, PNG 16×16 decodificado e bytes iguais aos reabertos da biblioteca isolada. |
| Geração obsoleta | PASS: edição externa durante a espera do worker bloqueia aplicação e preserva a edição nova. |
| Revisões e projeto | PASS: volta de RGBA com alpha parcial, draft sem aprovação, versão esperada, destino em outro projeto recusado e conflito sem revisão extra. |
| Regressão pela interface | PASS: 24 integrações de biblioteca/geração no navegador, sem retry. |

Linux, Node 24.22.3 e Chromium headless 158.0.8127.0 (ajuste de runner local,
não versionado). Lint/TypeScript, spec-check 324/324, build e 211 testes em
39 arquivos PASS (8 da fachada). O Chromium padrão da CI e a comparação
visual não foram usados neste ambiente. Nenhum asset real foi acessado.
F06-01 a F06-04 ainda não são declarados concluídos: faltam lote e undo/redo da
fachada, fixture integral e ciclo de verificação da fase na CI exigida.

## Incremento 06.03: lote e histórico nativo

Base: `b41c40a1ec2c156a19e98623efb4f7f6d9c61bea`. O histórico do editor
continua sendo a única pilha de Desfazer/Refazer. A cópia do lote fica fora
do controlador até a confirmação; armazenamento local fica fora do lote.

| Cenário | Resultado local |
|---|---|
| Lote de camada, pixel RGBA e paleta | PASS: nenhuma alteração visível antes do commit; novo ID só fica público após commit; um passo no histórico. |
| Desfazer/Refazer pela fachada | PASS: restauração exata dos snapshots nativos, incluindo paleta e posição do cursor. |
| Cancelamento, falha intermediária e no-op líquido | PASS: pixels, ponteiro e ID de estado preservados. Lote alheio e escritas sem o ID ativo não são aceitos. |
| Edição externa ou worker tardio | PASS: lote obsoleto é descartado; a edição mais recente e seu histórico permanecem. |
| Falha simulada ao reproduzir histórico | PASS: documento ativo e posição do cursor preservados; sem limpar a pilha. |
| Fronteira da biblioteca | PASS: leitura sem ID vê só o estado confirmado e salvar em lote é recusado. |

Linux, Node 24.22.3 e Chromium headless 158.0.8127.0 (runner local fora do
commit). Lint/TypeScript, spec-check 324/324, 218 testes em 39 arquivos e
38 integrações no navegador PASS, sem retry. As integrações cobrem atalhos
de Desfazer/Refazer, biblioteca e gerador. Uma compilação concorrente com o
servidor de teste esbarrou na mesma pasta de saída; o build isolado foi
repetido. Sem execução da matriz oficial de CI, verificação visual ou
alterações em dados reais.

F06-01 a F06-04 ainda não recebem aceite final: faltam a fixture integral
do 06.04, os exemplos do 06.05 e a verificação da fase na CI da PR.

## Incremento 06.04: verificação integral do consumidor da API

Base técnica: `24afc7fdb81b14ae3d792ee6ebec30f75a1c0c51`.
`tests/unit-tests/studio/CommandJourneyTest.ts` instancia controlador, histórico e
IndexedDB reais de teste. A sequência autônoma `fixtures/commandJourney.ts`
conhece apenas a fachada interna. A fixture `command-tile-v1.json` usa hashes
de bytes RGBA calculados a partir de cores e coordenadas fixas, independentes
da implementação do gerador e do exportador.

- F06-01: cria rascunho de 16×16, duas camadas e dois quadros, gera com worker,
  pinta, valida, decodifica o PNG e reabre rascunho salvo com ambos os hashes exatos.
- F06-02: ID inexistente aborta o lote; cancelamento explícito também descarta
  edições; tentativa de confirmar um lote descartado retorna erro. Coordenadas
  fora dos limites e argumentos inválidos também são cobertos por CommandApiTest.
- F06-03: não há snapshot de lote parcial; um commit, um passo de histórico;
  undo/redo reproduzem o PNG exato. Os controles normais de camada e quadro
  continuam modificando o editor, sem alterar a revisão já salva.
- F06-04 parcial: capacidades e incompatibilidade de versão exercitadas;
  exemplos de uso documentados serão entregues no incremento 06.05.

Sem endpoint, dependência, alteração de runtime ou acesso a dados reais nesta
entrega de verificação.

Linux, Node 24.22.3 e Chromium headless 158.0.8127.0 local. Lint/TypeScript,
spec-check 324/324 e 219 testes em 40 arquivos PASS, incluindo a nova jornada.
A CI oficial de cada entrega permanece obrigatória antes da mesclagem.

## Incremento 06.05: exemplos executáveis e fechamento

[USAGE.md](USAGE.md) documenta a negociação de versão, comandos disponíveis,
exemplo inicial, fluxo de lote, limites e fronteira para um futuro adaptador.
`CommandQuickStartTest.ts` executa literalmente o consumidor vinculado no guia;
confirma a negociação, a rejeição estruturada de versão incompatível,
a ausência de comandos não habilitados e a cor RGBA esperada. A jornada
integral vinculada no mesmo guia verifica F06-01 a F06-03. F06-04 tem evidência
executável dos exemplos e das capacidades.

Verificação local: lint/TypeScript e 220 testes em 41 arquivos passaram.
O resultado dos quatro checks da PR de fechamento é o registro de aceite
em main; nenhuma aprovação artística, hospedagem ou release é presumida.
