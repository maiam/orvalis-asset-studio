# Fase 06 — verificação parcial do incremento 06.02

Base: contrato `df6d998da2c9c7a93c0b09511c3ca61ca1ee9cde`. Esta evidência
valida uma fatia, não conclui a fase. O commit que contém este registro inclui
somente os comandos iniciais, testes e atualização do plano.

| Cenário | Resultado local |
|---|---|
| Envelope v1, negociação de versão, descoberta e comando não implementado | PASS: capacidades anunciam só o que é executável; versão maior e comando indisponível retornam erros estruturados. |
| Rascunho 16×16 e pintura RGBA | PASS: controlador real recebe a nova arte/edição; alpha e bytes RGBA exatos, vizinho intacto; no-op não gera evento de histórico. |
| Camadas e quadros | PASS: IDs preservados ao anexar, quadro sincronizado em todas as camadas. |
| Operações em região | PASS: preenchimento, troca de cor exata e alteração de alpha, inclusive RGB preservado sob alpha zero. |
| Erros e concorrência da sessão | PASS: coordenada/área fora da tela, argumentos inválidos, ID inexistente e revisão obsoleta; bytes e histórico não mudam após rejeição. Concorrência serializada. |
| Limite e substituição de documento | PASS: sem substituição implícita nem sem a política explícita do host; dimensões acima do limite recusadas. |

Linux, Node 24.22.3. Instalação pelo lockfile, lint/TypeScript (oito avisos
herdados), spec-check (324 de 324) e build PASS. Chromium oficial esperado pelo
Playwright não baixou (HTTP 403). A suíte Vitest foi executada localmente com
Chromium headless 158.0.8127.0 e configuração temporária fora do commit:
39 arquivos, 208 testes PASS, dos quais cinco novos em
`tests/unit-tests/studio/CommandApiTest.ts`. Não houve mudança de dependências
do projeto. CI multiplataforma, suíte de integração e comparação visual não
foram executadas nesta entrega local.

A fachada é importável, sem registro global e sem ativação na interface.
Para uso futuro com o editor compartilhado, o adaptador deve proteger alterações
não salvas e desvincular o documento novo da revisão aberta da biblioteca.
Faltam os comandos restantes do 06.02 e a jornada integral F06-01–04. A API
não expõe undo, redo, lotes, geração, exportação nem armazenamento nesta fatia.

## Continuação do 06.02: conjunto de comandos implementado

Base: `f30a8a001717a8194aaf7eab98cc0b2313a86f97`. A primeira execução do
salvamento pelo consumidor isolado falhou porque o serializador lia FPS do
controlador global. Foi corrigido para ler o FPS do documento recebido, sem
alterar o formato salvo. A biblioteca não precisa trocar o editor ativo para
capturar um rascunho.

| Cenário | Resultado |
|---|---|
| Paleta e perfil | PASS: normalização, ordem, duplicatas, no-op, cor fora da política e validação sem mutação. |
| Geração, exportação e armazenamento | PASS: worker real, receita determinística, digest da proveniência, PNG 16×16 decodificado e bytes iguais aos reabertos da biblioteca isolada. |
| Geração obsoleta | PASS: edição externa durante a espera do worker bloqueia aplicação e preserva a edição nova. |
| Revisões e projeto | PASS: volta de RGBA com alpha parcial, draft sem aprovação, versão esperada, destino em outro projeto recusado e conflito sem revisão extra. |
| Regressão pela interface | PASS: 24 integrações de biblioteca/geração no navegador, sem retry. |

Linux, Node 24.22.3 e Chromium headless 158.0.8127.0 (ajuste de runner local,
não versionado). Lint/TypeScript, spec-check 324/324, build e 211 testes em
39 arquivos PASS (8 da fachada). O Chromium padrão da CI e a comparação
visual não foram usados neste ambiente. Nenhum asset real foi acessado.
F06-01 a F06-04 ainda não são declarados concluídos: faltam lote e undo/redo da
fachada, fixture integral e ciclo de verificação da fase na CI exigida.
