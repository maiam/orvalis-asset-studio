# 07.05 — Cancelamento, limites e registro de aplicação

## Propostas

O Studio espera no máximo cinco segundos por uma resposta do adaptador
nesta demo. Encerrar, descartar ou substituir uma solicitação cancela a
espera e sinaliza aborto ao adaptador. O editor não depende de o adaptador
respeitar esse sinal; êxito ou erro tardio não reabre a proposta. Timeout e
falha genérica têm mensagens separadas. Não há retentativa silenciosa nem
detalhes internos do provedor na tela. O teste de falha usa um adaptador
simulado; não configura, usa ou cobra uma API externa.

Continuam valendo os limites de texto, dimensões e quantidade de pixels.
Antes de confirmar a edição, o fluxo revalida documento, revisão, camada,
quadro e perfil. A revisão em lote não tira o editor do ar: cancelar, falhar
ou gerar o mesmo resultado não altera documento ou histórico.

## Registro local

Ao confirmar uma edição com efeito, o lote inclui um registro local na mesma
etapa de histórico dos pixels. Ele guarda apenas versão, origem da simulação,
revisões da sessão antes/depois e operações selecionadas (índices históricos
de camada/quadro, limites do retângulo e RGBA). Não grava a instrução, o
nome do projeto, caminhos, chaves ou IDs de outro serviço. Os índices e
revisões são evidência histórica, não podem ser usados para reaplicar comandos.

- A demo mostra um resumo da última aplicação presente no documento.
- Desfazer remove o registro correspondente; refazer o restaura.
- O formato `.piskel` conhece o campo opcional e o armazenamento existente
  da biblioteca/backup o preserva quando a pessoa salva. Nenhuma gravação
  de biblioteca acontece automaticamente por este fluxo.
- Documentos antigos sem o campo continuam funcionando. O histórico
  local mantém no máximo os 32 registros mais recentes; nada é executado
  a partir de metadados importados.
- Não há servidor, upload, integração remota nem ensaio real em 07.05.

Próxima fase interna: 07.06, adaptadores opcionais e ensaio real autorizado,
separado da configuração da Hostinger.
