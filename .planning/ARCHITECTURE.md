# Arquitetura auditada — Fase 00

Baseline Piskel: 13ada0e22d71712cd5b06586c9a13a48a389689e. Nenhum motor foi
reescrito e nenhuma funcionalidade da Fase 01 foi iniciada.

## Estrutura observada

- Entrada: src/index.html e src/js/main.ts; interface HTML/CSS, Canvas e módulos TS.
- Modelo: src/js/model/Piskel.ts, Layer.ts e Frame.ts representam documento,
  camadas e frames. Os controladores em src/js/controller coordenam a interface.
- Renderização: src/js/rendering e processadores de frame; workers auxiliares.
- Histórico: src/js/service/HistoryService.ts; atalhos de undo/redo têm intervalo
  mínimo de 50ms, respeitado pelo cenário integrado de baseline.
- Persistência: src/js/service/storage/LocalStorageService.ts e
  src/js/database/PiskelDatabase.ts, com migração LocalStorage → IndexedDB.
- Bibliotecas clássicas vendorizadas: src/vendor-list.js; carregadas antes do bundle.
- Build: sprites → Vite 8 → scripts/partials.js, saída dest/prod. Plugins próprios
  em vite-plugins mantêm o bundle IIFE e composição HTML/CSS. Nomes de assets
  incluem timestamp: build bem-sucedido não implica saída binária determinística.
- Ferramentas: Biome, TypeScript, verificador de padrões e spec-check; Vitest no
  Chromium; integração e visual por Playwright; NW.js para empacotamento desktop.

## Limites desta fase

Fluxos de editor são verificados pela suíte de integração e pelo cenário 16x16;
comparação visual de referência é válida no container Linux fixado pelo upstream.
Empacotamento e distribuição desktop não foram executados nem aprovados.
A proposta de biblioteca/presets/procedural/voxel/IA continua sendo roadmap;
contratos desses módulos não foram implementados ou aprovados nesta fase.

## Remediação da Fase 00

Build usa Vite 8.4.0, compositor PNG local e verificador independente de RGBA/CSS.
As cópias de jQuery 3.7.1 e UI 1.14.2 (custom Sortable) são geradas dos pacotes
fixados no lock. A máscara externa dos frames recorta os avisos e não é rolável;
a lista interna continua responsável pela rolagem. Licenças/atribuições acompanham
o produto gerado. Ver phases/00-foundation/REMEDIATION.md.

## Proposta de evolução — ainda não implementada

A implementação das fases 01–11 seguirá os contratos de PLAN.md. Componentes
adicionais devem entrar como adaptadores do núcleo atual, sem substituí-lo.

| Componente proposto | Entrada/saída | Responsabilidade e limite |
|---|---|---|
| Interface/idiomas | Ações do usuário, preferência; eventos atuais | Montar controles, traduzir textos e adaptar layout; não possuir os pixels |
| Repositório de assets | Manifesto versionado, editável e derivados | IDs, projetos, revisões, transações, migração e backup local |
| Validador | Documento + perfil; diagnósticos estruturados | Verificar resolução/RGBA/paleta; não corrigir silenciosamente |
| Gerador procedural | Receita versionada; RGBA | Função determinística, preview isolado e aplicação pelo histórico |
| Preview voxel | Seis associações de textura + eventos de mudança | Renderização isolada; sem mutação do documento |
| Fachada de comandos | Comandos versionados/lotes; resultados/erros | Validar e coordenar serviços existentes com undo/rollback |
| Adaptador de IA | Pedido + revisão; proposta | Opcional, revisão explícita e aplicação pela fachada |
| Exportador de animação | Frames/ciclos/pivôs; PNG + manifesto | Contrato consumível externamente, sem dependência do layout |
| Adaptadores remotos | Plano de alterações + destino | Conflito, revisão e resultado auditável; sem publicação implícita |
| Ponte desktop | Arquivos locais/diálogos | Isolar privilégios nativos e preservar serviços do editor |

Manifesto inicial a definir na Fase 02: schemaVersion, projectId, assetId,
revisionId, parentRevisionId, nome/categoria, dimensões, referência de paleta,
status de revisão e referências/hashes do editável e derivados. Receitas,
associações voxel e ciclos entram em extensões versionadas nas fases próprias.
Definir invariantes e migrações antes de persistir esses campos em dados reais.

Eventos novos devem informar asset/revisão e tipo de alteração, para descartar
respostas obsoletas de workers/provedores. Não escolher um framework global ou
reescrever o sistema de eventos apenas por este planejamento.


## Fase 01 — interface implementada

StudioShell monta identidade, recolhimento dos painéis, atalhos de acesso aos
serviços existentes e créditos. I18n mantém catálogo pt-BR/en e metadados em
markup controlado; Template anota antes da interpolação e protege slots contra
normalização do parser HTML. Dados de Piskel/Layer/Frame não são traduzidos.
DrawingController mede a coluna central; FramesListController conserva serviços
e eventos, com sortable/scroll horizontal. Diálogos encerram DOM antigo ao fechar,
contêm navegação de foco e devolvem foco ao elemento que os abriu.
A lateral usa salvamentos locais/importadores existentes. Biblioteca de projetos,
novo schema e persistência adicional não foram implementados nesta fase.

## Fase 02 — biblioteca local

LibraryRepository usa banco IndexedDB orvalis.asset-library separado. Projects,
assets e revisions têm UUIDs estáveis; asset.version é comparado dentro da mesma
transação que grava head e revisão. Promise só resolve no commit. Revisões de
conteúdo são imutáveis; aprovação é vinculada à revisão, sem promover edições
posteriores. Clone cria novo asset/revisão, e restauração histórica cria nova head
por salvamento normal. O banco Piskel e seus controladores seguem independentes.

EditorBridge conserva .piskel e usa Serializer/Deserializer, Frame/Layer/Piskel e
renderização existentes. Snapshot agrega PNG/thumbnail e bytes RGBA exatos, pois o
canvas quantiza cores de alpha baixo; hash cobre o documento e seus complementos.
Captura é consistente antes de qualquer await; um salvamento só limpa o indicador
de alterações se o desenho ainda corresponder ao snapshot confirmado.

Backup portátil JSON v1 leva todo o projeto e histórico; validação e migração por
cópia precedem a transação. Colisão é erro ou cópia com remapeamento explícito.
Schema futuro não é rebaixado. LibraryPanel oferece projeto, busca, importação,
revisões e backup em diálogo nativo acessível, com strings pt-BR/en. A biblioteca
pertence à origem do navegador, sem sincronização, pasta do Mac ou serviço remoto.
