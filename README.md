# Orvalis Asset Studio

Editor de pixel art e animação baseado no Piskel, com interface Orvalis, português
brasileiro e inglês, painéis recolhíveis e linha do tempo horizontal. Mantém edição,
camadas, importação/exportação e compatibilidade com arquivos `.piskel`.

[![Verificações](https://github.com/maiam/orvalis-asset-studio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/maiam/orvalis-asset-studio/actions/workflows/ci.yml)

Para executar localmente, use Node 22, instale com `npm ci` e execute `npm start`.
O editor abre em `http://localhost:9001`. O idioma inicial é pt-BR; o seletor do
cabeçalho guarda a preferência. Ferramentas ficam à esquerda, propriedades à
direita e quadros na parte inferior. “Arquivos locais” usa os salvamentos do
navegador; “Abrir .piskel” e “Importar imagem” usam os importadores existentes.
Salvar como `.piskel` gera um arquivo portátil do desenho.

A **Biblioteca de assets**, na lateral de arquivos, organiza projetos Orvalis,
MundoBlocos e projetos livres neste navegador. Crie um projeto e salve o desenho
como novo asset ou importe PNG/`.piskel` (incluindo formatos antigos). Busque por
nome/categoria, abra um asset para editar e use “Salvar revisão do asset aberto”.
Nome, categoria e documento são gravados juntos. Renomear mantém a identidade;
duplicar cria outro asset em rascunho. Aprovar uma revisão não aprova edições
posteriores. O histórico permite reabrir versões anteriores.

“Exportar backup do projeto” gera `.orvalis.json` com todo o histórico e os arquivos.
“Restaurar backup” preserva IDs; se o projeto já existir, escolha restaurar como
projeto separado para manter ambos. Os dados pertencem à origem deste navegador;
o backup portátil permite movê-los. Salvamentos antigos e exportação `.piskel`
continuam disponíveis pelos controles existentes.

O **Editor de precisão** permite definir resolução 16/32/64/128/256, paleta RGBA
e transparência por projeto, validar o desenho sem alterá-lo e aplicar escala
sem interpolação com desfazer/refazer. Expõe os eixos do lápis espelhado, grade e
repetição 3×3. O download PNG em escala nativa preserva amostras RGBA, inclusive
alpha parcial. Consulte o [guia de uso](.planning/phases/03-precision-editor/USAGE.md).

Em **Texturas procedurais**, gere areia, pedra, terra, grama, madeira e folhas com
semente e parâmetros reproduzíveis. A prévia é separada do desenho; aplicar em
nova camada ou área do frame atual cria um único passo de desfazer. Receitas
versionadas acompanham o arquivo e as revisões/backups, permitindo regenerar uma
prévia sem apagar edições. O fluxo usa apenas o editor local, inclusive sem rede
em uma sessão já carregada. Veja o [guia do motor](.planning/phases/04-procedural-engine/USAGE.md).

O [estado GSD](.planning/STATE.md) registra o que foi verificado e os próximos
passos. As demais entregas futuras estão nos planos das fases seguintes. Nenhuma versão de lançamento foi aprovada ou publicada.
A licença e os créditos originais são preservados; ícones e rampas da interface
Orvalis têm fontes reproduzíveis no repositório.

---

## Documentação histórica do upstream

> Orvalis Asset Studio: the current UI uses original geometric icons from
> `assets-src/ui-original/v01/`, under Apache-2.0. Legacy icon credits below
> remain historical; retired artwork/font references are excluded from the build.

Piskel 
======

[![E2E Tests](https://github.com/piskelapp/piskel/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/piskelapp/piskel/actions/workflows/ci.yml)

Piskel is an easy-to-use sprite editor. It can be used to create game sprites, animations, pixel-art...
It is the editor used in **[piskelapp.com](https://www.piskelapp.com)**.

<img
  src="https://screenletstore.appspot.com/img/95aaa0f0-37a4-11e7-a652-7b8128ce3e3b.png"
  title="Piskel editor screenshot"
  width="500">

## About Piskel

### Built with

The Piskel editor is purely built in **JavaScript, HTML and CSS**.

We also use the following **libraries** :
* [spectrum](https://github.com/bgrins/spectrum) : awesome standalone colorpicker
* [gifjs](https://jnordberg.github.io/gif.js/) : generate animated GIFs in javascript, using webworkers
* [supergif](https://github.com/buzzfeed/libgif-js) : modified version of SuperGif to parse and import GIFs
* [jszip](https://github.com/Stuk/jszip) : create, read and edit .zip files with Javascript
* [canvas-toBlob](https://github.com/eligrey/canvas-toBlob.js/) : shim for canvas toBlob
* [jquery](https://jquery.com/) : used sporadically in the application
* [bootstrap-tooltip](https://getbootstrap.com/javascript/#tooltips) : nice tooltips
* [playwright](https://playwright.dev/): End to end testing, and [visual tests](tests/e2e/playwright/visual/README.md)

As well as some **icons** from the [Noun Project](https://thenounproject.com/) :
* Folder by Simple Icons from The Noun Project
* (and probably one or two others)

### Browser Support

Piskel supports the following browsers:
* **Chrome** (latest)
* **Firefox** (latest)
* **Edge** (latest)
* **Brave** (latest) but **only if canvas fingerprinting is disabled** ([more info](https://github.com/piskelapp/piskel/wiki/About-canvas%E2%80%90based-browser-fingerprinting-and-Brave-browser))

### Mobile/Tablets

There is no support for mobile.

### Offline builds

Offline builds are available. More details in the [dedicated wiki page](https://github.com/piskelapp/piskel/wiki/Desktop-applications).

## Contributing ?

### Reporting an issue

Found a problem when using the application, want to request a feature, [open an issue](https://github.com/piskelapp/piskel/issues).

How each feature is expected to behave is described in the [feature specs](docs/specs/README.md).
 
### About PR contributions

#### PR Contributions we accept
- Small, straightforward fixes (documentation updates, typos, incorrect strings, minor bugs): only a few words or lines.

#### PR Contributions we are unlikely to merge/review
- Large or complex bug fixes that are spread across multiple areas of the codebase
- Major refactors that require significant testing, validation, or architectural discussion
- Pull requests that modify the user experience or introduce new features

You are still welcome to open a PR, but please note that complex or UX-impacting changes are unlikely to be reviewed or merged due to limited time and resources.

### Setting up Development environment
Have a look at the [wiki](https://github.com/piskelapp/piskel/wiki) to set up the development environment.



## License

Copyright 2017 Julian Descottes

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

