# Verificação — Fase 08

## 08.01a — Direção, duração, pivô e captura nativa

Base `a5cf6a2cdc406189f5d93ec1eff34e171dfd40c1`, escopo local da Fase 07
publicado com todos os checks e cinco jornadas online. F07-04 externo
permanece adiado; nenhuma chamada a provedor.

- 242 unitários em 47 arquivos, em Chromium local. Os quatro novos cenários
  verificam dois ciclos em direções distintas, duração e pivô por passo,
  loop e última pose, remapeamento explícito/remoção, entradas inválidas,
  compatibilidade com ausência de ciclos e pixels nativos num snapshot que
  não muda com edições posteriores.
- Lint/TypeScript (oito avisos herdados), build, 324 claims e diff check
  passaram. CI oficial deve passar na PR.
- F08-01 ainda parcialmente verificado: não há timeline/persistência de
  ciclos nem preview ativado na interface. F08-02 a F08-04 continuam
  pendentes. Sem mudança de formato .piskel, release ou deploy manual.

## 08.01b — Ciclos no editor, timeline e biblioteca

Base técnica `ca41e693d529593bec9b19c0eb2adfcd7e3fb82a` (conteúdo 08.01a).
- 244 testes unitários em 48 arquivos: os novos verificam identidade do
  quadro original após duplicação, inserção, reordenação e remoção, ida/volta
  dos metadados no documento, extensão por comando, importação mesclada e
  transformação de pivôs por tamanho e recorte.
- 23 testes Playwright passaram no build estático, incluindo fluxo novo de
  dois ciclos com direções/durações/pivôs distintos, preview, desfazer/refazer,
  salvar na biblioteca, recarregar e reabrir, além dos fluxos de salvamento,
  exportação e demonstração de IA local.
- Lint/TypeScript, build, 324 claims e diff check passaram. A PR exige os
  quatro checks oficiais. F08-01 verificado localmente na interface opt-in;
  F08-02 a F08-04 continuam pendentes. Sem rig, UV ou manifesto novo.
