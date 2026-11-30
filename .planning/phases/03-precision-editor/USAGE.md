# Editor de precisão

1. Abra **Biblioteca de assets**, crie ou selecione um projeto e feche a biblioteca.
2. Abra **Editor de precisão** na lateral esquerda. Selecione projeto, resolução
   16/32/64/128/256 (ou dimensões livres), regra de transparência e paleta.
3. A paleta aceita cores `#RRGGBB` ou `#RRGGBBAA` separadas por vírgula/espaço.
   Vazia permite todas as cores. Salvar perfil preserva os pixels do documento.
   Selecionar outro projeto carrega suas próprias regras e sua paleta no editor.
4. **Validar documento atual** lista dimensões, alpha e cores fora da regra, com
   camada/frame (numeração a partir de 1), coordenadas (a partir de 0) e sugestão.
   O contrato estruturado usa índices base zero, severidade `error` e regra
   `dimensions`, `alpha` ou `palette`. Conta todos os problemas, mostra até 1.000.
   Alpha considera a opacidade da camada. Paleta compara pixels visíveis RGBA
   nativos por camada; pixels vazios não geram erro de cor.
5. **Redimensionar para o perfil** é uma ação explícita: usa vizinho mais próximo
   em todas as camadas/frames. Desfazer/refazer preserva RGBA e metadados.
   Nenhuma correção automática de cor ou alpha é aplicada.
6. Escolha esquerda/direita, cima/baixo ou ambos e **Usar lápis espelhado** para
   desenhar. O modo de modificadores preserva Ctrl/Command e Shift herdados.
7. Grade e repetição 3×3 são visualizações. Desenhar atualiza a repetição; o
   documento e o PNG exportado continuam com o tamanho original.
8. Exporte pela opção PNG existente em escala 1× para preservar RGBA exato no
   spritesheet ou frame selecionado. Camadas são compostas source-over com
   arredondamento final. O PNG usa blocos sem compressão e pode ser maior.
   Outros formatos e PNG ampliado conservam os caminhos anteriores do editor.
9. Exporte backup do projeto na biblioteca: o perfil segue junto das revisões.
   Projetos antigos sem perfil abrem com regras livres. Conflitos entre abas
   exigem reabrir o painel; não há sobrescrita silenciosa.

Perfil é regra de produção local, não aprovação artística ou de release.
