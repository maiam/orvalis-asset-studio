# Requisitos

- F00-01: importar histórico completo do Piskel e fixar SHA upstream.
- F00-02: preservar licença e atribuições de terceiros.
- F00-03: instalação reproduzível via lockfile; auditoria de dependências.
- F00-04: lint, build, testes unitários, integração e visuais; falhas devem propagar.
- F00-05: verificar criação 16x16, desenho, camadas, alpha, importação/exportação PNG, frames, spritesheet, undo/redo e reabertura.
- F00-06: CI sem publicação automática; registrar evidências antes de release v0.1.0.
- MVP-01: biblioteca local, presets, paletas, geração procedural determinística e validação.
- POST-01: voxel preview, API, IA, UV, integrações e desktop.

## Requisitos detalhados do plano completo

Os identificadores F00 e os requisitos agregados MVP-01/POST-01 acima permanecem
estáveis. A lista abaixo desdobra o planejamento das fases seguintes. F01-01 a F01-05 estão **verificados tecnicamente** na CI 46456845541 e
F02-01 a F02-05 na CI 46484869154; F03-01 a F03-04 na CI 46497605766. F04-01 a F04-05 estão **verificados tecnicamente** na CI 46549053739. F05-01 a F05-03 estão **verificados tecnicamente** na CI 46643669852; itens F06–F11 continuam **planejados, sem implementação**. Critério de
aceitação, procedimento e dependências estão no PLAN.md da fase correspondente.

- **F01-01 — Identidade, tema e idioma:** Abrir o editor mostra Orvalis Asset Studio em pt-BR e tema escuro. Trocar para inglês e recarregar mantém a preferência; chaves ausentes usam fallback legível. Créditos Piskel continuam acessíveis.
- **F01-02 — Acesso aos fluxos:** Criar 16x16, desenhar, usar alpha, camadas, frames, undo/redo, importar PNG, exportar PNG/spritesheet e reabrir .piskel pelo novo layout funciona sem perda de pixels.
- **F01-03 — Linha do tempo:** Com 20 frames, selecionar, duplicar, reordenar por ponteiro, navegar e excluir funciona; o selecionado permanece alcançável e a ordem exportada corresponde à ordem exibida.
- **F01-04 — Janelas e foco:** Em 1280x720 e 1920x1080 todos os painéis são utilizáveis; em 800x600 e 1280x450 os controles essenciais continuam alcançáveis por recolhimento/rolagem, sem sobreposição que impeça editar. Tab, Escape e retorno de foco funcionam nos fluxos principais.
- **F01-05 — Preservação do documento:** Trocar idioma, redimensionar a janela e recolher painéis preserva pixels, seleção, camadas, frames e estado de alteração não salva.
- **F02-01 — Identidade e isolamento:** Dois projetos com assets de mesmo nome coexistem; renomear não muda IDs e duplicar cria ID novo sem compartilhar revisões mutáveis.
- **F02-02 — Operações completas:** Importar PNG/.piskel, localizar por nome/categoria, abrir, editar, renomear, duplicar e salvar preserva metadados, pixels, alpha, camadas e frames após recarregar.
- **F02-03 — Revisões e aprovação:** Salvar uma edição cria revisão recuperável. Aprovar uma revisão e editar novamente não aprova a nova versão automaticamente.
- **F02-04 — Falhas e concorrência:** Falha simulada de quota/transação mantém a versão anterior legível; gravação concorrente é detectada e não sobrescreve silenciosamente.
- **F02-05 — Backup e migração:** Exportar projeto, limpar um banco de teste e restaurar reproduz IDs/revisões/pixels; dados legados continuam abrindo. Schema futuro é recusado sem alterar o banco.
- **F03-01 — Resolução e RGBA:** Exportar 16x16 produz 256 amostras RGBA, com dimensões, cores e alpha previstos em fixture, sem interpolação.
- **F03-02 — Escala e simetria:** Escalar 16x16 para 32x32 replica cada pixel em bloco 2x2; espelhamento horizontal/vertical bate com coordenadas esperadas e pode ser desfeito.
- **F03-03 — Perfil e paleta:** Trocar projeto carrega sua paleta/perfil; o validador aponta cor fora da paleta, dimensões incorretas e alpha proibido sem modificar o asset.
- **F03-04 — Repetição:** Preview 3x3 atualiza ao desenhar, mas o documento/export continuam com o tamanho original; grade e zoom não alteram pixels.
- **F04-01 — Determinismo:** Mesma receita normalizada, seed e versão de algoritmo produzem exatamente o mesmo RGBA em execuções repetidas em Linux/macOS; comparar RGBA, não bytes comprimidos do PNG.
- **F04-02 — Seis materiais:** Cada um dos seis presets gera nas resoluções suportadas, respeitando paleta e política de alpha; folhas respeitam a máscara/parâmetro de cobertura definido.
- **F04-03 — Aplicação reversível:** Preview/cancelar não altera documento. Aplicar cria um passo de undo; undo/redo restaura todos os pixels e camadas afetados.
- **F04-04 — Receita persistente:** Salvar, reabrir e regenerar receita suportada reproduz RGBA; algoritmo desconhecido mantém a imagem salva e informa que não pode regenerar.
- **F04-05 — MVP integrado:** Criar projeto local, gerar textura 16x16, editar, validar, salvar revisão, exportar PNG e restaurar backup funciona sem serviços externos.
- **F05-01 — Seis faces:** Atribuir seis fixtures assimétricas produz faces e orientação esperadas; salvar/reabrir restaura o mapeamento por ID/revisão.
- **F05-02 — Atualização e nitidez:** Editar pixel atualiza somente a textura associada; zoom mantém texels nítidos, sem alterar RGBA do documento.
- **F05-03 — Resiliência:** Fechar/reabrir preview não acumula texturas; perda de contexto ou WebGL indisponível não interrompe salvar/exportar 2D.
- **F06-01 — Automação completa:** Um script cria asset 16x16, camadas/frames, desenha, aplica receita, valida, exporta PNG e salva na biblioteca sem eventos de mouse/teclado.
- **F06-02 — Validação:** Comando inválido, coordenada fora dos limites ou ID inexistente retorna erro estruturado sem alteração parcial.
- **F06-03 — Lotes e histórico:** Lote concluído corresponde a um passo de undo; falha/cancelamento restaura documento e índices de histórico; undo/redo reproduz o resultado.
- **F06-04 — Contrato público:** Exemplos documentados executam em teste; versão incompatível é rejeitada e capabilities informa comandos disponíveis.
- **F07-01 — Proposta revisável:** Instrução de teste gera proposta sem tocar no documento; rejeitar/cancelar mantém o original e aceitar aplica mudança visível e verificável.
- **F07-02 — Precisão e rollback:** Comandos gerados respeitam esquema, dimensões, paleta e permissões; aceitar um lote permite desfazer/refazer toda a alteração.
- **F07-03 — Concorrência e falha:** Resposta para revisão antiga não sobrescreve edição recente; falta de rede/provedor/credencial informa erro e preserva editor local.
- **F07-04 — Origem e integração real:** Proposta aplicada registra origem, parâmetros e revisão de destino. Além de testes com adaptador simulado, pelo menos um provedor real é validado com uso autorizado e evidência sem segredos.
- **F08-01 — Ciclos e direções:** Criar personagem com dois ciclos, durações e direções definidas; salvar/reabrir e preview respeitam ordem, tempo e pivôs.
- **F08-02 — Partes e articulação:** Montagem de três partes com pivôs/hierarquia pode ser animada e rasterizada em frames; ciclos de parentesco são recusados e undo restaura estado.
- **F08-03 — UV de cubo:** Pintar região UV atualiza face correta do cubo, com orientação e limites conhecidos, sem contaminar faces não selecionadas.
- **F08-04 — Exportação documentada:** Spritesheet+manifesto permitem a um consumidor de teste reconstruir ciclos, duração, posições e pivôs; arquivos antigos continuam abrindo.
- **F09-01 — Plano e aprovação:** Selecionar revisão aprovada e destino produz prévia exata dos arquivos; nenhuma escrita externa ocorre antes da ação de publicar.
- **F09-02 — GitHub sem perda:** Publicar em repositório de teste cria atualização normal em branch selecionada, sem force push; alteração remota concorrente impede sobrescrita e mostra conflito.
- **F09-03 — Drive e histórico:** Enviar e recuperar backup em pasta de teste preserva metadados e RGBA; revisão anterior permanece recuperável segundo a política documentada do adaptador.
- **F09-04 — Falhas e credenciais:** Interrupção pode ser retomada ou revertida sem marcar publicação incompleta como concluída; revogar acesso preserva todos os assets locais.
- **F10-01 — Inicialização real:** Abrir app arm64 no Mac de teste inicia editor sem terminal/servidor manual e sem depender de serviços externos.
- **F10-02 — Arquivos e recuperação:** Abrir .piskel/backup, editar, salvar em novo arquivo, exportar PNG e recuperar após falha preserva pixels, camadas e frames; cancelar diálogo não altera destino anterior.
- **F10-03 — Migração e atualização:** Importar backup web e atualizar entre duas builds de teste mantém biblioteca e preferências; falha de atualização tem procedimento de retorno documentado.
- **F10-04 — Distribuição separada:** Build testada registra arquitetura e sistema. Instalação externa só é considerada validada após ensaio de assinatura/notarização/Gatekeeper; artefato não assinado é identificado como build local.
- **F11-01 — Cobertura e defeitos:** Todos os requisitos obrigatórios têm evidência atual e nenhum defeito crítico conhecido permanece nos fluxos essenciais; itens não implementados são declarados, não marcados PASS.
- **F11-02 — Instalação e migração:** Web e desktop nas versões suportadas passam instalação limpa, backup/restauração, migração e recuperação sem perda em fixtures reais de referência.
- **F11-03 — Candidato reproduzível:** Artefatos do candidato são associados a commit, ambiente, dependências, hashes e resultados; processo de construção é repetível, sem prometer bytes idênticos quando houver timestamps conhecidos.
- **F11-04 — Aceitação e publicação:** Revisão humana e decisão de lançamento ficam registradas; nenhuma publicação ocorre apenas porque testes passaram. Retorno à versão anterior é ensaiado antes de distribuição.
