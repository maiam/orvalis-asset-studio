# Fase 02 — Biblioteca local de assets

Versão alvo: 0.3.0 (não publicada). Incrementos 02.01–02.06 implementados e
verificados em 2026-11-30; ver SCHEMA.md e VERIFICATION.md.
Entrada: Fase 01 tecnicamente verificada. Saída: todos os critérios abaixo com evidência real.

## Objetivo e entrega

Organizar projetos Orvalis, MundoBlocos e projetos livres, com assets locais
versionados. Cada asset tem ID estável, categoria, dimensões, paleta, versão,
arquivo editável, PNG derivado e estado de aprovação.

## Incrementos executáveis

02.01. Definir esquema versionado e repositório local sobre IndexedDB, isolado do banco legado; criar fixtures e estratégia de migração antes de escrever dados reais.

02.02. Implementar criar projeto, importar, listar, pesquisar, filtrar, renomear, duplicar e abrir assets no editor existente.

02.03. Salvar documento e metadados em transação, gerar miniatura/PNG e revisões sem sobrescrever a última versão íntegra.

02.04. Adicionar estado rascunho/em revisão/aprovado; edição de asset aprovado cria revisão rascunho e mantém a aprovação vinculada à revisão anterior.

02.05. Oferecer exportar/importar backup portátil de projeto com manifesto, documentos e arquivos; tratar colisões e schema desconhecido explicitamente.

02.06. Testar falta de espaço, fechamento durante gravação, duas abas e migrações; preservar .piskel e dados legados.

## Interfaces existentes a reaproveitar

- `src/js/database/PiskelDatabase.ts`
- `src/js/service/storage/IndexedDbStorageService.ts`
- `src/js/service/storage/StorageService.ts`
- `src/js/controller/dialogs/BrowseLocalController.ts`
- `src/js/utils/serialization/Serializer.ts`
- `src/js/utils/serialization/Deserializer.ts`
- `src/js/service/BackupService.ts`

Contratos implementados em src/js/studio/library: Schema, Repository, EditorBridge
e LibraryPanel; armazenamento legado preservado e formatos de documento reutilizados.

## Critérios observáveis

- **F02-01 — Identidade e isolamento:** Dois projetos com assets de mesmo nome coexistem; renomear não muda IDs e duplicar cria ID novo sem compartilhar revisões mutáveis.
- **F02-02 — Operações completas:** Importar PNG/.piskel, localizar por nome/categoria, abrir, editar, renomear, duplicar e salvar preserva metadados, pixels, alpha, camadas e frames após recarregar.
- **F02-03 — Revisões e aprovação:** Salvar uma edição cria revisão recuperável. Aprovar uma revisão e editar novamente não aprova a nova versão automaticamente.
- **F02-04 — Falhas e concorrência:** Falha simulada de quota/transação mantém a versão anterior legível; gravação concorrente é detectada e não sobrescreve silenciosamente.
- **F02-05 — Backup e migração:** Exportar projeto, limpar um banco de teste e restaurar reproduz IDs/revisões/pixels; dados legados continuam abrindo. Schema futuro é recusado sem alterar o banco.

## Verificação

Integrações com IndexedDB real em perfil temporário; fixtures de schemas e
projetos antigos; falhas injetadas de transação/quota e duas abas. Comparar hashes
de RGBA e metadados após restauração. Não apagar dados reais para testar.

IndexedDB é armazenamento local da origem do navegador, não uma pasta do Mac
nem backup garantido. Comunicar isso na interface e disponibilizar backup portátil.
Escolher migrações reversíveis por cópia e impedir atualizações perdidas.

## Fora do escopo

Sem Drive, GitHub remoto, sincronização ou aprovação automática. Não substituir
o formato .piskel; envolver o documento existente em manifesto próprio.

## Evidência e retomada

Antes de marcar a fase concluída, criar VERIFICATION.md nesta pasta com commit,
ambiente, critério, comando/cenário, resultado, evidência e pendências. Registrar
falhas e correções; revisão visual e publicação não são inferidas de CI verde.
Após cada incremento, atualizar STATE.md com a próxima ação concreta.
