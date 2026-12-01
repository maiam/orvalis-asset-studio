# Como conferir texturas em blocos

Abra **Prévia voxel** no painel Arquivos. A janela não é modal: o editor 2D
continua acessível ao lado. Arraste o cubo ou use Órbita/Elevação, e ajuste Zoom.
A janela tem rolagem para os controles restantes; Escape fecha e devolve o foco.

Escolha uma fonte para cada face: Documento ativo acompanha os pixels e o frame
selecionado; Face vazia remove a textura; projeto/asset/número fixa uma revisão
salva da biblioteca. O número é exibido por conveniência, mas a ligação usa os IDs
imutáveis do asset e da revisão. Para uma edição virar textura fixa, salve uma nova
revisão na biblioteca e selecione-a explicitamente. Reabra a prévia para atualizar
o catálogo de revisões. As primeiras 256 revisões disponíveis são listadas; uma
associação já salva fora da lista continua resolvendo pelo ID.

Use seis imagens assimétricas, com marca no canto superior esquerdo, para conferir
orientação. Frente = +Z, trás = −Z, direita = +X, esquerda = −X, topo = +Y e base
= −Y. No topo, o lado superior da imagem aponta para trás; na base aponta para
frente. Documento ativo pode preencher várias faces, mas cada associação tem sua
própria textura GPU. Quando uma edição não muda a composição visível, não há novo
upload. Revisões fixas não acompanham alterações posteriores do asset.

**Salvar associação das faces** grava somente as fontes no documento, com um
passo de desfazer/refazer. Salve o .piskel ou uma revisão da biblioteca para guardar
esse estado. Câmera, luz e fundo são apenas inspeção. **Três blocos** repete o mesmo
conjunto de faces em uma composição em L. Transparência, fundo e luz podem afetar
a aparência; não mudam o RGBA original.

Para transportar revisões referenciadas, exporte o backup do projeto. Um .piskel
isolado não contém imagens de outros assets. Referências entre projetos precisam
dos outros backups também. Restaurar como cópia remapeia automaticamente os IDs
internos; fonte ausente fica vazia com aviso e mantém o ID salvo. Não substituímos
uma revisão ausente pela versão mais recente.

Sem WebGL ou após perda de contexto, continue salvando/exportando no editor 2D.
Use **Reiniciar prévia** quando o contexto puder ser restaurado, ou feche a janela.
Até 1024×1024 por textura; imagens maiores continuam utilizáveis em 2D, mas não
são enviadas ao preview. Este é um inspetor de cubos, sem física, modelagem,
pintura UV, exportação 3D ou garantia de transparência fisicamente correta.
