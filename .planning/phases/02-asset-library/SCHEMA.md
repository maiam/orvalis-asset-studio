# Contrato da biblioteca local v1

Banco próprio `orvalis.asset-library`, versão IndexedDB 1, sem tocar PiskelDatabase.
Stores projects/assets/revisions por UUID. Asset contém projectId, nome/categoria,
headRevisionId, approvedRevisionId e version (controle otimista de concorrência).
Revisão contém documento .piskel intacto, bytes RGBA exatos por camada/quadro em base64, PNG do primeiro quadro, thumbnail,
dimensões/frames/camadas, paleta, estado draft/review/approved e parentId.
Documentos de revisão não são sobrescritos; restaurar cria nova revisão draft.
Aprovação altera somente o estado daquela revisão e ponteiro de aprovação.
Duplicar cria UUIDs próprios e primeiro snapshot draft, sem aprovação herdada.

Toda mutação compara version e atualiza asset + revisão em uma transação. Resolve
somente em oncomplete; abort/quota preservam o último snapshot. Preparação de PNG,
serialização e digest ocorre antes da transação, sem awaits que a encerrem cedo.
Duas abas leem versões; a segunda gravação obsoleta recebe conflito explícito.
Conexões fecham em versionchange; falha/upgrade bloqueado tem mensagem recuperável.

Backup JSON `format: orvalis-project`, schemaVersion 1, projeto e todos os assets/
revisões autocontidos. Hash SHA-256 cobre documento, PNG e bytes RGBA. O canvas do navegador arredonda
cores de alpha baixo; os bytes próprios da revisão são a fonte exata ao reabrir,
sem modificar o modelo nem substituir o .piskel. Validação completa e
migração por cópia precedem qualquer escrita. Versão 0 de fixture usa o mesmo
contrato sem thumbnail e bytes RGBA; migração adiciona thumbnail por cópia do PNG
e RGBA a partir dos PNGs antigos, após verificar o hash original; nenhuma fixture v0 foi
publicada como produto. Schema futuro recusado. Colisões recusadas por padrão;
importação como cópia remapeia todos os IDs e parentes. Restauração nunca faz merge
silencioso ou altera projeto existente. Schema IndexedDB futuro não é rebaixado.

Limites do primeiro contrato: nomes/categorias até 120 caracteres, 1000 assets,
10000 revisões por backup; dimensões até 4096, máximo 64 milhões de pixels somados
por documento. PNGs são data URLs locais, nunca URLs remotas. Biblioteca é local à
origem do navegador; backup portátil é necessário para mover ou recuperar projetos.

Novos objetos usam UUID; IDs de backups antigos são tokens alfanuméricos/hífen
com até 80 caracteres, preservados na restauração. Arquivos .piskel v0/v1/v2 são
lidos pelos decodificadores existentes e salvos no formato atual, sem modificar
o arquivo de entrada. O vínculo do asset pertence à sessão da aba: undo/redo e
resize não o removem. Salvar revisão exige selecionar o projeto ao qual pertence.
Entrada de .piskel/PNG tem limite de 100 MB; backup JSON, 150 MB. Esses limites
são do restaurador atual, não promessa de capacidade ilimitada de armazenamento.
