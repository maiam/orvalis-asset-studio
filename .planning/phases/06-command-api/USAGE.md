# API interna de comandos v1: uso e limites

A API é para consumidores internos no mesmo processo do editor. Importe
`createCommandApi` de `src/js/studio/commands/CommandApi.ts`. A fábrica
recebe o controlador público do editor e devolve uma sessão com `execute`.
Cada pedido JSON tem `version`, `requestId`, `command` e `args`. Confira
`ok`; trate `error.code` como identificador estável, não o texto da mensagem.

## Exemplos executáveis

- [Primeiro pixel](../../../tests/unit-tests/studio/fixtures/commandQuickStart.ts):
  negocia a versão com `capabilities`, verifica a rejeição de uma versão
  desconhecida, cria um rascunho de 16×16 e pinta RGBA sem mouse/teclado.
  Executado pelo teste [CommandQuickStartTest](../../../tests/unit-tests/studio/CommandQuickStartTest.ts).
- [Jornada completa](../../../tests/unit-tests/studio/fixtures/commandJourney.ts):
  cria um rascunho, usa lote, gera uma textura, valida e exporta PNG, desfaz
  e refaz, e salva uma revisão local. O [teste consumidor](../../../tests/unit-tests/studio/CommandJourneyTest.ts)
  verifica os hashes esperados e reabre a revisão isolada. Nenhum teste
  usa a biblioteca real do usuário.

Para reproduzir, após `npm ci` e `npx playwright install chromium`:

```sh
npm run unit-tests -- tests/unit-tests/studio/CommandQuickStartTest.ts tests/unit-tests/studio/CommandJourneyTest.ts
```

## Fluxo de uma sessão

1. Chame `capabilities`. Só use os comandos anunciados. Lotes e undo/redo
   exigem histórico nativo ativo; salvar exige que o host injete um repositório.
2. Pegue IDs, ordem de camadas e quadros e revisão com `getDocument`.
   Passe o par `documentId`/ `expectedRevision` em cada pedido de documento.
   Em `STALE_DOCUMENT`, releia o estado; não reenvie escrita automaticamente.
3. Para um lote, use a revisão de abertura e o mesmo `batchId` até confirmar
   ou cancelar. Um erro em comando associado encerra o lote. Um commit
   com mudança efetiva é um passo de desfazer.
4. Valide, exporte e salve depois de confirmar. Exporte a partir de um
   `frameId` válido: a resposta PNG traz Base64, não um arquivo ou URL.
   A gravação é separada do histórico e cria uma revisão `draft`.

## Limites e decisões

- Consulte `capabilities` para limites do host. A v1 limita cada dimensão a
  4096, a 256 camadas, 256 quadros, 256 cores e 64 milhões de amostras no
  documento. Receitas, formatos e armazenamento têm limites adicionais
  em seus próprios serviços. Não conte com capacidade ilimitada do navegador.
- Coordenadas inteiras com origem superior esquerda, sem recorte automático;
  canais RGBA inteiros 0–255. IDs de documento e handles de camada/quadro
  não são IDs persistentes; depois de undo/redo, use os handles retornados.
- O host precisa decidir se permite substituir o documento ativo. Use o
  exemplo em um editor descartável. Não aponte um consumidor automatizado
  para um documento de trabalho sem proteger edições não salvas e vínculos
  de biblioteca.
- Não há botão, global do navegador, endpoint público, serviço remoto,
  instalação de MCP, execução de código arbitrário, publicação ou alteração
  automática de perfis e aprovações.

## Fronteira para um futuro adaptador MCP

O futuro adaptador chamará apenas `execute` com os argumentos do contrato;
não deve acessar modelos, workers ou IndexedDB diretamente. Negocie versão e
permissões por sessão hospedeira, limite tamanhos e capacidade, autorize
leitura e escrita separadamente e revalide o estado antes de mutar. Preserve
códigos de erro e serialização do núcleo, sem vazar dados de outros projetos.
Uma entrega futura deverá decidir transporte, identidade, autorização,
consentimento e cancelamento. Nenhum desses pontos ativa MCP nesta fase.
