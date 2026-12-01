# Plano completo — Orvalis Asset Studio

Plano de evolução a partir da Fase 00 verificada. O usuário autorizou avançar no
planejamento completo nesta conversa. Este documento detalha o roteiro aprovado;
não declara funcionalidades futuras implementadas nem aprova releases.

## Base e objetivo

Produto independente baseado no Piskel, para produzir assets do Orvalis,
MundoBlocos e outros jogos. Reaproveitar edição, renderização, história e
serialização existentes. Tema escuro, português brasileiro inicial e opção em
inglês. Preservar licença, créditos, compatibilidade com .piskel e edição local.

A Fase 00 tem fechamento técnico em [CLOSURE.md](phases/00-foundation/CLOSURE.md).
Código de referência: 3c72438ce5918257f7386c01921724efd5972b11, CI 46328702422:
121 unitários + 790 integrações por sistema (Linux/macOS), 237 execuções visuais,
sem falhas reportadas. O build usa ícones originais; referências históricas com
proveniência incompleta ficam fora do produto. Não há release aprovado/publicado.

O escopo original foi recuperado da conversa “Análise do Piskel”, ID
6b0ca3fa-f94c-83e9-a81f-6a991ea7d429, mensagem de planejamento
298f8cf4-4197-47ff-82c3-4570de2851e6. Este plano traduz os conceitos em entregas
observáveis e explicita recortes onde a proposta era ampla.

## Sequência, entregas e critérios de saída

| Fase | Versão alvo | Entrega utilizável | Prova de saída |
|---|---|---|---|
| 00 | 0.1.0 | Fundação, auditoria, histórico e CI | Fechamento técnico registrado; release separado |
| 01 | 0.2.0 | Identidade, idiomas, painéis e timeline | Funções essenciais acessíveis e pixels preservados no novo layout |
| 02 | 0.3.0 | Projetos/biblioteca local e revisões | Importar, localizar, editar, duplicar, salvar e restaurar backup sem perda |
| 03 | 0.4.0 | Presets, paletas, simetria e validação | Exportação nativa e nearest neighbor comprovados por RGBA |
| 04 | 0.5.0 | Seis geradores determinísticos; MVP integrado | Receita repetível e jornada local completa até PNG/backup |
| 05 | 0.6.0 | Preview voxel com seis faces | Mapeamento correto e atualização do canvas para a face associada |
| 06 | 0.7.0 | API interna transacional | Criar, editar, validar, salvar e exportar sem simular mouse/teclado |
| 07 | 0.8.0 | IA artística, de precisão e análise | Proposta revisável, integração real e aplicação reversível |
| 08 | 0.9.0 | Ciclos, partes/rig 2D, UV de cubo e exportação | Reconstituir animação por spritesheet+manifesto documentado |
| 09 | 0.10.0 | Adaptadores Drive/GitHub | Publicação em destino de teste com conflitos e histórico preservados |
| 10 | 0.11.0 | App macOS Apple Silicon | Uso real empacotado sem servidor manual; distribuição testada à parte |
| 11 | 1.0.0 | Candidato estável e documentação | Requisitos cobertos, recuperação/rollback e aceitação registrada |

A execução permanece sequencial: 00 → 01 → … → 11. Planejar uma fase futura
não a inicia. Cada implementação entra apenas depois da verificação técnica da
fase anterior. Tags/publicações são decisões separadas; não são produzidas
automaticamente ao concluir uma fase.

Os onze [planos por fase](ROADMAP.md) contêm objetivo, incrementos, interfaces
existentes, critérios, verificação, riscos e limites. Há 46 requisitos detalhados,
além dos seis F00. A [matriz de rastreabilidade](TRACEABILITY.md) liga cada grupo
ao plano e à evidência exigida.

## Marcos de produto

1. **Editor próprio — Fase 01:** interface organizada, idioma e funções atuais
   preservadas. Não apresentar ferramentas futuras como se já funcionassem.
2. **MVP produtivo — Fase 04:** criar projeto local, importar ou gerar textura,
   editar na resolução nativa, validar, salvar revisão, revisar, exportar PNG e
   levar backup para outra instalação. IA, 3D e nuvem não condicionam esse uso.
3. **Produção assistida — Fase 08:** preview voxel, API, IA opcional e animações
   com formatos documentados. Rig inicial é 2D; UV inicial atende cubos.
4. **Distribuição — Fases 09–11:** destinos externos explícitos, aplicativo
   empacotado, recuperação, documentação e candidato validado antes do lançamento.

## Contratos que atravessam as fases

- O documento Piskel/Layer/Frame continua sendo fonte dos pixels e da animação.
  Dados novos ficam em manifesto/metadados versionados, preservando arquivos antigos.
- A biblioteca identifica projeto, asset e revisão por IDs estáveis. PNG é derivado;
  editável, receita e metadados permanecem recuperáveis. Edição de revisão aprovada
  cria novo rascunho, sem transferir aprovação automaticamente.
- Alterações do editor, procedural e API passam por operações de histórico comuns.
  Preview não muda o documento; aceitar uma operação composta permite undo/redo
  coerente. Definir atomicidade entre documento, histórico e persistência.
- Receitas incluem algoritmo, versão, seed e parâmetros normalizados. Determinismo
  é igualdade de RGBA; PNG comprimido/build com timestamps não é prova equivalente.
- Adaptadores 3D, IA, integrações e desktop ficam fora do núcleo de pixels.
  Falha ou indisponibilidade de um adaptador não bloqueia editar/salvar localmente.
- Formatos novos têm schemaVersion, validação, fixtures de migração e comportamento
  para versões desconhecidas antes de serem gravados em bibliotecas reais.

Ver a proposta arquitetural em [ARCHITECTURE.md](ARCHITECTURE.md). Esses contratos
são metas de implementação; não são APIs públicas existentes do Piskel.

## Forma de executar cada fase

1. Conferir STATE, plano, diff e remoto; preservar alterações do usuário.
2. Refinar somente decisões que afetem o incremento atual. Fazer ADR/prova técnica
   nas fases com renderizador, provedor, formatos complexos ou shell desktop.
3. Implementar incrementos pequenos, usando os serviços existentes. Adicionar
   testes para comportamento novo, migração e falhas materiais; não duplicar testes
   apenas para espelhar a implementação.
4. Rodar verificações pertinentes ao incremento; ao fechar a fase, rodar a matriz
   requerida e suas jornadas. Registrar falhas/correções e limites reais.
5. Preencher VERIFICATION da fase, revisar diff e atualizar STATE com próxima ação.
   Commit/push preservam histórico e visibilidade pública. Publicação externa fica
   fora do simples commit de código/documentação.

## Estratégia de verificação

A estratégia completa está em [VALIDATION.md](VALIDATION.md). A evidência registra
commit, ambiente, cenário, resultado e artefato. CI verde não substitui teste de
integração real, revisão artística humana ou validação do app empacotado.

Os cenários essenciais atuais são barreira de regressão contínua. Migração de
layout pode mudar seletores/posições, mas não enfraquecer as verificações de pixels,
ordem de frames, armazenamento ou exportação para fazer testes passarem.

## Decisões futuras e riscos

- Banco local tem quota e pode ser removido pelo navegador: backup portátil e
  recuperação entram na Fase 02, antes de confiar projetos ao novo catálogo.
- API transacional só chega à Fase 06; as fases anteriores devem preservar pontos
  de extensão sem implementar antecipadamente um sistema genérico de comandos.
- Renderizador 3D, provedor de IA e shell desktop serão escolhidos por ADR e prova
  técnica quando seus requisitos concretos estiverem presentes. Não congelar hoje
  versões de dependências que só serão usadas em fases futuras.
- Cutout, rigging e UV são recortados em entregas iniciais executáveis na Fase 08.
  Malhas/rigging 3D completos exigem novo escopo, não ficam implícitos no v0.9.0.
- Credenciais e destinos de teste serão necessários nas fases de integração real.
  Sua ausência vira pendência verificável naquela fase, sem bloquear o MVP local.
- Não há datas ou estimativas de prazo sem medir os primeiros incrementos. Reavaliar
  esforço e riscos após cada fase, preservando os critérios de saída.

## Próxima ação concreta

Fases 01, 02 e 03 implementadas e verificadas; ver os respectivos VERIFICATION.md
e CIs 46456845541, 46484869154 e 46497605766.
Fase 04 implementada e verificada na CI 46549053739; ver o VERIFICATION.md da fase.
Fase 05 verificada tecnicamente na CI 46643669852; ver VERIFICATION.md da fase.
Próxima ação: checks do fechamento documental e merge da PR #4. Fases 06–11
continuam planejadas, sem implementação; exigem autorização própria.
