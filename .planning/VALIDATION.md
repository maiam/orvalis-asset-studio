# Estratégia de verificação por fases

## Regressão contínua

- Instalação pelo lockfile em checkout limpo com Node 22; lint, TypeScript,
  padrões proibidos, spec-check, auditoria e build. Falhas devem propagar.
- CI conserva unitários/integração Linux/macOS e visual no container fixado.
  Aumentar contagens conforme surgirem cenários; não fixar números antigos como teto.
- Preservar testes reais de 16x16, pixels, alpha, camadas, frames, importação,
  PNG/spritesheet, undo/redo e reabertura. Não trocar asserções de dados por
  simples presença de controles ou mensagens.
- Referências visuais só mudam por diferença intencional revisada: gerar no mesmo
  container, inspecionar mapas antes/depois, manter tolerância zero e três repetições
  sem retries no projeto visual. Capturas locais não substituem referência da CI.

## Evidência adicional exigida

| Fases | Cenários materiais | Tipo de prova |
|---|---|---|
| 01 | Timeline horizontal, acesso, foco, idioma e resize | Navegador real, exportação RGBA e storyboard revisado |
| 02 | Migração, quota, transação, revisão e conflito em duas abas | IndexedDB real em perfil de teste; fixtures e falhas injetadas |
| 03 | Presets, alpha, simetria, paleta e nearest neighbor | Decodificar PNG e comparar cada amostra RGBA com fixture |
| 04 | PRNG/receita, cancelamento, undo e fluxo do MVP | Vetores determinísticos, hashes de RGBA entre sistemas e jornada integrada |
| 05 | Faces, UV, atualização e perda de contexto | WebGL real, inspeção de orientação e medições de recursos |
| 06 | Contrato, lotes, falha intermediária e histórico | Consumidor da fachada sem mouse/teclado; rollback e exportação |
| 07 | Propostas, revisão concorrente, recusa e provedor | Adaptador simulado para falhas + ensaio real autorizado |
| 08 | Pivôs, tempos, partes, rasterização e UV | Consumidor independente do manifesto + reprodução e comparação de frames |
| 09 | Conflito, retry e destino externo | Falhas simuladas + Drive/GitHub reais em destinos de teste autorizados |
| 10 | Abrir, salvar, exportar, recuperar e atualizar | Aplicativo empacotado real em Apple Silicon, incluindo uso sem rede |
| 11 | Jornadas completas, formatos e recuperação | Matriz suportada, revisão humana e ensaio de rollback do candidato |

## Como registrar uma fase

O VERIFICATION.md de cada fase deve conter, para cada requisito:

| Requisito | Commit/ambiente | Cenário ou comando | Resultado | Evidência | Limite/pendência |
|---|---|---|---|---|---|
| Fxx-yy | Preencher após execução | Procedimento reproduzível | PASS/FAIL/PENDENTE | Log/artefato/execução | O que ainda não foi verificado |

Uma falha corrigida continua no histórico, com causa e repetição pertinente.
PENDENTE não vira PASS por existir implementação, mock ou configuração de CI.
Distinguir execução automática, integração real e aceitação humana.

## Dados, desempenho e publicação

Usar perfis/bancos/pastas de teste e cópias de arquivos; nunca limpar biblioteca
real para ensaiar migração ou recuperação. Manter fixtures antigas versionadas.
Medir desempenho com ambiente e dimensões/camadas/frames anotados; definir limites
suportados com resultados, evitando números de desempenho inventados no plano.

Critérios técnicos concluídos permitem avançar no desenvolvimento; não publicam
pacotes/releases nem aprovam arte ou destinos externos. Versões no roadmap são
alvos. Releases exigem evidência correspondente, artefato identificado e decisão
separada de publicação, preservando as proteções estabelecidas na Fase 00.
