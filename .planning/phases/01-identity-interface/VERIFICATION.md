# Fase 01 — verificação técnica concluída

Interface implementada na branch gsd/01-identity-interface e aprovada tecnicamente
pelos critérios abaixo em 2026-11-30. Código executado pela CI:
0965521b17ef10e6cc9d28fc76551a4ee822f8f8. Fechamento documental posterior não altera
o código verificado. Integração por fast-forward preserva todos os commits.
Sem alteração no modelo Piskel/Layer/Frame, no lockfile ou na publicação automática.

## Escopo e critérios

| Critério | Cenário e evidência local | Situação |
|---|---|---|
| F01-01 | studio/test-studio-shell: pt-BR padrão, idioma persistente, créditos; catálogo com fallback | PASS local e CI |
| F01-02 | foundation/test-baseline-16 e regressões; exportação/reabertura e RGBA | PASS na matriz final |
| F01-03 | 20 frames, seleção alcançável, reordenação e pixel vermelho preservado; suítes frames/ | PASS local e CI |
| F01-04 | Ações acessíveis em 1280x720, 1920x1080, 800x600 e 1280x450; Tab/Escape/foco | PASS local e CI |
| F01-05 | Idioma, painéis e resize preservam PNG, dirty flag, índice e camadas | PASS local e CI |

Unitários: 126 PASS (121 anteriores + 5 de fronteira de tradução/templating).
Dez cenários de interface passaram localmente, incluindo importação PNG real da
lateral em português. A revisão técnica não equivale à aprovação artística do usuário.

## Correções e decisões verificadas

- Layout usa a área real do painel de desenho; a timeline mudou sortable, scroll
  e indicadores para o eixo horizontal. Teclas existentes foram preservadas.
- Tradução anota textos controlados antes de inserir valores do usuário. Campos,
  nomes e conteúdo importado não são chaves de tradução. Aspas são escapadas
  corretamente em atributos. Slots de template preservam maiúsculas e fragmentos
  checked; fixtures protegem estes casos.
- Diálogos fecham sem DOM antigo pendente, restauram foco e capturam Escape
  mesmo quando uma etapa remove o botão focado. Controles novos não substituem
  os serviços existentes de importação/armazenamento.
- Testes numéricos e de canvas mantêm o desenho de referência de 795x670,
  ajustando a janela ao novo chrome. Exigências de pixels/zoom foram mantidas.
- Capturas antigas do canvas incluíam parte da gaveta. As novas capturas usam
  stylesheet de screenshot para ocultar somente a sobreposição; o projeto visual
  continua verificando a gaveta completa. Referências finais revisadas; a primeira proposta
  ainda incluía a sobreposição e foi rejeitada.
- Primeira comparação visual repetida no container teve variações de gradiente
  (417 pixels) e cantos inválidos (4 pixels percebidos). Renderização visual em
  software e cantos de validação nítidos foram ensaiados em 60 execuções locais,
  todas PASS. Tolerância visual permanece zero; sem retries.

## Estabilidade de captura e referências

As propostas são geradas no container Playwright 1.61.1-noble, revisadas antes da
aceitação e nunca aplicadas por push automático. Rodadas rejeitadas:

- 46334480655: gradiente Spectrum e cantos inválidos.
- 46334982041: execução verde, mas proposta de canvas rejeitada na inspeção:
  opção style ignorada pelo matcher. Corrigida para stylePath.
- 46450189122: cantos arredondados e thumb nativo com variação mínima.
- 46452029654: 240/243; Spectrum ainda com variação de 417 pixels RGB ±1.
- 46453560874: 241/243; gradiente corrigido, mas captura da timeline podia
  ocorrer antes da última seleção ser renderizada. Espera observa DOM real;
  só isso não bastou localmente (10 falhas/60). A fixture agora seleciona o
  quadro central antes de rolar, mantendo a seleção dentro da janela-alvo
  mesmo após notificações de layout. Sessenta execuções locais passaram.
- 46454911252: a espera de seleção isolada também falhou em 2/243 no container;
  proposta descartada. O ajuste final inclui seleção central na fixture.

Os controles ficaram retos e os tracks/thumbs relevantes têm estilo explícito.
As rampas HSV originais são strips PNG calculados; build verifica reprodução.
Seleção de cores passou em sete testes locais; capturas do seletor passaram
40 vezes sem retry. Não há máscara sobre o seletor nem tolerância visual extra.

Canvas final proposto no run 46452655602: 19 testes + 57 repetições PASS.
Nove imagens 795x670 revistas; zero pixels alterados antes de x=736, onde começa
a sobreposição antiga. Controles foram removidos da captura, não do produto.
Ver evidence/canvas-final-review.json. A tolerância de integração existente foi
preservada. O projeto visual verifica controles e gavetas separadamente.

## Referências aceitas e matriz final

Proposta visual 46455527986 (c62c9556): 81 cenários + 243 repetições PASS,
sem retries. Noventa e duas capturas revisadas: 88 alteradas, duas idênticas e
as duas novas de shell. Ver evidence/VISUAL-REVIEW.md e mapas JSON.
Referências aceitas no commit 0965521b17ef10e6cc9d28fc76551a4ee822f8f8.

Matriz final concluída com sucesso:
https://github.com/maiam/orvalis-asset-studio/actions/runs/46456845541
Código 0965521b17ef10e6cc9d28fc76551a4ee822f8f8, Node 22, lockfile preservado,
Linux ubuntu-26.04, macos-latest e container Playwright 1.61.1-noble.

## Resultados finais

| Verificação | Resultado | Evidência |
|---|---|---|
| Instalação limpa npm ci, Node 22 | PASS nos jobs | final-*-ci.log |
| Biome, TypeScript, padrões proibidos | PASS; oito avisos herdados | final-lint-ci.log |
| Ícones e derivados originais | 132 arquivos reproduzidos, PASS | final-lint-ci.log |
| Spec-check | 324 claims, zero sem teste | final-lint-ci.log |
| npm audit | zero vulnerabilidades | final-lint-ci.log |
| Build e exclusão de recursos antigos | PASS | final-lint-ci.log |
| Unitários Linux / macOS | 126 / 126 PASS | final-linux-ci.log; final-macos-ci.log |
| Integração Chromium Linux / macOS | 800 / 800 PASS | final-linux-ci.log; final-macos-ci.log |
| Visual no container fixado | 243 PASS (81 × 3), zero retries | final-visual-ci.log |
| Revisão das referências | 92 UI + 9 canvas aceitas | VISUAL-REVIEW.md; mapas JSON |

Nenhum teste flaky foi reportado na matriz final. As dez integrações novas de
studio cobrem idioma, foco, reabertura, importação PNG real, 20 quadros e quatro
janelas (1280x720, 1920x1080, 800x600, 1280x450). Os 790 cenários anteriores
continuam presentes; cenário foundation 16x16 e suítes de importar, exportar,
camadas, armazenamento e atalhos validam preservação funcional e pixels.

## Limites e próxima fase

F01-01 a F01-05 verificados tecnicamente. Revisão visual por inspeção das capturas
não presume aprovação artística do usuário. Testes de navegador usam Chromium;
não se declara certificação de outros navegadores ou auditoria WCAG completa.
Fase 02 continua planejada e não iniciada. Próxima ação do roteiro: incremento
02.01 e contratos de identidade/persistência descritos no plano próprio.
Nenhuma tag, pacote, publicação automática ou release aprovado/publicado.
LICENSE, avisos e package-lock não mudaram; visibilidade pública preservada.
