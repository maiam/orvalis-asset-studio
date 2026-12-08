# Sprite Browser — plano GSD independente

Estado: SB-00 iniciado em 2026-12-07. Não altera a numeração ou o estado das fases 00–11. Nenhuma integração remota ou redistribuição autorizada por este plano.

## SB-00 — viabilidade
Fonte candidata: https://huggingface.co/datasets/Angais/pixel-art-atlas-1.4m . Confirmar revisão imutável, schema Parquet, splits, licença declarada e direitos de terceiros/termos do gerador antes de distribuir. CC0 declarada não comprova direitos de cada imagem. Não publicar imagens no Git.

Critérios de saída: (1) registrar revisão e schema reais; (2) ler 100 registros de amostra determinística, registrar dimensões, alpha e hashes RGBA, erros e latência; (3) verificar unicidade global de row_id ou adotar chave composta revisão/split/shard/linha; (4) demonstrar recuperação individual e paginação; (5) registrar decisão de licença e custo antes de SB-01. Nenhum resultado de execução é presumido. A prova técnica de 100 sprites está registrada em [VERIFICATION.md](VERIFICATION.md); a liberação para uso comercial e redistribuição segue pendente.

## Pipeline local de arte original

[Pipeline de produção](ORIGINALS.md): o Atlas entra apenas como inventário de temas, não como fornecedor de imagens. O lote piloto foi produzido e validado localmente. A linha remota SB-01 a SB-06 não é liberada por esta decisão.

## Contrato candidato
Provider search(query, filters, cursor, limit) retorna itens e cursor opaco; getSprite(id) retorna bytes PNG e metadados; limites, cancelamento, timeout e erros explícitos. Metadados: provider, dataset, revision, split, shard, row, sourceId, caption, subject, width, height, license, sourceUrl, digest. Não inventar campos ausentes. Cache separado da biblioteca. Importação explícita, sem substituir documento sujo; preservar pixels e origem. Sem publicação automática.

## Fases posteriores (exigem autorização)
- SB-01: indexador Parquet e serviço de catálogo; medir busca, paginação e custo antes de escolher backend.
- SB-02: painel TypeScript no StudioShell, filtros, miniaturas sob demanda, i18n e acessibilidade.
- SB-03: integração EditorBridge/importDocument, PNG nativo, confirmação de substituição.
- SB-04: LibraryRepository/Schema, proveniência genérica, migração compatível e backup; TinyTownSource é específico e não deve ser reutilizado como tipo genérico.
- SB-05: seleção múltipla, deduplicação, ZIP e exportação.
- SB-06: regressões, desempenho, offline, mobile e quatro checks obrigatórios.

## Evidência e retomada
Auditoria por leitura: LibraryPanel, Repository, EditorBridge, TinyTownSource, TinyTownTiles, StudioShell, CommandApi e planejamento existente. A prova real em revisão fixada foi executada e registrada em [VERIFICATION.md](VERIFICATION.md). Próxima decisão: confirmar os direitos de uso ou selecionar uma fonte alternativa com proveniência clara, antes de SB-01. Seguir AGENTS.md e DELIVERY.md; branch própria, PR, quatro checks verdes, merge commit sem bypass. Não iniciar SB-01 antes da aceitação de SB-00.
