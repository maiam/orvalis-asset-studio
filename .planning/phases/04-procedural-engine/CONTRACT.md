# Receita e aplicação — v1

Receita `orvalis-procedural`, schema 1, algoritmo `orvalis-texture` versão 1.
Normalização estrita: seed uint32; preset 16/32/64/128/256; intensidade e granulação
0..100; tamanho do detalhe 1..32; geometria material/faixas/anéis quadrados/losango;
cobertura 0..100 somente para folhas (100 nos demais). Valores fracionários,
NaN, chaves inesperadas e paletas incompatíveis com alpha são recusados.

PRNG uint32: `state = (imul(state, 1664525) + 1013904223) >>> 0`, seed inicial
exata, inclusive zero. Uma amostra por pixel em ordem de linhas, mesmo nos vazios.
Campos de coordenadas usam mistura inteira; nenhuma fonte Math.random, GPU,
trigonometria ou tempo participa dos pixels. Versão nova exigirá outro contrato.

A paleta é ordenada, normalizada em RGBA8 e congelada na receita. Vazia escolhe
quatro cores próprias do material; não há quantização posterior. A intensidade
controla contraste; granulação mistura o campo material e grão; detalhe controla
escala espacial. Folhas ordenam distância e ruído com desempate por índice: os
primeiros floor(size²×coverage/100) pixels ficam visíveis. Cores transparentes
não contam como cores de preenchimento. Alpha parcial permanece exato em RGBA;
política opaca exige cobertura 100 e paleta opaca, sem correção silenciosa.

Worker inline reutiliza a infraestrutura Vite. Cancelar termina o worker;
sequência e identidade descartam mensagens antigas. Preview separado e seleção
salva do documento/projeto invalidam aplicação após edição ou mudança de perfil.
Aplicação valida limites, clona o documento em bytes nativos e faz um único
setPiskel/snapshot, com seleção inicial correta. Nova camada afeta só o frame
selecionado; substituição limita-se ao quadrado/posição escolhidos. Não redimensiona
implicitamente nem remove camadas/frames fora da área.

Receitas/proveniência opcionais em `piskel.proceduralRecipes`: ID, receita, hash
SHA-256 do RGBA gerado e destino histórico. Até 128 registros e 64 milhões de amostras camada/frame/pixel, compatíveis com os limites da biblioteca; formatos antigos
sem campo abrem com lista vazia. `.piskel`, histórico, resize e revisões/backups
preservam os registros. Posições descrevem a aplicação original; regenerar abre
uma prévia e exige nova ação de aplicar, sem sobrescrever edições subsequentes.
Algoritmo/schema desconhecido é metadata inerte preservada com a imagem salva,
e sua regeneração é recusada explicitamente. Nenhuma dependência nova.

Fora do escopo: IA, nuvem, voxel, desktop e publicação. A revisão técnica das
texturas não constitui aprovação artística ou de release.
