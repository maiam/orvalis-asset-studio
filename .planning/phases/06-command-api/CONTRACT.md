# Fase 06.01 — Contrato da API interna de comandos v1

**Status:** contrato v1 documentado; comandos, lotes e histórico na branch.
A jornada integral e os exemplos executáveis continuam pendentes. Veja [VERIFICATION.md](VERIFICATION.md).
A versão do protocolo é independente da versão do produto e do formato `.piskel`.

## Transporte, versão e resultados

A fachada recebe objetos JSON, no mesmo processo do editor, e retorna
uma resposta assíncrona. Não usa mouse, teclado, HTTP, servidor MCP, scripts
arbitrários, caminhos de arquivo ou URLs remotas. Uma única fachada serializa
comandos para a sessão ativa; não se expõe referência mutável do editor.

- Pedido: `{version:1,requestId,command,args}`. `requestId` é uma string
  opaca para correlação, de até 80 caracteres. Não constitui chave de
  idempotência: não repetir automaticamente uma escrita.
- Sucesso: `{version:1,requestId,ok:true,result}`. Falha:
  `{version:1,requestId,ok:false,error:{code,message,path?}}`. Se o
  pedido não contiver identificador válido, a falha usa `requestId:null`.
  A mensagem é para pessoas; o consumidor usa o código estável.
- `capabilities {}` informa versões suportadas, **somente** os comandos
  implementados, limites e disponibilidade de biblioteca/worker. Para
  negociação, responde ao pedido estruturalmente válido mesmo se a versão
  solicitada não for suportada; demais comandos retornam
  `UNSUPPORTED_VERSION` sem escrever.
- Validar o envelope, os argumentos e o estado antes de qualquer alteração.
  Recusar chaves desconhecidas, tipo errado, valores não finitos,
  fracionários onde se exige inteiro, limites excedidos e coerção implícita.
  Mensagens não devolvem caminhos internos, stack traces ou dados alheios.

Exemplo de escrita (formato planejado):

```json
{
  "version": 1,
  "requestId": "paint-1",
  "command": "setPixel",
  "args": {
    "documentId": "doc-1",
    "expectedRevision": 0,
    "layerId": "layer-1",
    "frameId": "frame-1",
    "x": 3,
    "y": 5,
    "rgba": [255, 80, 0, 128]
  }
}
```

```json
{
  "version": 1,
  "requestId": "paint-1",
  "ok": true,
  "result": {"revision": 1, "changed": true}
}
```

```json
{
  "version": 1,
  "requestId": "paint-1",
  "ok": false,
  "error": {"code": "OUT_OF_BOUNDS", "message": "Pixel fora da tela.", "path": "args.x"}
}
```

## IDs, coordenadas e bytes

- `createAsset` cria um rascunho no editor; **não** grava na biblioteca.
  Retorna `documentId`, `revision:0`, uma camada vazia e um frame.
  `getDocument` retorna a descrição atual (IDs, ordem, dimensões, revisão),
  inclusive de documentos abertos pela interface.
- `documentId`, `layerId` e `frameId` são opacos da sessão, não índices,
  nem os IDs internos de `Frame`. Um `frameId` representa a posição
  sincronizada da animação em todas as camadas; `layerId` + `frameId`
  selecionam a superfície. Anexar uma camada/frame pelo contrato preserva
  IDs existentes. Mudanças estruturais externas ou restauração por histórico
  podem invalidar os IDs afetados; consultar `getDocument` depois delas.
  Identificadores `projectId`, `assetId` e `revisionId` da biblioteca
  são separados, persistentes e vêm do repositório local.
- Toda operação sobre documento recebe `documentId` e
  `expectedRevision`. A revisão de edição é monotônica na sessão, avança em
  mudança efetiva, undo/redo ou edição externa, e é distinta de
  `expectedAssetVersion` da biblioteca. No-op não cria revisão nem undo.
  Um pedido obsoleto falha; o consumidor pode reler, não reaplicar às cegas.
- Origem (0,0) no canto superior esquerdo; x cresce à direita, y para baixo.
  Retângulo `{x,y,width,height}` tem dimensões inteiras positivas e
  intervalo semiaberto. Nenhum recorte silencioso. Limites iniciais:
  dimensão máxima 4096, máximo 64.000.000 amostras
  (largura × altura × camadas × frames), e limites mais estritos de cada
  serviço continuam valendo e devem aparecer em `capabilities`.
- Cor `[r,g,b,a]` tem quatro inteiros de 0 a 255, sem conversões CSS.
  Escrita e igualdade usam RGBA exato, inclusive RGB sob alpha zero.
  A exportação composta segue o exportador nativo existente; não é uma
  promessa de preservar RGB invisível depois da composição.

## Comandos previstos

Além dos argumentos listados, os comandos de documento recebem o par
`documentId` / `expectedRevision`. No lote, recebem também `batchId`
e usam a revisão de abertura. Resultados de edição incluem
`changed` e `revision`; em lote são provisórios até o commit.

| Comando | Argumentos específicos e efeito |
|---|---|
| `getDocument` | Sem argumentos; lê a descrição da sessão atual, sem expor pixels mutáveis. |
| `createAsset` | `name,width,height`. Cria rascunho com camada inicial e primeiro frame. Se já existe documento ativo, exige `replaceDocument:{documentId,expectedRevision}`; nunca substitui implicitamente. Fora de lote. |
| `setPixel` | `layerId,frameId,x,y,rgba`. Substitui um pixel. |
| `fillRectangle` | `layerId,frameId,rect,rgba`. Substitui cada pixel do retângulo, sem composição. |
| `replaceColor` | `layerId,frameId,from,to` (RGBA), `rect?`. Substitui igualdade exata na região ou no frame da camada. |
| `setAlpha` | `layerId,frameId,rect,alpha`. Altera somente A, sem arredondar RGB. |
| `createLayer` | `name`. Anexa camada transparente com todos os frames existentes; retorna `layerId`. |
| `createFrame` | Anexa um frame transparente a todas as camadas; retorna `frameId`. |
| `generateTexture` | `layerId,frameId,x,y,mode,recipe`. Usa receita procedural versionada e modos `new-layer` / `replace`; retorna a proveniência e o destino somente após aplicação bem-sucedida. Não redimensiona. |
| `setPalette` | `palette` como lista ordenada de RGBA. Atualiza paleta de trabalho vinculada ao documento; segue as regras de perfil e não repinta pixels ou grava definições de projeto fora do documento. |
| `validateAsset` | Valida documento com perfil ativo; retorna diagnósticos estruturados. Diagnóstico de conteúdo não é falha do transporte. |
| `exportPNG` | `frameId`. Exporta frame composto em resolução nativa; resultado JSON tem `mimeType:"image/png"`, `width,height,base64` sem prefixo Data URL. Não baixa arquivo automaticamente. |
| `saveAsset` | `projectId` e `destination`: `{mode:"new",name,category}` ou `{mode:"revision",assetId,expectedAssetVersion}`. Persiste, retorna IDs, nova versão e digest só após transação concluir. Fora de lote; não aprova nem publica. |

Nomes e categorias respeitam validação da biblioteca. O consumidor injeta o
repositório na criação da sessão para habilitar o salvamento. A paleta de
trabalho é local à sessão do documento, aparece em `getDocument` normalizada
para `#rrggbbaa` e elimina duplicatas preservando a primeira ocorrência.
Uma lista vazia limpa a paleta de trabalho. A geração com paleta vazia na
receita usa a paleta de trabalho ou, na sua ausência, a do perfil ativo;
as regras do perfil continuam valendo e uma opção do comando não as altera.
A edição da paleta não grava perfil do projeto nem repinta o documento.
A validação usa o perfil ativo. Uma revisão em armazenamento confirma o
snapshot capturado, não quebra o vínculo da interface e não marca um
documento editado durante a gravação como salvo.
 `generateTexture`
preserva a receita, versão e digest pelos serviços existentes e rejeita
aplicação se o documento ou perfil mudou enquanto o worker processava.

## Lotes, concorrência e histórico

- O host deve ter o histórico nativo inicializado no mesmo controlador; a
  capacidade `history` indica disponibilidade. `beginBatch` recebe
  `documentId`/ `expectedRevision` atuais. As edições do lote, `commitBatch`
  e `cancelBatch` recebem o mesmo par de abertura e `batchId`. Respostas de
  edição do lote têm `provisional:true`. Novos IDs do lote só entram no
  documento público quando a confirmação tem efeito.
- Enquanto um lote está aberto, `getDocument`, `validateAsset` e `exportPNG`
  sem `batchId` veem apenas o estado confirmado; escritas separadas são
  recusadas. A extensão opcional `batchReads:true` em `capabilities` permite
  `validateAsset` e `exportPNG` com o ID do lote ativo e o par de abertura,
  para obter diagnósticos e PNG do rascunho sem publicá-lo. Um ID de lote errado não cancela o lote existente. Um erro
  em um pedido que referencia o lote ativo encerra aquele lote.
- `undo` e `redo` recebem o par atual, devolvem a descrição atualizada e
  uma revisão nova. O consumidor deve usar os IDs retornados. A paleta de
  trabalho é restaurada junto com o documento no histórico em memória; não
  é gravada no perfil do projeto nem acrescentada ao formato `.piskel`.
- Os pedidos são serializados; um cancelamento enfileirado descarta o
  rascunho depois do comando em curso, sem publicá-lo. Um lote cujo efeito
  líquido é nulo não cria etapa de histórico.

- `beginBatch` captura revisão e estado; devolve `batchId`. Um único lote
  por documento. Escreve numa cópia de trabalho usando o mesmo domínio das
  ferramentas, sem publicar eventos ou estados intermediários no editor.
- `commitBatch` revalida o documento/perfil atuais, publica a cópia em
  uma troca e corresponde a um único passo de undo se houve alteração.
  `cancelBatch` descarta a cópia. Falha de um comando no lote aborta o
  lote inteiro; nenhuma edição parcial ou ponteiro aparece no histórico.
  Uma edição externa durante o lote é preservada; o lote obsoleto falha,
  nunca restaura por cima dela. IDs provisórios não sobrevivem a um aborto.
- `undo` / `redo` reutilizam o histórico do editor, exigem revisão
  atual e rodam fora de lote. Não desfazem uma revisão salva na biblioteca.
- V1 não combina mutação no editor e gravação em IndexedDB numa única
  transação. Validação/exportação são leituras do estado confirmado,
  fora de lote. Uma jornada completa confirma o lote, valida, exporta
  e salva. Se salvar falhar, o rascunho permanece no editor; a biblioteca
  preserva a versão anterior.

Códigos previstos: `INVALID_REQUEST`, `UNSUPPORTED_VERSION`,
`UNKNOWN_COMMAND`, `INVALID_ARGUMENT`, `NOT_FOUND`, `OUT_OF_BOUNDS`,
`LIMIT_EXCEEDED`, `STALE_DOCUMENT`, `BATCH_STATE`,
`HISTORY_UNAVAILABLE`, `RECIPE_REJECTED`, `UNAVAILABLE`,
`LIBRARY_CONFLICT`, `STORAGE_ERROR`, `INTERNAL_ERROR`.

### Registro opcional da revisão de precisão

Com `precisionAudit:true` em `capabilities`, `beginBatch` aceita
`precisionSource:"local-precision-demo-v1"` para o simulador local.
Esse lote é limitado a oito operações e 4.096 pixels, com comandos de pixel
ou retângulo. O host constrói o registro das operações validadas e o publica
apenas no mesmo commit que muda o documento. Um lote cancelado ou sem efeito
líquido não gera registro; desfazer/refazer acompanha os pixels. Sem o
argumento os lotes v1 existentes não mudam.

## Encaixe no código e verificação

- `PublicPiskelController` / `PiskelController.setPiskel` para a publicação
  de uma edição validada; `HistoryService` e `NativeHistory` para histórico
  e cópias sem perda dos bytes; `Events.ts` para refletir o resultado na UI.
- `PaletteService` e serviços de perfil/validação da precisão para a paleta;
  `Recipe`, `GenerationService` e `ApplyGeneration` para geração.
- `NativePng` para PNG; `Serializer`, `EditorBridge.captureDocument` e
  `LibraryRepository` para documentos e revisões. Não criar um segundo
  motor de edição, composição nem armazenamento.
- Próximo incremento: **06.04**, a fixture de 16×16, rejeição sem mutação, rollback, undo/redo e
  PNG/salvamento comparados com o editor existente. Os requisitos da fase
  permanecem pendentes até haver essas evidências executáveis.
