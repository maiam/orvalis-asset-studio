# 07.02 — Referência artística simulada

Abra o editor com `?ai-preview=demo`. Em telas estreitas, abra **Arquivos**
primeiro. Selecione **Referência artística (demo)**, escreva uma descrição
e gere a prévia. O adaptador usa a descrição como semente de uma textura
determinística de pedra; ele **não interpreta o texto** e não usa um modelo.

A referência fica isolada do desenho e do histórico. **Descartar** ou
fechar a janela elimina a prévia; mudar o texto invalida o resultado anterior.
Para guardar a referência, baixe o PNG de 32×32 sem redimensionamento
e o JSON com origem, instrução e dimensões solicitadas e entregues.
São arquivos independentes, sem inclusão automática no projeto. PNG
e JSON não são gravados ou enviados a nenhum serviço pelo editor.

O adaptador só recebe texto e dimensões solicitadas. O módulo aceita
somente provedores locais neste incremento, verifica versão e tamanho
de resposta e copia seus bytes. O limite é 400 caracteres no texto e 1024
pixels por eixo na resposta. Uma resposta após cancelamento não abre
ou repõe a prévia. Esta referência não tem documento de destino; tokens
de revisão e alteração do documento aguardam os incrementos de aplicação.

Sem o parâmetro, o editor continua com sua interface normal. Não há botão
para converter ou aplicar automaticamente; se quiser experimentar o PNG
em um desenho, use a importação normal, que é uma ação separada. Não há
credenciais, modelo remoto, teste de fornecedor pago ou publicação do demo
incluídos no incremento.
