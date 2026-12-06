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

## 08.05 — Verificação integrada e compatibilidade

Base de produto: `d3902ebc077e196b612d88010b40e66fc1ced45a` (PR #21).
A entrega 08.05 acrescenta evidência e regressões sem alterar o código de
produto, o formato nativo, a Biblioteca, as dependências ou a publicação.

| Critério | Evidência observada |
| --- | --- |
| F08-01 | [PR #16](https://github.com/maiam/orvalis-asset-studio/pull/16): dois ciclos, direções, duração, pivô, reprodução, histórico e reabertura. |
| F08-02 | [PR #18](https://github.com/maiam/orvalis-asset-studio/pull/18) e [PR #19](https://github.com/maiam/orvalis-asset-studio/pull/19): hierarquia, recusa de dependência cíclica, ombro fixo e luva acompanhando o braço; dois quadros gerados sem reescrever o desenho. |
| F08-03 | [PR #20](https://github.com/maiam/orvalis-asset-studio/pull/20): orientação e upload de uma só face; pintura, PNG e fallback 2D validados também no site. |
| F08-04 | [PR #21](https://github.com/maiam/orvalis-asset-studio/pull/21): consumidor independente leu os dois arquivos do ZIP e recompôs RGBA, duração, ordem, pivôs e direções. |

Todos os checks obrigatórios passaram nas PRs de produto citadas. Escopo
demonstrado: modos opt-in, giro discreto, cubo original independente e
manifesto v1. Não é afirmação de integração com motor específico,
interpolação contínua, edição UV de malha ou aprovação de release.

### Matriz do fechamento

- `test-phase-08-compatibility.spec.ts`: cenário real de desenho → pose →
  rasterização → desfazer/refazer → edição dos pixels rasterizados →
  desfazer/refazer → ciclo → .piskel → Biblioteca → ZIP. Compara buffers
  nativos e os dois metadados antes/depois; lê os pixels editados no PNG.
- Abre um arquivo v2 anterior ao recurso (fixture upstream) e dois fixtures
  dos formatos v0/v1, sem criar ciclos ou articulações automaticamente.
- Reexecuta no site os testes direcionados de UV e exportação, além da
  verificação integrada nova. Não muda arquivos ou projetos reais do usuário.

Em 06/12/2026 no Linux/Chromium: build, lint/TypeScript (oito avisos
herdados), spec-check (324 claims) e 257 unitários passaram. Três
integrações de compatibilidade passaram no build local e seis testes
direcionados passaram em produção (build 2026-12-06-07-24), incluindo
legados v0/v1/v2, ciclo exportado e UV com e sem WebGL. A CI oficial da
PR de fechamento continua sendo a última barreira para integrar os testes.
