> Registro histórico anterior ao fechamento da CI. Estado consolidado em [VERIFICATION.md](../VERIFICATION.md).

# Fase 05 — verificação em andamento

Autorizada em 2026-12-01. Base main 1482add4, branch
feat/phase-05-voxel-preview. Não concluída até CI/revisão final.
Contrato e convenções: CONTRACT.md; uso: USAGE.md.

## Evidência local inicial

Node 22.22.2/macOS arm64; Playwright 1.61.1/Chromium real.
- Prova WebGL: 18 testes novos PASS, incluindo quatro texels assimétricos em
  cada uma das seis faces, NPOT/NEAREST, source-over, alpha parcial/zero e
  liberação de seis texturas, um buffer e um programa, sem dupla exclusão.
- Primeira matriz nova: 2/5 PASS, três falhas. O contador de uploads era lido
  antes do próximo animation frame, e o redo do teste era enviado durante o
  intervalo mínimo nativo de history. Os testes agora esperam o estado correto.
  A recuperação WebGL revelou um problema real: getExtension durante perda de
  contexto devolve null. A extensão é guardada antes da perda e permite restore.
- Após correções: 5/5 PASS; com desenho real no editor ao lado do preview,
  PNG sem WebGL e revisão ausente: 6/6 PASS, zero retries.
- Teste novo de arquivo nativo inicialmente falhou por ausência do controller
  global no fixture unitário. Corrigido o setup/restore do fixture; arquivo nativo
  e histórico preservam associação opcional. Suite completa seguinte: 200 PASS.
- Acrescentados composição de camadas e alpha no framebuffer: 18 testes voxel
  PASS. Suite completa final/integrações após cache de requests aguardam registro.

## Critérios e verificações finais exigidas

| ID | Verificação | Estado |
|---|---|---|
|F05-01|24 amostras GPU nas seis orientações + arquivo nativo/histórico/biblioteca/reload/backup e IDs remapeados|Local PASS; CI pendente|
|F05-02|Desenho real atualiza só face ativa; NEAREST em NPOT; zoom/luz/composição mantêm bytes do documento|Local PASS; CI pendente|
|F05-03|Abrir/fechar repetido, exclusão de recursos, contexto perdido/restaurado, WebGL ausente, salvar/exportar PNG e .piskel|Local PASS; CI pendente|

UI 3D não usa igualdade entre GPUs como único critério. O canvas é mascarado
somente nas novas capturas de controles com GPU ativa, porque a imagem 3D é
verificada por amostras numéricas em WebGL real e screenshots de integração.
Controles e mensagem de indisponibilidade têm comparação exata, sem retry.
Referências existentes devem ser preservadas/revisadas no container fixado.

Não foi alterada tolerância, retry, workflow, dependência, licença ou publicação.
Backup de teste usa IndexedDB temporário; biblioteca real do usuário preservada.
Renderização é inspeção, não aprovação artística, cor de monitor ou release.
Limites de fontes externas/alpha/catálogo/tamanho estão explícitos no contrato.

## Registro local consolidado antes da PR

- Suite completa: 202 unitários PASS; depois de explicitar unbind de recursos,
  18 testes voxel PASS novamente.
- Seis integrações PASS sem retries após cache de requests. Jornada reforçada
  com seis assets/revisões assimétricos diferentes: 1/1 PASS, incluindo restore
  como cópia, reload e reabertura de fontes pelos novos IDs.
- Três novos cenários visuais locais PASS, sem adotá-los como referências.
- spec-check: 324/324; npm audit: zero. Build dos testes PASS.
- GPU/browser em evidence/GPU-LOCAL.json: Chromium 149.0.7827.55, WebGL 1 via
  ANGLE/SwiftShader Vulkan. É WebGL real com rasterizador software; hardware GPU
  nativo não foi certificado. Atributos confirmam alpha/antialias desabilitados.
- Imagem 3D com seis fontes e três telas locais inspecionadas; orientações também
  verificadas numericamente (24 amostras) sem depender do screenshot entre GPUs.

Uma execução local do checker de ícones coincidiu com a reconstrução dos mesmos
derivados por testes iniciados em paralelo e leu common-warning-red.svg durante
a escrita. A execução visual sobreposta foi interrompida e a ordem passou a ser
sequencial. Nenhuma alteração de ícones permanece no diff. A checagem normal é
repetida isoladamente pelo hook antes de permitir o commit; não se dispensa check.

## Revisão de código antes das referências

Revisados limites, descarte, respostas obsoletas, leitura de revisões, remapeamento
e ausência de efeitos em pixels 2D. Um erro de revisão ausente podia ter seu aviso
apagado por Reiniciar prévia ou Salvar associação. Agora o estado de erro por face
é preservado até resolver/trocar a fonte; o aviso continua após reinício/salvar.
O erro de leitura da biblioteca também permanece visível após inicializar o renderer.
Teste dirigido adicional de revisão ausente/reinício é exigido antes do commit.
Sem agente/revisor humano adicional; revisão técnica não é aprovação artística.

## Referências oficiais e revisão dirigida

Proposta 46641700694, fonte 806a5513: 99 + 297 PASS; 112 capturas revisadas,
101 idênticas, oito só no novo botão lateral e três novas. Sem remoção/resize
antigo, retry ou tolerância extra. Ver evidence/VISUAL-REVIEW.md e JSON RGBA.
Revisão ausente após reinício: teste dirigido 1/1 PASS, sem retry; aviso agora
persistente também após salvar. A CI completa no novo HEAD da PR #4 é exigida
antes do merge. A execução inicial da PR usa referências anteriores e por isso
o job visual falha nas oito alterações e três novos estados antes desta adoção;
não foi usado como evidência de sucesso.

Na revisão final, a troca de documento enquanto o preview já estava aberto
revelou que uma referência fora do catálogo poderia ficar sem rótulo no seletor.
Agora o ID continua selecionado com rótulo de revisão salva; a fonte ausente
permanece vazia e avisada. Teste com documento recebido durante preview aberto,
reinício e exportação PNG: 1/1 PASS, zero retry. Foi acrescentada ainda medição
de área/extensão do framebuffer de três blocos contra um, para verificar que
a composição é renderizada de fato, não apenas que o controle existe.

Suite local após revisão final: 203/203 unitários PASS (19 novos voxel).
Composição GPU e filtros MIN/MAG verificados; arquivo nativo e 2D preservados.
