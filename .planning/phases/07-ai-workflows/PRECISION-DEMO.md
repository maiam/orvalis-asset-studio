# 07.03 — Propostas de precisão, somente revisão

Abra o editor com `?ai-preview=demo` e escolha **Propostas de precisão (demo)**,
em **Arquivos**. Digite uma operação por linha e pressione **Revisar comandos**.

```text
pinte o pixel 2 3 #ff0000
preencha o retângulo 4 5 2 2 #00ff00
```

Use coordenadas inteiras contadas de zero a partir do canto superior esquerdo.
Para o retângulo, informe origem, largura e altura. Cores admitem
`#rrggbb` ou `#rrggbbaa`. O modo de demonstração usa uma gramática local
estreita; não é um modelo de linguagem e não entende instruções livres.
São permitidas oito operações e 4.096 pixels no total (contando sobreposição).

O adaptador propõe apenas `setPixel` e `fillRectangle`, sem aceitar código,
salvamento, publicação ou IDs fornecidos pelo adaptador. O Studio valida a
forma da resposta, a seleção, a geometria, a paleta e a opacidade do perfil.
Coordenadas inválidas rejeitam a proposta inteira, sem recortar. Para uma cor
visível, o perfil ativo manda; o acesso da UI não concede permissões extras.
O Studio adiciona IDs e revisão lidos pela API v1 e recusa uma resposta se
o documento, o alvo ou o perfil mudou durante a preparação.

A geração exibe a lista com posição e cor, sem executar mudanças. O fluxo
de [revisão e aplicação explícita](PRECISION-REVIEW.md) é descrito separadamente;
o formato de proposta não concede autorização para editor, armazenamento ou rede. Não há serviço remoto, envio de desenho ou persistência
automática.
