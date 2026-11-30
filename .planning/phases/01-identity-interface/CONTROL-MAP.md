# Fase 01 — mapa dos controles e decisões de interface

Implementação iniciada após a autorização “pode seguir”, posterior ao plano completo.
Documento, pixels, serialização e serviços de edição continuam baseados no Piskel.

| Controle atual | Destino na interface Orvalis | Contrato preservado |
|---|---|---|
| Nome do desenho e novo arquivo | Cabeçalho com identidade, idioma e painéis | HeaderController; indicador de alterações; abrir novo documento em outra aba |
| Ferramentas, tamanho e cores | Faixa esquerda com rolagem própria | ToolController, atalhos e cores atuais |
| Arquivos locais/importação/recuperação | Lateral de arquivos | Diálogos e ImportController existentes; nenhum banco novo |
| Área de desenho | Centro flexível | DrawingController e renderizadores; dimensão disponível segue o painel, não a janela inteira |
| Preview, camadas, transformações e paletas | Painel direito recolhível | Controladores e eventos existentes |
| Lista vertical de frames | Linha do tempo inferior horizontal | IDs, ações, ordem e dados; orientação do sortable/rolagem adaptada |
| Preferências, resize, salvar, exportar, importar | Ações na borda direita e gaveta sobreposta | SettingsController e formulários existentes |
| Atalhos | Acesso de teclado e botão na faixa esquerda | CheatsheetController |
| Créditos | Diálogo acessível no cabeçalho | Piskel/Apache-2.0, avisos completos do build e ícones próprios |

Tema: fundo #151a1e, painéis #20262c, bordas #3b454d, destaque #b5cf83.
Ícones próprios v01 mantidos. Grade e alpha permanecem recursos do editor.

Textos estáticos do aplicativo recebem chaves em catálogo pt-BR/en. Valores do
usuário são inseridos depois da anotação dos templates e não são traduzidos.
Preferência de idioma local; idioma de regressão explícito em fixtures antigas.
Sem framework novo, serviço externo, mudança de dependência ou migração de dados.

Fase 02 continua responsável por projetos, catálogo e revisões. A lateral atual
só oferece ações funcionais sobre os arquivos já suportados pelo editor.
