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
