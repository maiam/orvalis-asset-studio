# Fase 10 — Aplicativo desktop

Versão alvo: 0.11.0. Planejada; implementação não iniciada e condicionada às fases anteriores.
Entrada: Fase 09 tecnicamente verificada. Saída: todos os critérios abaixo com evidência real.

## Objetivo e entrega

Disponibilizar aplicativo para macOS Apple Silicon, com inicialização e
arquivos locais sem iniciar servidor manual. Escolher empacotamento após avaliar
a solução existente e alternativas, sem reescrever o editor.

## Incrementos executáveis

10.01. Prototipar empacotamento existente e comparar NW.js/Electron/Tauri por compatibilidade, ponte nativa, tamanho, manutenção e esforço; registrar ADR com evidência real.

10.02. Definir abrir/salvar/backup por arquivos, permissões e recuperação; importar backup da biblioteca web sem depender de ler seu perfil interno.

10.03. Empacotar app arm64 com recursos locais, diálogos nativos e tratamento de arquivos externos; evitar conteúdo remoto com privilégios nativos.

10.04. Validar inicialização desconectada, edição, exportação, recarga e recuperação após encerramento inesperado.

10.05. Documentar instalação/atualização e requisitos de assinatura/notarização; distribuição externa somente após verificações específicas.

## Interfaces existentes a reaproveitar

- `src/js/service/storage/DesktopStorageService.ts`
- `src/js/service/storage/StorageService.ts`
- `src/js/utils/Environment.ts`
- `scripts/desktop.js`
- `package.json`

Os contratos adicionais descritos no plano são propostas, não módulos já implementados.

## Critérios observáveis

- **F10-01 — Inicialização real:** Abrir app arm64 no Mac de teste inicia editor sem terminal/servidor manual e sem depender de serviços externos.
- **F10-02 — Arquivos e recuperação:** Abrir .piskel/backup, editar, salvar em novo arquivo, exportar PNG e recuperar após falha preserva pixels, camadas e frames; cancelar diálogo não altera destino anterior.
- **F10-03 — Migração e atualização:** Importar backup web e atualizar entre duas builds de teste mantém biblioteca e preferências; falha de atualização tem procedimento de retorno documentado.
- **F10-04 — Distribuição separada:** Build testada registra arquitetura e sistema. Instalação externa só é considerada validada após ensaio de assinatura/notarização/Gatekeeper; artefato não assinado é identificado como build local.

## Verificação

Smoke de aplicativo empacotado real em Apple Silicon, inspeção de arquivos
salvos/exportados e cenário sem rede. Separar testes do browser dos testes da
ponte nativa; não declarar build desktop aprovada com base somente em vite build.

Certificados, conta de desenvolvedor e versão mínima do macOS serão decisões
na entrada da fase. Sem acesso a esses recursos, registrar bloqueio de distribuição,
sem mascarar como teste aprovado.

## Fora do escopo

Sem distribuição Windows/Linux ou mobile como critério desta versão.
Nenhuma tecnologia de shell é escolhida antecipadamente por este plano.

## Evidência e retomada

Antes de marcar a fase concluída, criar VERIFICATION.md nesta pasta com commit,
ambiente, critério, comando/cenário, resultado, evidência e pendências. Registrar
falhas e correções; revisão visual e publicação não são inferidas de CI verde.
Após cada incremento, atualizar STATE.md com a próxima ação concreta.
