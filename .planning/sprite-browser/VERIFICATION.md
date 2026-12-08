# SB-00.03 — Prova de viabilidade do Sprite Browser

Data: 2026-12-07. Prova técnica concluída; decisão de licença comercial e redistribuição pendente. Nenhuma arte distribuída, nenhum código do editor alterado e nenhuma infraestrutura contratada.

## Fonte e esquema

- Dataset público [Angais/pixel-art-atlas-1.4m](https://huggingface.co/datasets/Angais/pixel-art-atlas-1.4m), revisão [`bf78f8c8cbafa6d07718111a94d41e2dd79ddaa7`](https://huggingface.co/datasets/Angais/pixel-art-atlas-1.4m/tree/bf78f8c8cbafa6d07718111a94d41e2dd79ddaa7/data).
- A árvore fixada lista 15 arquivos Parquet de treino e um de validação, totalizando 434.508.024 bytes só em Parquet. A ficha informa 1.405.308 registros de treino e 4.096 de validação.
- Esquema Parquet observado nos cinco arquivos amostrados: `image: struct<bytes: binary, path: string>`, `caption: string`, `subject: string`, `row_id: int32`.

## Método reproduzível

1. Obter os tamanhos na API do Hub (`/api/datasets/Angais/pixel-art-atlas-1.4m/tree/<rev>/data`). Abrir os Parquet por `/datasets/Angais/pixel-art-atlas-1.4m/resolve/<rev>/<arquivo>` com um leitor seekable por HTTP Range. Exigir 206, intervalo e comprimento exatos antes de ler o corpo; rejeitar o download integral.
2. Com PyArrow 26.0.1 (`pre_buffer=False`), consultar o rodapé, localizar os grupos de linha com os intervalos abaixo, cortar cada grupo em exatamente 20 registros e abrir `image.bytes` com Pillow. Confirmar PNG, 16×16 e que há pixels transparentes e não transparentes. Converter para RGBA, sem redimensionar, e calcular SHA-256 dos 1.024 bytes de pixels de cada imagem.
3. Repetir a linha 7 de `train-000` isoladamente. No Dataset Viewer, chamar [`/rows`](https://huggingface.co/docs/dataset-viewer/rows) com `config=default&split=train&offset=7&length=1`, recuperar a URL de imagem retornada e comparar os pixels com a revisão fixada. Para [`/search`](https://huggingface.co/docs/dataset-viewer/search), testar `tree`, `chest` e `sword`, com `length=5` e offsets 0 e 5, conferindo que não se repetem IDs nas duas páginas por termo.

## Resultado medido

| Arquivo em `data/` | Linha inicial (base zero) | Registros | Bytes de corpo HTTP | Duração |
|---|---:|---:|---:|---:|
| train-000.parquet | 0 | 20 | 654.683 | 9,62 s |
| train-004.parquet | 25.000 | 20 | 728.732 | 9,67 s |
| train-008.parquet | 50.000 | 20 | 694.014 | 9,89 s |
| train-014.parquet | 75.000 | 20 | 692.919 | 9,81 s |
| validation-000.parquet | 1.000 | 20 | 699.982 | 7,54 s |

- 100/100 PNG RGBA nativos de 16×16, canal alfa com extremos de 0 e 255 em todos; 100 IDs distintos e 100 hashes RGBA distintos na amostra. SHA-256 da concatenação dos 100 digests binários, na ordem da tabela e das linhas: `6a4d9b843ac2df2bd107a09b8e0ef09bd3df730295fd4e4385fdcb4557ab0e16`.
- A amostra consumiu 3.470.330 bytes de corpo para os cinco recortes, 30 respostas HTTP 206; exclui redirecionamentos, headers e chamadas de controle. Os tempos dos recortes foram medidos em paralelo numa única rodada, não são SLA.
- A linha isolada retornou `row_id=7` e o hash `20d5b96102e11374340ed90c5eda08ef37aa1a3143c982e292cfca8589da4dd4` nos dois caminhos. Parquet bruto: 654.683 bytes em 8,73 s. Dataset Viewer: 1.096 bytes de JSON em 226 ms e PNG de 408 bytes em 68 ms, numa única medição. Esse teste de equivalência não garante que o Viewer seguirá a revisão fixada depois de uma atualização do Atlas.
- Busca: duas páginas de cinco itens, sem IDs repetidos por termo. Tempos das páginas: tree 4.351/367 ms; chest 400/367 ms; sword 337/336 ms. Esses tempos excluem o download de miniaturas; não medem estabilidade, limite de tráfego ou custo de produção.

## Decisões recomendadas

- Identidade canônica: `dataset + revision + split + shard + row`. Manter `row_id` como metadado da fonte, não como identidade global, independentemente de ser único na amostra. Usar hash dos pixels para verificar integridade, não como substituto da proveniência.
- O Dataset Viewer mostrou que vale testar uma interface rápida sem indexar tudo no início. Ele é uma referência de viabilidade, não um compromisso de produção. Antes de escolher, comparar API pública versus índice próprio quanto a revisões, limites, estabilidade, cache e custo; não presumir que os tempos observados se mantenham.
- A [ficha](https://huggingface.co/datasets/Angais/pixel-art-atlas-1.4m#rights-and-provenance) declara CC0 apenas para direitos que o autor pode renunciar e ressalva direitos de terceiros e a [licença da Krea](https://www.krea.ai/krea-2-licensing). As condições de geração e o direito de redistribuir no Studio não foram validados. Manter apenas prova técnica, sem imagens no Git, sem catálogo público e sem passar para SB-01 até a decisão de fonte/licença e autorização. Não foi necessário serviço pago para esta prova; orçamento de produção não foi estimado.
