# 09.01–09.02 — contrato e prévia de armazenamento local

## Contrato proposto para os destinos

- **Backup**: cópia recuperável de um projeto escolhido. Usa o formato portátil
  da Biblioteca (`exportProject`), com projetos, assets, revisões e rascunhos.
  Restaurar é ação separada; preferir uma cópia sem substituir o projeto aberto.
- **Publicação**: envio em um só sentido de uma revisão salva e aprovada,
  explicitamente escolhida. Não segue a cabeça atual nem o canvas aberto.
  A aprovação da revisão não substitui a confirmação do envio.
- **Sincronização**: reconciliar versões exige decisão explícita em caso de
  conflito. Espelhamento bidirecional e agendamentos não fazem parte da entrega.
- Alvos futuros: Drive com pasta identificada e conexão selecionada; GitHub com
  repositório, branch, caminho e visibilidade explícitos, sem destino padrão.
  Não usar a conta ou o repositório de desenvolvimento como destino presumido.
- O adaptador inspeciona primeiro sem escrita. O plano vincula seleção, caminho,
  bytes, hashes e versão observada do alvo. Alterações exigem nova prévia.
  A execução futura deve revalidar a versão/escopo no momento da escrita;
  concorrência ou resultado remoto desconhecido exigem reconciliação. Nenhum
  arquivo não listado pode ser removido ou sobrescrito.
- Drive: considerar [drive.file/Picker](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
  e [envio retomável](https://developers.google.com/workspace/drive/api/guides/manage-uploads).
  GitHub: instalação limitada ao repositório escolhido e
  [avanço sem force](https://docs.github.com/en/rest/git/refs?apiVersion=2022-11-28).
  Credenciais não entram no bundle, histórico, backup ou logs. Revogar o
  acesso não muda a Biblioteca. Testes em alvos reais exigem autorização própria.

## O que esta entrega faz

Abra `/?storage=demo` e entre em **Arquivos → Biblioteca de assets**.
Crie ou selecione um projeto local. Em **Backup portátil do projeto**, a
**Prévia do backup do projeto** lista o arquivo portátil, incluindo rascunhos.
Para a outra opção, abra a lista de revisões de um asset e clique em
**Prévia da publicação desta revisão** em uma revisão aprovada. A lista de
arquivos inclui o editável `.piskel`, o PNG salvo e `manifest.json`. O
manifesto vincula o projeto, asset e revisão aos SHA-256 dos dois arquivos.
A prévia exibe caminho, tipo, tamanho exato em bytes e hash da saída.

Escolha **Destino vazio**, **Arquivos idênticos** ou **Um arquivo diferente**
e gere outra prévia. Alterar o cenário ou fechar a Biblioteca limpa o resultado.
O destino é um mapa de hashes simulado, somente em memória. Nenhum envio,
conexão de conta, escrita na Biblioteca ou execução de publicação é exposto.
O botão de exportação portátil preexistente continua funcionando.

## Limites e próximo incremento

Não há leitura de versão remota, confirmação real de escrita, credencial,
retomada de upload ou mudança de schema. F09-01 tem evidência parcial
local; F09-02 a F09-04 não estão fechados. O incremento 09.03 descrito abaixo acrescenta execução, comprovante e falha
retomável em memória. As fases 09.04 e 09.05 cobrem autenticação e testes reais.

## 09.03 — executar e retomar uma publicação simulada

Na prévia de uma revisão aprovada, escolha **Destino vazio** e clique em
**Simular publicação**. O simulador prepara o primeiro arquivo e para antes de
emitir comprovante. Clique em **Retomar simulação** para preparar os dois
restantes e ver o comprovante com os caminhos e SHA-256. **Arquivos idênticos**
gera um comprovante reaproveitando tudo; um destino divergente não oferece
execução. Abrir outra prévia, mudar o cenário, fechar a Biblioteca ou recarregar
descarta esta sessão. A retomada não é persistida.

O simulado revalida a revisão aprovada, os hashes e o estado observado do
destino antes de continuar. O progresso interno guarda caminhos e hashes,
não cópias dos arquivos. O comprovante final vincula origem, destino
simulado, arquivos preparados ou reaproveitados e seus hashes. O núcleo
testa também perda do comprovante após a conclusão: uma nova tentativa
devolve o mesmo comprovante sem duplicar arquivos. Esta falha adicional não
é um botão da demo. Não há upload real, autenticação, gravação na Biblioteca,
mudança de schema ou configuração de release.

A partir de 09.04, escolha um dos alvos fictícios e use **Permitir acesso
simulado** antes de gerar a prévia que deseja executar. A permissão é
revogável e não afeta backup, exportação ou edição locais. Ver [ACCESS.md](ACCESS.md).
