# Arquitetura preliminar

Upstream Piskel: JS/TS, Canvas, Vite, Vitest, Playwright, Biome e NW.js, conforme manifesto. A arquitetura interna ainda requer inspeção completa.

Proposta: interface → comandos e histórico → motor Piskel / procedural / voxel / IA → gerenciador de assets → armazenamento local e conectores. Não reescrever motor antes do baseline. Contratos de módulos ainda não aprovados.