# Acesso por toque ao aviso inicial

Pedro relatou o aviso “Navegador não compatível” no iPhone e que tocar no
X não liberava o editor. O aviso vem da lista antiga de navegadores do
Piskel e continua sendo um aviso; esta correção não afirma compatibilidade
com todo o Safari/iOS. Mudança isolada, sem dependências ou dados novos.

- O X usa botão nativo, com área de toque maior. O aviso cabe no visor
  estreito e o texto longo pode quebrar linha.
- Toques de UI não entram no controlador de desenho nem têm o movimento
  cancelado. Só o dedo que iniciou no canvas move ou encerra um traço;
  toques do canvas usam o fluxo do botão primário, sem clique duplicado.
- Em tela de toque estreita, Arquivos e Propriedades começam recolhidos e
  só um deles fica aberto por vez, deixando espaço para a área de desenho.

## Evidência

- Antes: Chromium e WebKit emulados falharam no caso de 390px com aviso
  parcialmente fora da tela (x=-210); o X a 844px era um span. Em teste
  intermediário, fechar funcionou mas o canvas em retrato tinha 1px no
  WebKit. Não se atribui todo comportamento do aparelho físico a esse teste.
- Depois: WebKit 26.5 (Playwright em Linux) com perfil e toque de iPhone em
  retrato 390×720 e paisagem 844×390: 2/2 passaram. Confere aviso integral,
  tap no X, ausência de gesto de desenho no aviso e pintura de pixel ao
  tocar o canvas. Também confere abertura de Arquivos e alternância de
  Propriedades no retrato. Chromium emulado passou nos dois cenários.
- Comparação antes/depois da captura do aviso desktop no mesmo Chromium
  a 1280×720: PNGs idênticos. Lint/TypeScript, build e 324 claims passaram.
  Vitest: 268. CI obrigatória do PR segue pendente.
- Falta confirmar no iPhone físico após implantação. O fluxo não altera
  o piloto do Drive nem envia dados.
