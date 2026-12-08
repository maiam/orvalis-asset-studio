# 09.05a — preparar o piloto de backup no Drive

## O que se pode ensaiar nesta entrega

O módulo `DrivePilot` é um adaptador sem botão nem conexão ativa. Recebe uma
pasta de teste explícita, uma função de autorização do host e um transporte
injetado; não importa a SDK do Google nem guarda tokens ou sessões. O teste
automatizado usa somente transporte simulado e uma fixture sintética do repo.
Ainda não é evidência de integração com conta real.

Fluxo: validar offline um backup portátil de até 256 KiB, confirmar que a
pasta é uma pasta própria e não compartilhada no Meu Drive, reservar um ID
de arquivo e criar um arquivo novo dentro dela. O piloto não lista o Drive,
não modifica arquivos preexistentes, não cria permissões e não apaga nada.
Uma resposta perdida é reconciliada pelo mesmo ID em memória. Antes de declarar
sucesso, conferir os metadados e pai, baixar o conteúdo, comparar SHA-256 dos
bytes e validar o projeto restaurado. A restauração em IndexedDB acontece
só no banco isolado do ensaio, controlado pelo chamador. O adaptador só
retorna o projeto validado e não escreve na biblioteca.

- [Criação com ID pré-gerado e repetição segura (Google)](https://developers.google.com/workspace/drive/api/guides/create-file)
- [Upload multipart (Google)](https://developers.google.com/workspace/drive/api/guides/manage-uploads)
- [Download com alt=media (Google)](https://developers.google.com/workspace/drive/api/guides/manage-downloads)

## Pré-requisitos da sessão real (ainda pendentes)

1. Autorizar uma pasta privada específica do **Meu Drive**. Preferir uma pasta
   vazia criada só para o ensaio. Se usar um seletor para pasta preexistente,
   validar que a seleção pela mesma aplicação concede as operações de
   leitura/criação necessárias, sem pedir acesso amplo ao Drive.
2. Configurar um cliente OAuth Web do **Studio** para teste, com Drive API
   habilitada, usuário de teste autorizado se necessário e a origem HTTPS
   explícita. Usar somente `drive.file`. O cliente do conector do chat não
   serve como prova de que o Studio autentica. Realizar o consentimento no
   Google; não coletar senha ou token no chat.
3. Conectar o transporte apenas numa sessão de teste, com autorização
   revogável, token temporário e sem persistência no navegador. A opção
   a validar para o site estático é o [modelo de token em memória do Google](https://developers.google.com/identity/oauth2/web/guides/use-token-model);
   se usar o Picker, seguir a [seleção de arquivos e escopos](https://developers.google.com/workspace/drive/api/guides/api-specific-auth).
   Não supor que já exista cliente OAuth, origem autorizada ou dados utilizáveis.
4. Confirmar a pasta e o manifesto da fixture antes de executar. Registrar
   ID do arquivo de teste, igualdade de bytes/RGBA, acesso negado ou resposta
   perdida, sem expor credenciais. Não gravar arquivos de trabalho.
   Uma autorização para o Drive não implica autorização para o GitHub.

O piloto não cobre upload retomável de arquivos grandes ou retomada após
recarregar a página. Antes de produção, decidir se e onde guardar uma intenção
de upload de maneira segura e reconciliar resultados pendentes, com autorização
de cada novo destino. A 09.05 e os requisitos remotos continuam em aberto.
