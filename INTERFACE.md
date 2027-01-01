# Auditoria de interface — LuminaCut
Conselho das 3 IAs aplicado (js/lc-interface.js v2):
- CTA flutuante duplicado removido: Avançado vira chip na faixa de opções.
- Ícones padronizados: SVG 22px, traço 1.8, pontas redondas, rótulo sempre visível.
- Home: grade com 8 ferramentas + Ver todas (expande as demais).
- Fluxo guiado no editor: Mídia → Cortar → Legendas → Áudio → Elementos → Exportar,
  com passo atual marcado e Exportar desativado sem mídia.
- Estados: vazio explicado, desativado visível, aria-busy, foco amarelo, alvo 44px+.
- Atalhos: Espaço reproduz, [ ] marcam corte, ? lista atalhos, Esc fecha.
- Teclado virtual: palco/painel encolhem (visualViewport) e campo focado rola pra vista.
Pendente: prova no POCO (toque/teclado real) e player maior com painel recolhido.
