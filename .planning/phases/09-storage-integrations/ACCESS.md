# 09.04 — acesso ao destino e revogação

## Entrega local

Em `?storage=demo`, a Biblioteca permite escolher uma pasta fictícia do
Drive ou repositório/branch/pasta fictícios do GitHub. **Permitir acesso
simulado** autoriza somente esse alvo, em memória; não abre login nem
permite publicar sem uma nova prévia de uma revisão aprovada. Antes de
preparar arquivos ou concluir a simulação, o executor revalida a mesma
permissão. Prévia e backup local funcionam sem permissão.

**Revogar acesso simulado** ou trocar o alvo cancela o plano e descarta
progresso e comprovante locais daquela tentativa, sem alterar projetos,
revisões ou pixels. Conceder acesso de novo, mesmo ao mesmo alvo, requer
nova prévia. Fechar a Biblioteca limpa a tentativa e recarregar a página
também descarta a autorização simulada. Não há tokens, conta, uploads,
armazenamento persistente de autorização nem dependências novas.

## Fronteira de segurança proposta para os adaptadores reais

1. **Drive — piloto de backup.** Solicitar `drive.file` em vez de acesso
   ao Drive inteiro e usar Google Picker ou pasta criada expressamente pelo
   app. Verificar no piloto se a pasta escolhida e os backups criados admitem
   as operações necessárias nesse escopo, sem elevar permissões
   silenciosamente. Além do OAuth, a política do app deve fixar a pasta por
   ID, conferir a associação dos arquivos a ela e não oferecer exclusão.
   [Escopos e Picker (Google)](https://developers.google.com/workspace/drive/api/guides/api-specific-auth).
2. **GitHub — piloto de publicação.** GitHub App com instalação no
   repositório de teste escolhido, acesso mínimo de conteúdo e token de
   instalação temporário limitado ao repositório e à operação. A política do
   servidor também fixa branch e pasta: a permissão de conteúdo do GitHub
   por si só não limita a escrita a esse caminho. Sem branch principal por
   padrão, force push ou ajuste de proteção.
   [Tokens de instalação (GitHub)](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app).
3. **Separação do site estático.** Não pôr chave privada, segredo OAuth,
   refresh token ou token do GitHub no bundle, na Biblioteca, nos logs ou no
   backup. Se o piloto usar um serviço intermediário, ele deve verificar a
   identidade do usuário, vincular sessão, provedor e alvo pelo ID no
   servidor e rejeitar referências fora desse escopo. Nenhuma sessão
   remota concede autorização para enviar por conta própria. O usuário
   ainda confirma o plano e a versão, e o servidor revalida na execução.
   Não existe esse serviço nesta entrega.
4. **Encerrar acesso e reconciliar.** Impedir operações futuras e cancelar
   filas ainda não enviadas. Invalidar a sessão local, revogar o token na
   plataforma quando aplicável e apagar segredos que o serviço guarde, com
   feedback distinto para revogação remota não confirmada. Separar revogação
   de credencial de exclusão de arquivos e do que já foi publicado. Se uma
   escrita estiver em voo, o resultado pode ser desconhecido; não declarar
   reversão nem conclusão até conciliar. Preservar a Biblioteca.
   [Revogação e credenciais temporárias (GitHub)](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/best-practices-for-creating-a-github-app).

A fase 09.05 deve testar separadamente alvos descartáveis autorizados,
conflito e preservação de versão, sem usar pastas, contas ou repositórios
reais de trabalho como padrão. Recomendação: verificar primeiro backup e
restauração no Drive com um arquivo de teste e só então pilotar a
publicação em um repositório de teste.
