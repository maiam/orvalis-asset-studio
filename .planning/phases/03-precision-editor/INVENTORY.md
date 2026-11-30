# 03.01 — Inventário e decisões de integração

Base: main 7c2c1ffa. Branch: feat/phase-03-precision-editor.

| Recurso existente | Reuso / lacuna |
|---|---|
| GridPreferencesController / UserSettings | Grade de visualização já isolada dos pixels; atalho no painel de precisão. |
| VerticalMirrorPen | Modificadores já permitem os dois eixos; seleção explícita de eixos no painel mantém modo legado padrão. |
| ResizeController / ResizeUtils | Resize já cria snapshot com undo. FrameUtils passava pelo canvas, que pode quantizar RGB com alpha parcial; caminho nearest neighbor passa a copiar inteiros RGBA. |
| PaletteService / Palette | Paleta dinâmica do projeto, sem sobrescrever paletas globais. RGBA parcial comparado por 8 dígitos. |
| SEAMLESS_MODE / FrameRenderer | Grade 3×3 existente no desenho e preview, sem ampliar documento. |
| LibraryRepository / backup schema 1 | Perfil opcional para projetos legados, versão otimista própria e preservação no backup. Ausência de perfil mantém dimensões livres/RGBA/paleta livre. |

Presets 16/32/64/128/256 são regras explícitas de projeto. Salvar regra não muda o
asset. Ação separada de redimensionamento aplica nearest neighbor com undo.
Diagnóstico é somente leitura, por camada/frame/pixel (índices base zero); até
1.000 detalhes exibidos, total integral contado. Não há correção automática de
cor/alpha nem quantização. Pixels vazios ignoram regra de paleta, mas obedecem à
política de alpha. Cores visíveis são comparadas em RGBA exato.
