# Revisão visual da Fase 03

Proposta 46496034301 (código 022c7c01): geração de 87 cenários PASS e comparação
261 execuções (87 × 3) PASS, sem retry e com tolerância zero. Container
`mcr.microsoft.com/playwright:v1.61.1-noble`, igual à CI de comparação.

100 capturas: 87 idênticas em RGBA, nove alteradas, quatro novas; nenhum nome
antigo removido, nenhuma dimensão antiga alterada. `visual-comparison.json`
registra hash, dimensões, número de pixels diferentes e limites de cada mudança.
Todas as nove alterações se limitam ao novo botão de precisão na lateral:
x=124..274/y=395..430; no seletor sobreposto, x=252..274/y=395..425.

Revisadas três pranchas antes/depois e as quatro capturas completas de perfil,
diagnóstico, português em 800×600 e grade/repetição. Controles legíveis e
consistentes com o tema existente. Diálogo pequeno usa rolagem; alcançar Fechar,
Escape e restauração de foco foram exercitados em navegador real. Repetição é
visualização do canvas, sem ampliar os dados ou o PNG.

O código de produto não mudou após a proposta, exceto o limite do campo de texto
(2.800 → 4.000 caracteres) para comportar 256 cores de oito dígitos com separadores.
Isso não muda dimensões ou pixels das capturas, que usam no máximo três cores.
Alterações restantes foram testes/documentação. Referências não geradas no Mac.
Revisão técnica não equivale a aprovação artística ou de release.
