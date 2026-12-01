# Fase 05 — verificação técnica

Código verificado: `8c1b84376d5e176c48d540904b6b7dde79f71cb4`. [CI completa 46643669852](https://github.com/maiam/orvalis-asset-studio/actions/runs/46643669852), tentativa 2.
[PR #4](https://github.com/maiam/orvalis-asset-studio/pull/4), base main 1482add4.
Os quatro checks passaram no código acima. O fechamento documental deve passar
novamente pelos quatro checks no HEAD atual da PR antes da mesclagem.

## Critérios observáveis

| ID | Cenário | Resultado e evidência | Limite |
|---|---|---|---|
|F05-01|Seis fixtures assimétricas, quatro texels por vista externa; seis assets/revisões diferentes, salvar, undo/redo, arquivo nativo, biblioteca/reload e backup copiado com IDs remapeados|PASS: VoxelTest e test-voxel.spec.ts, Linux/macOS; contrato de UV e ci.json|Revisão fixa usa frame zero; arquivo nativo não incorpora outras revisões; referências externas exigem seus projetos|
|F05-02|Desenho real ao lado da janela atualiza uma textura; NEAREST em MIN/MAG e NPOT, alpha, zoom/luz/câmera sem mutação; três blocos comparados no framebuffer por área e extensões|PASS: unitários WebGL real e integrações, pixels/modelo antes/depois iguais fora da edição explícita|Até 1024×1024 por face; RGB sob alpha zero não é certificado na composição visual, documento não é escrito|
|F05-03|Seis texturas/um buffer/um programa excluídos e desassociados uma única vez; abertura/fechamento repetido; contexto perdido/restaurado, WebGL ausente; PNG e .piskel continuam exportando|PASS: testes reais com extensão WEBGL_lose_context e contexto indisponível, Linux/macOS|Um contexto é reutilizado por canvas; dependência de disponibilidade WebGL e diferenças de GPU permanecem|

## Matriz e ambiente

- linux: 203 unitários; 843 integrações PASS e 0 flaky.
- mac: 203 unitários; 843 integrações PASS e 0 flaky.
- Visual: 297 comparações (99×3), PASS; zero retries e tolerância extra.
- Instalação via lock, lint/TypeScript/padrões, 324 claims, audit zero, 132
  derivados originais e build/gates: PASS. Oito avisos de lint herdados.
- Node 22, Playwright 1.61.1, Ubuntu 26.04 e macos-latest do workflow. Referências
  em container mcr.microsoft.com/playwright:v1.61.1-noble.
- Prova local: Chromium 149.0.7827.55/WebGL 1 via ANGLE/SwiftShader Vulkan.
  Atributos/driver em evidence/GPU-LOCAL.json. É WebGL real por software;
  GPU nativa/hardware não foi certificada. Não se declara igualdade entre GPUs.

## Capacidade do runner e repetição

A tentativa 1 teve lint, Linux e visual PASS. O macOS foi cancelado sem executar
nenhum step após 15 minutos aguardando runner. Anotações oficiais em
evidence/ci-macos-capacity.json: job não adquirido e restrição de capacidade ARM.
Foi repetido somente o job não concluído, mantendo configuração e checks.
Tentativa 2 adquiriu máquina e passou; não houve retry de teste nem falha do
produto nessa ocorrência. Os checks anteriores bem-sucedidos foram preservados.

## Revisão, falhas e limites

Histórico local/falhas/correções em evidence/LOCAL-VERIFICATION.md. Corrigidos
restoreContext após perda (extensão preservada antes da perda), avisos de fontes
ausentes após reiniciar/salvar e seleção por ID ao receber documento com preview
aberto. Esperas dos testes acompanham animation frame e intervalo nativo de undo;
não há retry novo nem alteração de tolerância. Uma checagem de derivados local
sobreposta à reconstrução foi repetida isoladamente com sucesso.

Proposta 46641700694, código 806a5513: 99 cenários + 297 comparações PASS.
112 capturas revisadas: 101 idênticas, oito somente no novo botão lateral,
três novas. Nenhuma antiga removida/redimensionada. Ver VISUAL-REVIEW.md e
visual-comparison.json. Somente o canvas das duas novas telas com WebGL é
mascarado na comparação de controles; a imagem 3D é verificada separadamente
por 24 amostras reais e screenshots, sem usar igualdade entre GPUs como único
critério. O fallback sem WebGL é comparado integralmente.

Contrato/ADRs em CONTRACT.md, guia em USAGE.md. Preview não modal, seis fontes
independentes, atualizações por hash/bytes, requests obsoletos descartados, IDs
imutáveis e persistência opcional. Backup como cópia remapeia IDs internos e
recalcula digests. Fonte ausente permanece vazia e avisada, sem seguir head.
Transparência painter por face e luz/fundo são inspeção; sem física, UV painter,
exportação 3D, serviços externos ou aprovação artística presumida.

F05-01 a F05-03 verificados tecnicamente. Nenhuma biblioteca real do usuário foi
limpa: testes usam bancos/perfis temporários. Histórico, LICENSE, dependências,
visibilidade pública e publicação desativada preservados; sem force push.
Fase 06 não iniciada. Nenhum pacote, tag ou release aprovado/publicado.
