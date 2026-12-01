> Registro histórico das verificações locais, anterior ao fechamento da CI.
> Estado final em [VERIFICATION.md](../VERIFICATION.md).

# Fase 04 — verificação em andamento

Base f23c1cd7; branch feat/phase-04-procedural-engine. Implementação autorizada,
ainda sem fechamento ou aprovação de release. Contrato em CONTRACT.md.

## Evidência local inicial

- Node 22.22.2, macOS arm64 (Apple M2), Chromium/Playwright 1.61.1.
- 180 unitários PASS inicialmente; novas verificações adicionadas posteriormente,
  ainda aguardando repetição. 35 vetores RGBA congelados e três streams uint32
  comparados em browser; aritmética do PRNG também conferida por BigInt.
- Integração inicial: 5/13 PASS e oito falhas. Seis expuseram seleção incorreta da
  camada no redo de snapshot; bytes/camadas estavam preservados. HistoryService
  agora restaura seleção do snapshot e só usa o estado seguinte ao voltar.
  Corrigidos dois problemas nos testes: referência a Events não exposta no global
  e leitura do modelo antes do fim da abertura assíncrona do asset.
- Segunda execução: 13/13 PASS (42,6 s com build); terceira: 15/15 PASS (43,9 s),
  incluindo fechamento e edição durante espera do digest de aplicação.
- Projeto → perfil 16×16 → geração → edição → validação → revisão/aprovação → PNG
  decodificado → backup/restauração funciona sem rede em sessão já carregada.
- Receita conhecida regenera sem tocar no documento; algoritmo futuro em backup
  e .piskel preserva imagem/metadata e recusa regeneração. Worker real, cancelamento,
  mensagens atrasadas, falha recuperável, limites de área e undo/redo exercitados.
- Medição local do motor: seis materiais × cinco tamanhos, aquecimento + dez
  amostras por caso. Maior amostra observada: 16,169 ms; não inclui worker/UI/hash
  e não é SLA. Ambiente, hashes e tempos em evidence/benchmark-local.json.

## Critérios

| Requisito | Estado | Evidência pendente |
|---|---|---|
| F04-01 | Em verificação | Vetores entre Linux/macOS na CI |
| F04-02 | Em verificação | Todos os materiais/presets/políticas e revisão visual |
| F04-03 | Em verificação | Matriz completa e cancelamento antes de escrita |
| F04-04 | Em verificação | Persistência e regressão de documentos antigos |
| F04-05 | Em verificação | Jornada offline na CI e pacote de evidências |

Pendente: concluir alpha parcial no fluxo real, repetir unitários/lint/build,
instalar em checkout limpo, revisar propostas no container fixado e entregar por
PR com os quatro checks obrigatórios. Fase 05 não iniciada. Nenhum pacote/release.

## Verificações adicionais locais

- 184 unitários PASS, incluindo orçamento de pixels antes de alocar, distinção dos
  seis padrões com a mesma paleta e seleção inválida sem mutação. Lint/TypeScript,
  padrões proibidos e 132 derivados PASS, apenas oito avisos herdados. Auditoria 0.
- Dois cenários dirigidos de persistência e alpha parcial PASS (21,8 s com build):
  geração em paleta RGBA, PNG nativo decodificado, reabertura exata da revisão;
  regeneração conhecida comparada pelo hash de cada amostra do preview opaco.
- Nove cenários visuais locais PASS: seis materiais, controles/anéis quadrados,
  receita futura e português em 800×600. Estados desabilitados e geração em curso
  receberam feedback visual explícito durante a revisão. Capturas locais não
  substituem as referências do container fixado.
- Modelo preserva receitas em histórico, resize, .piskel, snapshot e backup. O
  PNG nativo e complemento de bytes da biblioteca mantêm alpha parcial; não se
  ampliou a garantia de precisão para outros pipelines legados de arquivo.

Clone remoto independente em `/tmp/orvalis-phase04-verify-20261130`, código
0bed0da0, Node 22.22.2: `npm ci` PASS (163 pacotes, audit 0) e `npm run build` PASS.
Tentativa anterior de worktree falhou com `mmap failed: Operation canceled` ao
ler o armazenamento local; clone remoto superou a falha sem alterar o repositório
ou arquivos do usuário. Clone permanece sem alterações rastreadas.

Regressão local final dirigida: 30/30 PASS, sem retry (45,9 s incluindo build):
todos os 16 cenários procedurais e 14 cenários herdados de undo/redo, incluindo
capacidade de histórico, resize, abertura/restauração e recarregamento.
Proposta visual do código 0bed0da0:
https://github.com/maiam/orvalis-asset-studio/actions/runs/46547573476

Proposta visual concluída com sucesso: 96 cenários e 288 comparações, zero
retries/tolerância extra. Revisadas 109 imagens: 92 idênticas, oito só com novo
botão lateral e nove novas; sem remoção/resize de referências antigas. Evidências
em evidence/VISUAL-REVIEW.md e visual-comparison.json. Matriz da PR ainda pendente.

## Encerramento documental em clone independente

A leitura local em Documents voltou a travar durante o hook de commit. Os processos próprios foram interrompidos; os nove arquivos documentais foram preservados e recuperados pelo índice Git para o clone independente já verificado. Os hooks normais são executados nesse clone, sem dispensar checks ou alterar produto.
