# Fase 05 — contrato de preview voxel v1

Autorizada em 2026-12-01; base 1482add4, PR #3 da Fase 04. Branch própria,
PR para main e quatro checks antes do merge. Sem release e sem Fase 06.

## ADR-038 — renderizador isolado

WebGL 1 nativo, shaders pequenos e geometria limitada a um cubo ou três cubos.
A prova em Chromium real lê as quatro amostras assimétricas de cada face no
framebuffer. Não há dependência gráfica, CDN, loader, modelador ou motor externo.
O custo de manter seis quads, projeção ortográfica e interação orbital é limitado;
uma futura expansão de geometria deve reavaliar a escolha. GPU não participa da
geração/salvamento RGBA 2D. Falha de WebGL é contida no painel.

## ADR-039 — faces e texels

Eixos destros: X direita, Y cima, Z frente. Observando cada face de fora:
frente +Z tem direita +X, trás −Z tem direita −X, direita +X tem direita −Z,
esquerda −X tem direita +Z. Topo +Y tem direita +X e para baixo +Z;
base −Y tem direita +X e para baixo −Z. Os quatro cantos estão em Mapping.ts.
A linha zero dos bytes RGBA corresponde ao topo da face. Upload sem flip,
sem premultiplicação, NEAREST para magnificação/minificação, CLAMP_TO_EDGE,
sem mipmap (inclui NPOT). Até 1024×1024 por textura, seis texturas compartilhadas
por todos os blocos; sem alocação por bloco ou novo contexto em cada abertura.

Documento ativo usa frame atualmente selecionado, composição source-over das
camadas e opacity em cópia RGBA. RGB oculto por alpha zero não tem garantia de
preservação na composição visual; pixels originais/exportações não são escritos.
Revisão fixa usa frame zero, IDs imutáveis de asset/revisão, bytes exatos do
complemento da biblioteca, não o PNG sujeito a premultiplicação.

## ADR-040 — associação e persistência

Campo opcional voxelPreview v1 em documento/histórico/revisões/backups. Seis
fontes: document, empty ou revision com assetId e revisionId. Leitura valida
versão, chaves, IDs e todas as faces antes de aceitar. Arquivo sem campo mantém
compatibilidade; versão desconhecida é recusada, sem carregar código.
Escolhas são rascunho até Salvar associação; um snapshot permite undo/redo,
preserva seleção e pixels. Resize/geração procedural mantêm metadados.

Revisões nunca seguem a cabeça do asset implicitamente. Fonte ausente deixa
face vazia com aviso, preservando ID para recuperação. .piskel não incorpora
revisões externas. Backup inclui apenas seu projeto: referências entre projetos
exigem os outros projetos disponíveis. Restaurar como cópia remapeia associações
internas e recalcula o digest; referências externas continuam externas. O seletor
limita catálogo a 256 revisões (32 projetos/128 assets/32 revisões recentes por
asset), sem invalidar uma associação salva fora desse catálogo.

## Inspeção, recursos e limites

Órbita por arraste ou sliders, zoom ortográfico, fundo e luz direcional por face;
três cubos em L para conferir repetição. Preferências de câmera/luz/composição
não são gravadas nos pixels ou no mapeamento. Faces são ordenadas por distância
(painter), sem prometer transparência fisicamente correta em geometrias gerais.
Texturas translúcidas são inspeção visual, não certificação de cor no monitor.

Ao fechar: cancelar animation frame, invalidar respostas assíncronas, apagar seis
texturas/buffer/programa e fechar conexão da biblioteca. Reuso do mesmo canvas
mantém no máximo um contexto. Perda de contexto informa estado e permite
restauração/reinício, sem afetar serviços 2D. Sem WebGL, controles e documentos
continuam disponíveis. Não há PWA, física, UV painter ou exportação 3D nesta fase.
