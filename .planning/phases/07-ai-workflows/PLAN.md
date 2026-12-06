# Fase 07 — Inteligência artificial

Versão alvo: 0.8.0. Fase iniciada pelo incremento 07.01; integração real ainda não iniciada.
Entrada: Fase 06 tecnicamente verificada. Saída: todos os critérios abaixo com evidência real.

## Objetivo e entrega

Oferecer geração artística, comandos de precisão e análise/correção por
adaptadores opcionais. O resultado é sempre proposta revisável, com aplicação
explícita e reversível ao documento.

## Incrementos executáveis

07.01. Contrato de provedor e capacidades definido em [CONTRACT.md](CONTRACT.md), com ADR-042 e descoberta sem rede. Sem integração real neste incremento.

07.02. [Referência isolada simulada](REFERENCE-DEMO.md) com prévia, descarte e download na resolução original. Conversão ou aplicação não são implícitas; integração real continua pendente.

07.03. [Propostas de precisão](PRECISION-DEMO.md): gramática local para pixel/retângulo, lista v1 validada para revisão; nada é executado e não há código arbitrário.

07.04. [Comparação antes/depois e diagnóstico](PRECISION-REVIEW.md), com aplicação explícita da seleção em um lote único e reversível, na demo local.

07.05. [Resiliência e registro local](RESILIENCE.md): cancelamento, limite de tempo, falha simulada e respostas tardias; registro versionado acompanha o lote confirmado.

07.06. [Passagem opcional de PNG](EXTERNAL-HANDOFF.md) para Ilustrador/Ateliê, sem dependência do plugin. O ensaio de um provedor real fica pendente de autorização e infraestrutura de teste.

## Interfaces existentes a reaproveitar

- `src/js/service/HistoryService.ts`
- `src/js/Events.ts`

Os contratos adicionais descritos no plano são propostas, não módulos já implementados.

## Critérios observáveis

- **F07-01 — Proposta revisável:** Instrução de teste gera proposta sem tocar no documento; rejeitar/cancelar mantém o original e aceitar aplica mudança visível e verificável.
- **F07-02 — Precisão e rollback:** Comandos gerados respeitam esquema, dimensões, paleta e permissões; aceitar um lote permite desfazer/refazer toda a alteração.
- **F07-03 — Concorrência e falha:** Resposta para revisão antiga não sobrescreve edição recente; falta de rede/provedor/credencial informa erro e preserva editor local.
- **F07-04 — Origem e integração real:** Proposta aplicada registra origem, parâmetros e revisão de destino. Além de testes com adaptador simulado, pelo menos um provedor real é validado com uso autorizado e evidência sem segredos.

## Verificação

Casos determinísticos com adaptador simulado para aceitação/rejeição,
cancelamento, respostas malformadas e revisão divergente. Um ensaio real valida
a integração; avaliar resultado por regras/ações observáveis, sem exigir que um
modelo artístico produza sempre os mesmos pixels.

Disponibilidade, custo e termos de provedores podem mudar. Escolher e
verificar na entrada da fase; não colocar chaves em bundle ou armazenamento
persistente inseguro e não enviar assets a serviços sem ação consciente do usuário.

## Fora do escopo

Sem publicação autônoma no jogo, treinamento próprio, garantia de autoria
jurídica ou dependência obrigatória de modelo específico.

## Evidência e retomada

Antes de marcar a fase concluída, criar VERIFICATION.md nesta pasta com commit,
ambiente, critério, comando/cenário, resultado, evidência e pendências. Registrar
falhas e correções; revisão visual e publicação não são inferidas de CI verde.
Após cada incremento, atualizar STATE.md com a próxima ação concreta.
