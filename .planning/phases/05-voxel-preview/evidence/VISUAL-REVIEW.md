# Revisão visual técnica — Fase 05

Proposta [46641700694](https://github.com/maiam/orvalis-asset-studio/actions/runs/46641700694), fonte 806a5513: 99 cenários e 297 comparações repetidas PASS, zero retry/tolerância extra. Container Playwright 1.61.1-noble fixado.

112 capturas: 101 idênticas em RGBA, oito alteradas somente no novo botão lateral (x124..274/y483..518) e três novas telas voxel. Nenhuma imagem antiga removida ou redimensionada. Comparação decodificada com dimensões, hashes, contagens e bboxes em visual-comparison.json.

Inspecionados os oito pares antes/depois da lateral e as três novas telas completas. Controles em pt-BR/en legíveis e roláveis; fallback WebGL mantém mensagem explícita. Canvas mascarado apenas nas duas novas capturas com WebGL ativo, por variabilidade entre GPUs; não esconde controles ou falhas. O fallback sem WebGL é comparado integralmente.

A imagem real do cubo com seis assets diferentes foi inspecionada separadamente e a orientação também é verificada numericamente por 24 amostras WebGL, não por tolerância de screenshot. Backend local é SwiftShader; não se infere certificação de GPU nativa nem aprovação artística.

A correção posterior do aviso persistente de fonte ausente não altera nenhum dos estados capturados na proposta. A CI completa atual repete controles, amostras e integrações antes do merge.
