# 07.04 — Comparar e aplicar uma seleção

No modo `?ai-preview=demo`, abra **Arquivos → Propostas de precisão (demo)**,
escreva e revise comandos de pixel/retângulo. Marque os que quer aplicar.
**Prévia da seleção** mostra o quadro composto antes e depois, em resolução
original, e o diagnóstico do documento proposto (dimensões, paleta e alpha).
Se o relatório for truncado, o número de avisos não classificados aparece
separadamente. A prévia não muda seu desenho.

O botão **Aplicar comandos selecionados** só fica disponível para a seleção
exibida. Alterar a lista, selecionar outros comandos ou descartar invalida
a prévia. A confirmação é uma ação explícita: as operações selecionadas
entram juntas no histórico e desfazer ou refazer uma vez navega a alteração toda.
Se não alterarem nenhum pixel, não há nova etapa no histórico.

O experimento usa o lote isolado da API v1. O Studio abre um lote, monta a
seleção, exporta uma comparação e lê os diagnósticos do rascunho, e cancela
o lote, sem publicar. A aceitação reabre um lote com a mesma revisão,
seleção e perfil validados. Propostas não emitidas pelo Studio, prévias
já utilizadas e revisões obsoletas não são aplicadas. Limites da demo:
256 pixels por eixo e 1.000.000 de amostras totais. Exceder os limites
recusa a prévia; não redimensiona o documento.

Não há envio externo, salvamento automático na biblioteca por este fluxo,
integração com provedor real ou mudança no formato .piskel. A experiência
continua restrita a pixels/retângulos simulados. O [registro local e os timeouts](RESILIENCE.md) foram definidos em 07.05;
o ensaio autorizado com provedor real segue pendente.
