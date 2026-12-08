# Fase 09 — Armazenamento e integrações

Versão alvo: 0.10.0. Recorte local 09.01–09.04 e preparação do piloto Drive 09.05a; integrações reais ainda não verificadas.
Entrada: Fase 08 tecnicamente verificada. Saída: todos os critérios abaixo com evidência real.

## Objetivo e entrega

Sincronizar backups e publicar revisões aprovadas em destinos explícitos
Google Drive/GitHub, preservando versões e permitindo resolver conflitos.

## Incrementos executáveis

09.01. Definir adaptadores de destino e autorização, distinguindo backup, sincronização e publicação; selecionar projeto/pasta/repositório e branch explicitamente.

09.02. Implementar comparação por revisão/hash e plano de alterações antes de gravar; recusar revisão remota divergente até resolução.

09.03. Enviar manifesto, editável e derivados de revisão aprovada, com registro de origem/destino e resultado; manter operações retomáveis após falha.

09.04. Integrar autenticação segura e revogação sem afetar biblioteca local; limitar dados enviados ao destino selecionado.

09.05. Validar Drive e GitHub reais em destinos de teste autorizados, incluindo conflito, falha parcial e preservação de versão anterior.

## Interfaces existentes a reaproveitar

- `src/js/service/storage/StorageService.ts`
- `src/js/utils/serialization/Serializer.ts`
- `src/js/service/BackupService.ts`

Os contratos adicionais descritos no plano são propostas, não módulos já implementados.

## Critérios observáveis

- **F09-01 — Plano e aprovação:** Selecionar revisão aprovada e destino produz prévia exata dos arquivos; nenhuma escrita externa ocorre antes da ação de publicar.
- **F09-02 — GitHub sem perda:** Publicar em repositório de teste cria atualização normal em branch selecionada, sem force push; alteração remota concorrente impede sobrescrita e mostra conflito.
- **F09-03 — Drive e histórico:** Enviar e recuperar backup em pasta de teste preserva metadados e RGBA; revisão anterior permanece recuperável segundo a política documentada do adaptador.
- **F09-04 — Falhas e credenciais:** Interrupção pode ser retomada ou revertida sem marcar publicação incompleta como concluída; revogar acesso preserva todos os assets locais.

## Verificação

Adaptadores simulados para falhas/retries idempotentes e conflito; testes
reais separados em destinos explicitamente autorizados. Comparar arquivos e
hashes após download e registrar IDs de revisão, sem armazenar segredos nos logs.

APIs e permissões mudam: verificar documentação na entrada desta fase.
Autorização para desenvolver o adaptador não autoriza enviar dados ou mensagens
a terceiros. Não inferir destino de produção do repositório usado no desenvolvimento.

## Fora do escopo

Sem sincronização irrestrita de pastas, sobrescrita silenciosa ou publicação
automática em jogos. A seleção e confirmação de destino pertencem ao fluxo do usuário.

## Evidência e retomada

Antes de marcar a fase concluída, criar VERIFICATION.md nesta pasta com commit,
ambiente, critério, comando/cenário, resultado, evidência e pendências. Registrar
falhas e correções; revisão visual e publicação não são inferidas de CI verde.
Após cada incremento, atualizar STATE.md com a próxima ação concreta.
