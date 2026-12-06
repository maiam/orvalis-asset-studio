# Verificação local — 09.01–09.02

Base: `9224ece24f3cc44d378c2879d6a318593210105d` (Fase 08 mesclada).
Ambiente: Linux, Node 24 e Chromium local; build servido em loopback.
CI do PR (Node 22 em Ubuntu/macOS e regressões visuais): pendente.

| Recorte | Evidência local |
|---|---|
| F09-01, seleção | Teste Playwright criou v1 aprovada e v2 rascunho; só v1 ofereceu a prévia de publicação. |
| F09-01, conteúdo | Quatro unitários novos conferem manifesto, hash binário, nomes inseguros, comparação e preservação de rascunho no backup. |
| F09-01, comparação | Na biblioteca real, destino vazio lista três adições, destino idêntico lista três arquivos sem alteração e destino divergente bloqueia com um conflito. |
| F09-01, backup | SHA-256 da prévia bate com o arquivo baixado pelo exportador existente; o JSON conserva ambas as revisões. |
| F09-01, isolamento | O ensaio falharia se houvesse escrita IndexedDB na Biblioteca e observou zero requisições HTTP durante as prévias. Fechar limpa a lista; a Biblioteca normal não contém a demo. |
| F09-02/03/04 | Não verificados; não há destino remoto ou execução de publicação no recorte local. |

`npm run lint` (oito avisos herdados), `npm run build`, `npm run spec-check`
(324/324), Vitest (261) e dois cenários Playwright da prévia passaram.
A primeira execução de navegador não encontrou o binário Chromium do sistema;
o teste seguinte corrigiu o acionamento do menu em viewport largo, que já
pode abrir expandido. A passagem final usa Chromium funcional e respeita
o estado inicial do menu, sem alteração do runtime para contornar o teste.

## 09.03 — simulação, interrupção e retomada

Base: PR #23 (`83bbb8f5bde5e9ace549c2ec64ef4551f675092a`).
Linux, Node 24, Chromium local. Lint/TypeScript (oito avisos herdados),
build, spec-check (324/324) e Vitest (265, incluindo quatro casos novos) passam.
Os unitários conferem retomada sem duplicação; recuperação da confirmação
perdida; reutilização de arquivos; bloqueio/vencimento do plano e cancelamento.
O fluxo Playwright usa a Biblioteca real: não há comprovante após a primeira
interrupção; a retomada gera um só comprovante de três arquivos; um destino
idêntico reaproveita os três e o divergente não oferece execução. A verificação
continua interceptando escrita na Biblioteca e observando requisições HTTP.
O recorte não valida conta, recurso remoto, persistência de tentativa ou release.

## 09.04 — permissão limitada e revogação em modo simulado

Base: PR #24 (`7d940fad0ef2479d24b14547317a847ccd7e61e7`).
Linux, Node 24, Chromium local. Lint/TypeScript (oito avisos herdados),
build, spec-check (324/324) e Vitest (268) passaram.
Três testes unitários novos cobrem consentimento explícito para alvo exato,
troca entre Drive/GitHub, invalidação de uma autorização antiga mesmo após
nova concessão e bloqueio após revogação ou troca durante operação.
No Playwright, a prévia abre sem permissão, mas não executa; revogar entre
interrupção e retomada remove a ação de retomar e mantém as revisões.
A troca de alvo exige nova autorização. O backup/exportação portáteis não
pedem acesso ao destino e o monitor de teste não observa HTTP nem escrita
na Biblioteca durante o fluxo de permissão.
Ainda não há autenticação, token ou API remota; início da fase 09.05
depende de autorização de destino de teste. Ver [ACCESS.md](ACCESS.md).
A bateria Playwright final (11/11, sem retry) rodou após concluir o build.
Uma execução intermediária em paralelo com a recompilação não montou o
canvas em um teste legado; o teste passou na execução final sem mudanças
no leitor de arquivos legados.

## 09.05a — preparação isolada do piloto Drive, sem conta real

Base: PR #25 (`dccd9ee8f991b7090c4afb2c6cf8257efeedfa75`).
Linux, Node 24, Chromium local. Lint/TypeScript (oito avisos herdados), build,
spec-check (324/324) e 273 unitários passaram. Os cinco testes novos usam
transporte injetado, sem rede de provedor, e validam:

- Preparação offline e restauração do backup sintético em IndexedDB isolado,
  preservando documento e pixels.
- Reconciliação pelo mesmo ID após resposta de criação perdida ou 409,
  sem duplicar arquivo.
- Rejeição de pasta compartilhada, pai inesperado, bytes modificados,
  entrada inválida/maior que o limite e execução concorrente.
- Revogação antes do envio impede qualquer solicitação. Após tentativa de
  escrita, revogação não é tratada como confirmação nem como reversão.

F09-03 e o fechamento de 09.05 ainda aguardam OAuth e um destino real
de teste autorizado. Nenhum arquivo foi enviado nem houve acesso à conta.
O adaptador não está ligado à interface ou à demo publicada.
