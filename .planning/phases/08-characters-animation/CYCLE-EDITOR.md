# 08.01b — Criar, reproduzir e salvar ciclos

Abra o editor em `?animation=demo`. Em **Arquivos → Ciclos de animação
(demo)**, crie um ciclo, escolha a direção e informe o pivô padrão em
pixels. Em telas estreitas, abra **Arquivos** primeiro.

No campo de quadros, escreva `1:100, 2:160@4:8`. Isso significa quadro 1
por 100 ms, seguido do quadro 2 por 160 ms com pivô (4, 8). Sem
`@x:y`, vale o pivô do ciclo. Os números dos quadros em tela começam em
1. Cada ciclo pode repetir ou tocar uma só vez. O preview mostra a pose
de cada passo com o pivô exibido abaixo da imagem. Ele usa uma captura
independente do editor; não muda FPS, seleção do quadro ou pixels.

**Salvar ciclo** grava a definição no documento como uma edição
desfazível. Escolha um ciclo salvo para editar ou reproduzir. Para
persistir ao fechar, salve o .piskel ou uma revisão na Biblioteca.
Backup, reabertura e histórico carregam o campo opcional `animationCycles`;
documentos antigos não têm que migrar. A versão do formato não mudou.
Sem o parâmetro de demo, o editor não exibe o painel.

## O que acontece ao editar os quadros

- Inserir, duplicar, mover ou excluir um quadro remapeia os índices
  dos **originais** sem reordenar os passos do ciclo. A cópia não entra por
  conta própria. Excluir remove o passo correspondente e só remove o
  ciclo se não sobrar pose. As mudanças entram no histórico normal.
- A inserção de quadros por importação mesclada preserva os ciclos do
  documento de destino; não agrega automaticamente os do arquivo de
  origem. Abrir/substituir com um .piskel leva os ciclos daquele arquivo.
  O comando interno de anexar quadro preserva as referências anteriores.
- O pivô acompanha escalonamento, ancoragem de redimensionamento ou
  translação do recorte, limitado às bordas do quadro quando recortado.
  Um pivô fora da imagem por recorte fica no limite mais próximo.
- Não há rig de partes, UV ou manifesto de exportação nesta entrega.
