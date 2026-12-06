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
