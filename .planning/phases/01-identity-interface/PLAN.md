# Fase 01 — Identidade e interface

Versão alvo: 0.2.0 (não publicada). Incrementos 01.01–01.07 implementados e
verificados tecnicamente em 2026-11-30; ver VERIFICATION.md.
Entrada: Fase 00 tecnicamente verificada. Saída: todos os critérios abaixo com evidência real.

## Objetivo e entrega

Reorganizar o editor existente em uma interface Orvalis, com português brasileiro
como idioma inicial, tema escuro, ferramentas à esquerda, canvas central,
propriedades à direita e linha do tempo inferior. A área lateral dará acesso aos arquivos locais já disponíveis e à importação;
a organização em projetos será entregue na Fase 02. Não apresentar ações sem efeito.

## Incrementos executáveis

01.01. Mapear cada controle existente e seu novo destino; preservar atalhos e acesso a importar, salvar, exportar, preferências e ajuda.

01.02. Definir cores, espaçamentos, tipografia, estados de foco e componentes reutilizáveis; usar os ícones originais v01.

01.03. Criar a estrutura da interface reaproveitando os controladores atuais; manter os pontos de montagem e eventos estáveis.

01.04. Adaptar a lista de frames à orientação horizontal: seleção, criação, duplicação, exclusão, visibilidade, arrastar, rolagem e ajuste da área de desenho.

01.05. Introduzir catálogo de textos pt-BR/en, preferência de idioma e fallback; traduzir rótulos, dicas, diálogos, estados vazios e mensagens acessíveis.

01.06. Revisar navegação por teclado, foco ao abrir/fechar diálogos e acesso aos controles em janelas menores; manter o arquivo aberto intacto.

01.07. Executar regressão funcional e revisar novos snapshots no container fixado; registrar diferenças intencionais e evidências.

## Interfaces existentes a reaproveitar

- `src/index.html`
- `src/templates/frames-list.html`
- `src/css/layout.css`
- `src/css/frames-list.css`
- `src/js/main.ts`
- `src/js/controller/FramesListController.ts`
- `src/js/controller/DrawingController.ts`
- `src/js/controller/HeaderController.ts`
- `src/js/controller/settings/SettingsController.ts`
- `src/js/Events.ts`

Os contratos adicionais descritos no plano são propostas, não módulos já implementados.

## Critérios observáveis

- **F01-01 — Identidade, tema e idioma:** Abrir o editor mostra Orvalis Asset Studio em pt-BR e tema escuro. Trocar para inglês e recarregar mantém a preferência; chaves ausentes usam fallback legível. Créditos Piskel continuam acessíveis.
- **F01-02 — Acesso aos fluxos:** Criar 16x16, desenhar, usar alpha, camadas, frames, undo/redo, importar PNG, exportar PNG/spritesheet e reabrir .piskel pelo novo layout funciona sem perda de pixels.
- **F01-03 — Linha do tempo:** Com 20 frames, selecionar, duplicar, reordenar por ponteiro, navegar e excluir funciona; o selecionado permanece alcançável e a ordem exportada corresponde à ordem exibida.
- **F01-04 — Janelas e foco:** Em 1280x720 e 1920x1080 todos os painéis são utilizáveis; em 800x600 e 1280x450 os controles essenciais continuam alcançáveis por recolhimento/rolagem, sem sobreposição que impeça editar. Tab, Escape e retorno de foco funcionam nos fluxos principais.
- **F01-05 — Preservação do documento:** Trocar idioma, redimensionar a janela e recolher painéis preserva pixels, seleção, camadas, frames e estado de alteração não salva.

## Verificação

Reutilizar o cenário 16x16 e as suítes editor/, frames/, layers/, import/,
export/, save-and-storage/ e keyboard-shortcuts/. Acrescentar cenários de idioma,
foco e timeline horizontal. Comparar pixels exportados, não apenas texto da UI.
Rodar a matriz completa antes do fechamento. Atualizar somente referências de
mudanças intencionais revisadas, mantendo tolerância zero e três repetições.

Na entrada da fase, o controlador usava axis="y", scrollTop e offsetHeight; o canvas
calcula zoom a partir da área disponível. Tratar essas dependências no mesmo
incremento do layout, sem reescrever o modelo de pixels. A tradução também pode
aumentar larguras; testar português com textos completos.

## Fora do escopo

Biblioteca funcional, novo formato de arquivo, presets próprios e geração
procedural pertencem às fases seguintes. Não reescrever Piskel/Layer/Frame nem
alterar dados salvos nesta fase.

## Evidência e retomada

Antes de marcar a fase concluída, criar VERIFICATION.md nesta pasta com commit,
ambiente, critério, comando/cenário, resultado, evidência e pendências. Registrar
falhas e correções; revisão visual e publicação não são inferidas de CI verde.
Após cada incremento, atualizar STATE.md com a próxima ação concreta.
