# 07.01 — Contrato de propostas de IA

O módulo `src/js/studio/ai/ProposalProvider.ts` descreve um adaptador opt-in,
injetado pelo host. O editor funciona sem ele. Descobrir capacidades não inicia
inferência. A distinção entre arte e precisão é explícita; um adaptador pode
oferecer só uma delas. Não há chamadas de rede nem controles novos em 07.01.

## Fronteira

- **Arte:** instrução e dimensões de referência. O resultado futuro é uma
  imagem em resolução original, para revisão separada. Redimensionar,
  quantizar ou incorporar ao desenho exige ação distinta.
- **Precisão:** instrução, dimensões e identificadores opacos de camadas e
  quadros. A saída futura é uma lista de operações propostas, não código.
  O modelo não recebe um executor nem o controlador.
- **Saída bruta:** o retorno do adaptador é `unknown`. Cada consumidor deve
  validar formato e limites antes de exibir ou aplicar. Para precisão,
  o Studio limita as operações, resolve o alvo e valida pela API da Fase 06.
  Sem execução arbitrária, escrita na biblioteca ou substituição do projeto.
- **Consentimento:** nenhum contexto sai do dispositivo por padrão. Antes de
  um pedido remoto, mostrar provedor e os campos a compartilhar. Não enviar
  pixels, arquivos, nomes de projetos ou histórico no primeiro recorte.
- **Concorrência:** o host registra ID da solicitação e identidade/revisão
  do destino. A resposta nunca é fonte de verdade para o destino. Um
  cancelamento invalida o pedido mesmo se o adaptador ignorar o sinal. Antes
  de aplicar, revalidar destino e regras; mudança de revisão exige nova proposta.
- **Aplicação:** aceitação explícita. Na precisão, apenas um lote validado
  resulta em uma entrada no histórico; rejeição, falha ou cancelamento não
  alteram o documento. Proveniência deve ser registrada pelo host quando
  aplicada, sem chaves ou cabeçalhos de autenticação.

## ADR-042 — Integração opt-in, independente do editor

Decisão: usar adaptador de teste que sempre devolve a mesma resposta primeiro.
Para o ensaio real de arte, selecionar a API de imagens da OpenAI através de
um serviço de teste autenticado, separado do site estático. A chave fica
somente no serviço, e modelo, cotas e timeout são configuração do servidor.
O ensaio exige autorização própria, texto sintético e limites de uso acordados.
A seleção não habilita API, deploy ou faturamento. Saídas estruturadas são
candidatas a um adaptador de precisão; não substituem as validações da Fase 06.

Razão: a API suporta geração de PNG a partir de texto, o que permite testar
uma referência sem fazer upload de arte. Operação local e plugins
Ilustrador/Ateliê continuam possíveis pelo mesmo contrato, mas não ficam no
caminho crítico e não são presumidos disponíveis no site público.

Fontes oficiais consultadas em 06/12/2026:
[geração de imagens](https://developers.openai.com/api/docs/guides/image-generation),
[saídas estruturadas](https://developers.openai.com/api/docs/guides/structured-outputs)
e [controles de dados](https://developers.openai.com/api/docs/guides/your-data).
Antes de qualquer ensaio real, verificar disponibilidade da conta, preço e
regime de retenção efetivo do projeto. Não presumir que uma assinatura do chat
fornece credenciais ou cota de API.
