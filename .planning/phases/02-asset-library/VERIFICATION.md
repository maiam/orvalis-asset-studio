# Fase 02 — verificação em andamento

Branch gsd/02-asset-library; não declarar conclusão enquanto a matriz final e a
revisão visual estiverem pendentes. Sem publicação ou início da Fase 03.

## Critérios e provas

| Critério | Verificação | Situação |
|---|---|---|
| F02-01 | IndexedDB real: projetos isolados, rename preserva UUID, cópia tem IDs/revisão próprios | PASS local; CI pendente |
| F02-02 | UI importa PNG/.piskel, filtra nome/categoria, abre e salva documento de duas camadas/dois quadros; compara cada uint RGBA, alpha, FPS e hiddenFrames após reload | PASS local; CI pendente |
| F02-03 | revisão aprovada permanece aprovada; edição cria draft; reabrir revisão antiga recupera bytes originais | PASS local; CI pendente |
| F02-04 | duas conexões e duas abas; quota/abort injetados; fechar aba com transação IDB real pendente mantém snapshot anterior | PASS local; CI pendente |
| F02-05 | v0→v1 por cópia contra fixture fixa; schema futuro recusado; exportar/limpar só banco de teste/restaurar compara IDs/documentos/bytes | PASS local; CI pendente |

141 unitários locais PASS (126 anteriores + 14 de repositório e um de alpha).
Sete cenários de biblioteca passaram localmente. Testes usam perfis/bancos
isolados; nenhum banco do usuário foi apagado para verificação.

## Correções observadas durante os testes

1. Decodificador legado arredondava alpha parcial. createFramesFromChunk recebeu
   parâmetro opcional (default antigo preservado); Deserializer usa preservação.
   Teste unitário independente verifica RGBA 255,0,0,128.
2. Mesmo com alpha preservado, o canvas do navegador arredonda RGB com alpha baixo:
   #12345633 mudou de bytes ao reabrir PNG. O contrato v1 guarda bytes RGBA exatos
   por camada/quadro como complemento do .piskel, cobertos pelo digest. Abertura
   valida os dados e aplica os bytes antes de inserir documento no editor. Teste
   de documento inteiro passou sem trocar a comparação por tolerância.
3. Captura de documento/PNG/bytes é síncrona até montar o snapshot, para evitar
   combinar momentos distintos do desenho. Persistência e digest são posteriores.
   Só se marca salvo se o documento ainda corresponde ao digest capturado.
4. Falha de quota é reportada como erro de armazenamento; promise resolve somente
   no commit da transação, nunca no sucesso de um request intermediário.
5. As primeiras falhas restantes de teste eram leitura antes de a abertura
   assíncrona concluir; asserção agora espera o modal fechar. IDs UUID não têm
   ordem de revisão; testes ordenam pelo número da revisão.

## Pendências

Concluir revisão visual da interface agrupada, lint/build/audit e matriz completa
Linux/macOS/visual. Aceitar apenas referências intencionais revistas no container
fixado, preservando tolerância zero e três repetições. Atualizar STATE, planos e
rastreabilidade somente depois das verificações finais.
