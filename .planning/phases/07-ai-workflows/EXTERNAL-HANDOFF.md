# 07.06 — Referência de Ilustrador / Ateliê sem dependência remota

## Disponível na demo local

Exporte a arte como PNG estático no Ilustrador ou no Ateliê. No Orvalis,
abra `?ai-preview=demo`, vá a **Arquivos → Revisar PNG externo (demo)**,
indique a origem e selecione o arquivo. Em seguida, escolha **Revisar PNG**.

O adaptador lê o arquivo no dispositivo (máximo 8 MiB e 1.024 pixels por
eixo), rejeita arquivos inválidos e PNG animado antes de decodificar e
mostra a resolução original. Nada é carregado para um serviço, convertido,
incluído no documento ou salvo automaticamente. **Baixar PNG original**
preserva os bytes do arquivo escolhido; a prévia em canvas não é o exportador.
O JSON guarda versão, origem indicada, identificador do adaptador e dimensões.
A origem é autodeclarada pela pessoa, não uma assinatura de um plugin.
Descartar ou fechar cancela uma leitura pendente e limpa a referência.

O editor continua funcionando fora desse modo. Não há login, dependência
do ChatGPT, SDK, endpoint, download remoto, acesso ao Drive ou ponte que
execute o Ilustrador/Ateliê no site. Uma opção chamada Ilustrador/Ateliê
significa **passagem manual de um PNG**, não conexão com a conta.

## Aceite ainda pendente: ensaio de provedor real

F07-04 só fecha quando houver uma conta/projeto de API escolhidos, um canal
seguro para configurar credenciais no servidor e autorização explícita de
um ensaio com limite de uso. A Hostinger serve a interface estática; não
colocar credencial no bundle, em variável VITE ou no chat.

Proposta inicial: uma geração com texto sintético, sem PNG de entrada e
sem dados do Orvalis, usando o provedor escolhido na ADR-042. Primeiro
confirmar modelo, disponibilidade e custo, em projeto de teste, com limite
de uma chamada sem reenvio automático. Guardar somente evidência sem
segredos (data, modelo, ID de requisição quando disponível e dimensões).
Testar que a saída chega à prévia, pode ser descartada e não modifica o
documento. Até esse ensaio, manter a fase aberta mesmo com CI verde.
