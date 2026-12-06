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
