# Gerar uma textura

1. Crie ou escolha um projeto na Biblioteca de assets. No Editor de precisão,
   defina a resolução, a paleta e a transparência; ajuste o documento se necessário.
   Sem projeto, o gerador usa as cores próprias do material e permite RGBA completo.
2. Abra **Texturas procedurais**. Escolha areia, pedra, terra, grama, madeira ou
   folhas; resolução 16/32/64/128/256 e semente inteira entre 0 e 4294967295.
3. Ajuste intensidade (contraste), granulação fina (distribuição do grão), tamanho
   dos detalhes e geometria. Folhas permitem cobertura 0–100. Um perfil opaco
   exige cobertura 100; paletas com alpha parcial exigem RGBA completo.
4. **Gerar prévia** calcula uma imagem separada. Alterar parâmetros, cancelar ou
   fechar não grava pixels nem cria histórico no desenho. A mesma receita/versão
   gera os mesmos bytes RGBA. Prévia visual pode compor alpha sobre o quadriculado;
   os bytes da geração permanecem exatos.
5. Escolha **Nova camada** ou **Substituir área da camada atual**, e a posição
   x/y do quadrado. **Aplicar textura** afeta apenas o frame selecionado. A imagem
   precisa caber no documento; não há mudança de tamanho implícita. Desfazer/refazer
   restaura pixels, camadas, receitas e seleção com um único passo.
6. Edite normalmente e use **Validar documento atual** no Editor de precisão.
   Salve uma revisão na biblioteca e, quando quiser, solicite revisão/aprove essa
   revisão salva. Uma edição nova não herda a aprovação anterior.
7. Exporte PNG em tamanho nativo para manter RGBA exato. Exporte também um backup
   do projeto para levar revisões, perfis e receitas a outro navegador.
8. Ao reabrir um asset, selecione uma receita salva e **Regenerar receita salva**.
   Isso abre a imagem original em prévia e preserva as edições atuais até aplicar.
   Uma receita de versão desconhecida mantém a imagem salva e informa por que
   não pode ser regenerada.

A versão v1 conserva a paleta ordenada e os parâmetros completos na receita.
A cobertura das folhas conta pixels visíveis, sem transformar alpha parcial em
opaco. Transparência total é máscara; cores vazias não são usadas como preenchimento.
Destinos descritos nas receitas são históricos e não acompanham renomeação ou
reordenação posterior das camadas: regenerar sempre exige nova escolha de aplicar.

O fluxo foi planejado para funcionar sem serviços externos em uma sessão já
carregada. Não é uma distribuição/PWA com primeiro carregamento offline. Cada
arquivo admite até 128 registros de geração, 256 camadas e 64 milhões de amostras
camada/frame/pixel; backup/revisões ajudam
na organização. A repetição de preview não certifica bordas contínuas nem substitui
revisão artística. Não há publicação de release, IA, voxel ou nuvem nesta fase.
