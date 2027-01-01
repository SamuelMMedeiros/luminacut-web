# Auditoria de interface — LuminaCut
Achados: 362 botões (muitos dinâmicos), só 82 aria-labels no HTML; tela densa no mobile;
painéis competem com player; ícones sem rótulo em alguns setores.
Aplicado (js/lc-interface.js): foco visível amarelo, alvo mínimo 44px,
respeito a movimento reduzido, aria-label automático pelo texto/título,
Esc fecha modal. Próximos: agrupar ferramentas por intenção, player maior
com painel recolhido por padrão no mobile, testes com usuário no POCO.
