# Decisões

- ADR-001: repositório independente, preservar histórico e Apache-2.0.
- ADR-002: manter ferramentas upstream até baseline.
- ADR-003: revisar postversion (push/publicação npm) e teste com separador `;` antes de releases próprios.
- ADR-004: armazenamento local primeiro; MVP v0.5.0.
- ADR-005: repositório existente é público; visibilidade não foi alterada.
- ADR-006: documentos GSD iniciais em commit independente; integrar posteriormente ao histórico upstream sem apagar commits.

- ADR-007 (2026-11-29): merge de históricos não relacionados com pais c66a9ba e
  13ada0e; push fast-forward em main; sem rebase, force push ou tags de release.
- ADR-008: private=true e remoção de postversion impedem publicação npm automática;
  workflow manual de baselines entrega artefato para revisão e não faz commits/push.
- ADR-009: npm test usa &&; test-ci executa ambas as suítes e retorna 1 se qualquer
  uma falhar, inclusive combinação 255+1 que antes poderia resultar em status zero.
- ADR-010: manter as versões do lockfile para o baseline auditável. As 26 ocorrências
  do npm audit e lacunas de licenças são pendências explícitas, sem aceite de release.
- ADR-011: CI em main e PRs, Node 22, conteúdo somente leitura, lint/build/spec-check,
  testes unitários/integração em Linux/macOS e visual no container upstream fixado.


- ADR-012 (2026-11-29): após baseline verificado, corrigir a árvore de ferramentas
  dentro da Fase 00. O baseline importado permanece imutável no histórico.
- ADR-013: usar compositor local PNG com verificador independente de pixels; remover
  spritesmith/request e rmdir, mantendo as imagens originais intactas.
- ADR-014: jQuery 3.7.1 e UI 1.14.2 custom Sortable fixados no npm/lock; gerar as
  cópias vendorizadas de forma reproduzível e incluir seus textos MIT no build.
- ADR-015: npm audit passa a ser obrigatório na CI. Sem npm publish ou releases.
- ADR-016: não há fonte externa identificada para Folder by Simple Icons nos
  registros disponíveis. Preservar créditos e registrar a pendência de liberação.

- ADR-017: preservar a interface de referência após atualizar jQuery, usando HTML
  válido no Spectrum, tolerância por ponteiro na paleta e recorte não rolável na
  máscara externa dos frames. Rolagem real permanece na lista interna.
- ADR-018: comparar os 79 testes visuais três vezes, sem retries, no container
  upstream fixado. Não regenerar snapshots para aceitar regressões.

- ADR-019: substituir os 37 papéis raster e 18 glifos da interface por geometria
  própria autorizada pelo usuário. Manter nomes, dimensões, Unicode e avanços;
  fontes antigas ficam fora do build e PNGs antigos disponíveis no histórico.
  Créditos arquivados não são relicenciados; ver ORIGINAL-ICONS.md.
- ADR-020: diferenças intencionais dos ícones exigem revisão explícita dos mapas
  de pixels e referências no mesmo container da CI. Foram revisadas 90 imagens
  (42 alteradas nos ícones, 48 idênticas), sem afrouxar tolerância ou retries.

- ADR-021: expandir o roteiro original em 11 planos executáveis e requisitos
  rastreáveis; manter sequência por verificação técnica. Alvos de versão não
  equivalem a publicação e o plano não declara funcionalidades implementadas.
- ADR-022: preservar o documento Piskel; biblioteca e extensões usam metadados
  versionados, migrações testadas e backups portáteis. Preview não altera pixels.
- ADR-023: recortar a Fase 08 inicial em ciclos, partes/rig 2D e UV de cubo;
  malhas/skinning 3D completos exigem novo escopo. Escolhas de renderizador,
  provedor IA e shell desktop ficam para ADRs com provas técnicas das fases próprias.

- ADR-024 (2026-11-30): a estrutura Orvalis reaproveita controladores, eventos,
  pontos de montagem e documento Piskel. Resize usa a área real do canvas;
  timeline usa eixo horizontal, preservando atalhos e contratos de frames.
- ADR-025: idioma padrão pt-BR, preferência própria e fallback inglês. Tradução
  marca somente conteúdo da aplicação antes de inserir valores do usuário;
  slots de template e nomes/dados importados são preservados. Diálogos têm
  limpeza imediata, contenção de foco e retorno ao controle de origem.
- ADR-026: capturas visuais usam Chromium em software no container fixado e
  controles de contorno reto para evitar variações de antialiasing. Produto e
  integração mantêm renderização normal. Tolerância zero, três repetições,
  nenhum retry visual; propostas instáveis são rejeitadas e registradas. As rampas
  HSV do Spectrum usam strips PNG originais calculados, com reprodução conferida
  no build; evitam variação de dithering entre processos sem mascarar o seletor.
- ADR-027: referências de canvas conservam área 795x670 e tolerância anterior;
  folha de captura oculta apenas controles sobrepostos. O projeto visual
  continua verificando a interface completa. A geração manual limpa as nove
  referências antigas antes da captura para evitar conservar uma imagem antiga
  aceita pela tolerância da integração. Artefatos nunca fazem commits ou push.

- ADR-028 (2026-11-30): biblioteca usa IndexedDB próprio orvalis.asset-library,
  UUIDs e revisões recuperáveis, sem migrar/alterar o banco legado Piskel.
  Head, categoria e documento/revisão mudam na mesma transação com token otimista;
  conflitos entre abas são erros explícitos. Aprovação pertence à revisão salva.
- ADR-029: projeto portátil JSON autocontido, schema v1 validado antes da escrita,
  colisão recusada por padrão e cópia explícita com remapeamento de todos os IDs.
  Migração v0 de fixture ocorre por cópia; schema futuro recusado sem mutação.
- ADR-030: PNG/canvas pode arredondar RGB de alpha baixo. Revisões guardam .piskel
  compatível, PNG derivado e complemento de bytes RGBA exatos, com hash SHA-256.
  Reabrir restaura bytes no modelo existente; não substituir Piskel/Layer/Frame.

- ADR-031 (2026-11-30): a pedido do usuário, novas entregas usam branch e PR para
  main, mescladas após lint, e2e Linux, e2e macOS e visual passarem. Proteção exige
  PR e checks atualizados também para administradores. Sem force push, exclusão
  de main ou bypass; auto-merge com merge commit preserva o histórico. Não se
  presume autorização para novas fases, aprovação artística ou publicação.

- ADR-032 (2026-11-30): Fase 03 reutiliza grade, tile mode e mirror pen; perfis
  opcionais de projeto (presets, alpha e paleta RGBA) são persistidos com token
  otimista independente. Projetos/backup v0/v1 sem perfil mantêm regras livres.
  Editar paleta dinâmica abre o perfil, evitando uma cópia global divergente.
- ADR-033: nearest neighbor copia inteiros RGBA por amostragem no centro; histórico
  efêmero usa metadados e bytes nativos, sem canvas/PNG e sem alterar formatos
  persistentes. Preserva alpha, opacity, FPS, nomes, hidden frames e savePath.
- ADR-034: downloads PNG em escala nativa (spritesheet e frame selecionado) usam
  PNG RGBA8 sem canvas e composição source-over com arredondamento final; zlib
  stored evita dependência nova e gera arquivo maior. Downloads ampliados e
  Pixi/ZIP/GIF mantêm os fluxos anteriores; a precisão nativa é verificada por
  decoder independente. Não se promete RGBA exato em formatos/pipelines derivados.

- ADR-035 (Fase 04): receitas estritas e versionadas usam LCG uint32/mistura de
  coordenadas inteira e paleta RGBA congelada. Campo material, contraste, grão,
  geometria e máscara de folhas seguem CONTRACT.md; sem Math.random/GPU/tempo.
- ADR-036: worker inline é terminado no cancelamento; sequência/identidade e token
  de documento/projeto impedem respostas antigas e aplicação sobre nova edição.
  Clone nativo + único snapshot aplica nova camada ou área do frame selecionado.
  Seleção inicial entra no snapshot; HistoryService restaura essa seleção no redo.
- ADR-037: proveniência opcional em .piskel/histórico/revisões/backups guarda receita,
  hash do RGBA e destino original. Versão desconhecida é metadata inerte preservada,
  com regeneração recusada; regenerar conhecido abre preview sem desfazer edições.

- ADR-038–040 (Fase 05): renderizador WebGL nativo limitado e isolado, seis faces
  com UV orientado por vista externa, nearest e revisão imutável por IDs; metadata
  opcional persistida com undo e remapeada em cópia de projeto. Ver contrato em
  phases/05-voxel-preview/CONTRACT.md e limitações de fontes/transparência.

- ADR-041 (2026-12-01): o usuário definiu
  https://orvalis-asset-studio.pensamentos.online como endereço público previsto
  para hospedagem do site. DNS, TLS, provedor e deploy permanecem etapas a
  configurar e verificar; a definição do domínio não aprova release ou publicação
  automática. Ver PROJECT.md.

- ADR-042 (2026-12-06): Fase 07 usa provedores opt-in e propostas revisáveis.
  Adaptador de teste primeiro; API de imagens opcional por servidor para ensaio
  autorizado. Sem chave no navegador ou rede implícita. Ver
  [contrato da Fase 07](phases/07-ai-workflows/CONTRACT.md).

- ADR-043 (2026-12-06): ciclos locais e rig 2D limitado, amostragem nativa e
  UV restrita ao cubo. A Fase 07 local foi verificada sem habilitar provedor.
  Ver [contrato da Fase 08](phases/08-characters-animation/CYCLE-CONTRACT.md).
