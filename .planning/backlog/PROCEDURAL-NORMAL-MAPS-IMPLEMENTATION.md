# GSD — Normal maps procedurais: NM-01 e NM-02

Primeiro recorte autorizado: gerar localmente o mapa junto da textura nos
materiais **Areia** e **Pedra**. Planejamento geral na
[PR #28](https://github.com/maiam/orvalis-asset-studio/pull/28).

## Como testar

1. Abra **Arquivos → Texturas procedurais**. Escolha Areia ou Pedra.
2. Para reproduzir o exemplo, selecione 16×16, seed 123456789 e marque
   **Gerar normal map**. Deixe **Intensidade do relevo** em 50 e clique em
   **Gerar prévia**. Em 0, o normal map fica plano.
3. Baixe os dois PNGs pelos botões da prévia. Têm a mesma resolução;
   o segundo termina em `_normal.png`. Não é preciso aplicar ao desenho.
   Se aplicar, apenas a cor entra no documento.

## Contrato da v1

- O worker preserva o RGBA original e retorna o derivado opcional separado.
  A altura usa o sinal estrutural da receita, nunca RGB; o grão adicional de
  relevo da pedra usa uma semente derivada fixa.
- Derivadas centrais periódicas nos dois eixos. Um texel sem alpha recebe
  (128,128,255); quando é vizinho, usa-se a altura do texel central.
- RGB8 sem conversão de gama ou alpha: importar como **dados lineares**.
  Espaço tangente +Y (verde positivo para cima da imagem), +X para a direita.
  A máscara permanece no albedo. Os PNGs não passam por canvas.
- O preview exibe o RGB do mapa, não a textura iluminada. Não há upload,
  alterações no Drive, persistência do derivado ou integração com o motor.

## Verificação

Os unitários fixam hashes RGB de areia e pedra, mantêm os vetores RGBA
existentes e cobrem intensidade zero, orientação, máscara e repetição 2×2.
O teste de navegador usa o worker real e baixa ambos os PNGs offline, decodifica
os pixels e verifica que mudar um parâmetro invalida as exportações antigas.
A CI da PR é a verificação cruzada em Linux/macOS.

Próximo recorte, separado: prévia de iluminação lateral (NM-03) para
validar visualmente o relevo em materiais repetidos.

### Referência visual da mensagem de receita incompatível

Na primeira [CI da PR #29](https://github.com/maiam/orvalis-asset-studio/actions/runs/47736611963),
lint e ambas as integrações passaram. A comparação visual sinalizou dois
pixels em cada uma das três repetições da mesma tela. O artefato do job
trouxe três capturas idênticas (850×696). A comparação RGB bruta encontrou
três pixels alterados, todos na borda antialias do primeiro caractere da
mensagem; nenhum controle, posição ou restante da imagem mudou.
Apenas essa referência foi atualizada com a captura exata da CI; tolerância
e asserções permanecem inalteradas.
