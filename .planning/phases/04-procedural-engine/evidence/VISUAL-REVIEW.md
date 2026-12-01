# Revisão visual da Fase 04

Proposta 46547573476, código 0bed0da0. Geração de 96 cenários e comparação de
288 execuções (96×3) PASS, sem retries, tolerância zero. Container fixado igual à CI:
`mcr.microsoft.com/playwright:v1.61.1-noble`.

109 capturas: 92 idênticas em RGBA, oito alteradas, nove novas. Nenhum nome antigo
removido e nenhuma dimensão antiga alterada. As oito mudanças antigas estão
restritas ao botão de texturas procedurais na lateral: x=124..274/y=439..474.
Mapa, hashes, dimensões e contagem de pixels em visual-comparison.json.

Revisadas duas pranchas antes/depois e nove capturas completas: seis materiais,
controles com anéis quadrados, versão de receita desconhecida e português em
800×600. Swatches, pixels ampliados e máscara de folhas legíveis. Controles
desabilitados têm contraste reduzido; cancelamento só fica disponível durante a
geração. Em janela pequena as ações inferiores usam rolagem; testes reais
exercitaram acesso, Escape e retorno de foco. Aviso de algoritmo desconhecido
permanece explícito, com Aplicar desabilitado e imagem preservada.

A UI não exibe tempos/UUIDs variáveis nas referências. Medições ficam na evidência
separada; transparência é visualizada sobre quadriculado sem alterar o RGBA do
modelo. Revisão técnica não constitui aprovação artística das texturas nem de release.
