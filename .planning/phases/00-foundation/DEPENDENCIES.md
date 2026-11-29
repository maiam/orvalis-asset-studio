# Auditoria de dependências — 2026-11-29

> Registro do baseline inicial. A remediação posterior e os resultados atuais estão em [REMEDIATION.md](REMEDIATION.md). As 26 ocorrências abaixo são históricas.


Baseline preservado: 13ada0e22d71712cd5b06586c9a13a48a389689e.
`npm ci` instalou 370 pacotes pelo package-lock.json importado, sem alterar suas
versões. Ambiente local: Node 23.7.0 / npm 11.5.2; CI configurada para Node 22.
O manifesto declara as ferramentas como devDependencies, mas ferramentas de
build processam arquivos e as bibliotecas vendorizadas executam no navegador.
Isso não permite concluir que o produto esteja livre das vulnerabilidades.

## Resultado de segurança

`npm audit --json` retornou código 1: **26 vulnerabilidades**, sendo 12 moderadas,
7 altas e 7 críticas. O relatório bruto inclui URLs de advisories, versões,
intervalos afetados e nós da árvore. Não se aplicou `npm audit fix --force`:
as sugestões incluem mudanças maiores e até retrocessos de versões de ferramentas.
Manter o baseline permite avaliar correções de forma isolada, com nova execução
dos testes antes de aprovar distribuição.

| Pacote | Severidade | Relação | Correção reportada pelo npm |
|---|---|---|---|
| @xmldom/xmldom | high | transitiva | sim |
| adm-zip | high | direta | adm-zip → 0.6.1 (mudança maior) |
| archiver | moderate | transitiva | nw-builder → 4.26.1 |
| archiver-utils | moderate | transitiva | nw-builder → 4.26.1 |
| brace-expansion | high | transitiva | sim |
| form-data | critical | transitiva | spritesmith → 0.21.2 (mudança maior) |
| get-pixels | moderate | transitiva | spritesmith → 0.21.2 (mudança maior) |
| glob | moderate | transitiva | nw-builder → 4.26.1 |
| handlebars | critical | transitiva | sim |
| minimatch | moderate | transitiva | nw-builder → 4.26.1 |
| nanoid | high | transitiva | sim |
| node.extend | critical | transitiva | rmdir → 1.0.0 (mudança maior) |
| node.flow | critical | transitiva | rmdir → 1.0.0 (mudança maior) |
| nw-builder | moderate | direta | nw-builder → 4.26.1 |
| pixelsmith | moderate | transitiva | spritesmith → 0.21.2 (mudança maior) |
| postcss | high | transitiva | sim |
| qs | moderate | transitiva | spritesmith → 0.21.2 (mudança maior) |
| request | critical | transitiva | spritesmith → 0.21.2 (mudança maior) |
| rmdir | critical | direta | rmdir → 1.0.0 (mudança maior) |
| source-map-js | high | transitiva | sim |
| spritesmith | moderate | direta | spritesmith → 0.21.2 (mudança maior) |
| tar | critical | transitiva | sim |
| tough-cookie | moderate | transitiva | spritesmith → 0.21.2 (mudança maior) |
| uuid | moderate | transitiva | spritesmith → 0.21.2 (mudança maior) |
| vite | high | direta | vite → 8.4.0 |
| zip-stream | moderate | transitiva | sim |

## Licenças

LICENSE Apache-2.0 e README upstream preservados byte a byte. Nenhum NOTICE
existia no baseline. THIRD_PARTY_NOTICES.md registra cabeçalhos, créditos e as
lacunas de textos completos/proveniência de GIF e ícones. O inventário de
licenças declaradas do lockfile está em evidence/dependency-licenses.json.
O audit npm não cobre as bibliotecas vendorizadas em src/js/lib.

## Encaminhamento dentro da Fase 00

Antes de aprovar release: revisar advisories com seus caminhos de dependência,
isolar ferramentas desktop e de build, corrigir/atualizar com testes de regressão
e confirmar textos e condições de distribuição das bibliotecas/ícones pendentes.
A auditoria está registrada; a liberação permanece bloqueada. Não iniciar Fase 01.
