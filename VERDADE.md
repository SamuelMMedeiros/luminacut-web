# LuminaCut — inventário da verdade (31/12/2026)

Auditoria ferramenta por ferramenta. Sem inflar: o que é stub está dito stub.

## Funciona de verdade (provado em Chromium headless 390×844)
- 107–128 botões clicados em bateria automática, 0 erros de JS; 21 scripts com sintaxe válida.
- Home 18 ferramentas, editor vídeo, editor foto, avançado+, projetos reais
  (renomear/duplicar/baixar `.lcut.json`/excluir+desfazer, mídia no IndexedDB),
  projeto limpo sem elementos fictícios, autosave + recuperação de rascunho.
- Timeline selecionável, arrastar início/fim/corpo, keyframes visíveis,
  excluir com confirmar+desfazer, caixa de valor editável em toda barra.
- Foto: corte com alças, filtros/ajustes, colagem, moldura, salvar PNG.
- Legenda do áudio do vídeo com Whisper local (modelo baixa sob demanda).
- Áudio: waveform, offset ms, fade, EQ, ducking, beat, multitrack, LUFS aproximado.

## Parcial / declarado na tela
- Exportação: WebCodecs+MP4 quando o navegador suporta; senão gravação em
  tempo real (2×/4× acelera). Não é instantânea tipo CapCut nativo.
- Estabilizar: compensa na prévia; exportação ainda não aplica.
- LUFS é aproximação por RMS, não medição broadcast.
- Borracha mágica foto: preenchimento local com a própria foto, sem IA servidor.
- Arte gerada: procedural no aparelho, não difusão fotorrealista.
- Nuvem: preparada, NÃO ativada (depende chave anon + SQL do dono).
- Login social: botão declara "ainda não conectado"; edição livre sem conta.
- `.lcut.json` leva a edição, não a mídia.

## Não existe / fora
- App Android novo (APK travado por memória da máquina de build; código 0.8.0).
- IA de difusão/vídeo por modelo, lip sync, face swap e clone de voz:
  Open Higgsfield (MIT) roda isso com chave paga do provedor ou GPU
  própria (modelos de GBs); no celular entrou só o equivalente local do
  Estúdio IA (procedural/TTS/foto animada/música sintetizada), declarado.
- Biblioteca licenciada grande, colaboração em tempo real.

## Instalável + integridade (02/01/2027, Conselho das 6 IAs)
- Instalável de verdade: PNG 192/512 + maskable + apple-touch, botão Instalar
  (some instalado, instrução iPhone), OG/canonical, atalhos, capturas,
  share_target (vídeo ≤512 MB, foto ≤50 MB, projeto .lcut.json ≤5 MB, máx. 4,
  expira em 24h) e file_handlers .lcut.json.
- P0 corrigidos: autosave vazio sobrescrevia rascunho; hash ignorava estilo/
  trim/elementos; falha de quota era muda; recuperação não restaurava clipes
  do rascunho e descartar não apagava; SW trocava sem aceite no meio da
  edição; share aceitava JSON genérico de 512 MB e apagava o anterior antes
  de gravar; importação sem limite/validação; abas disputavam sem aviso.
- Lacuna registrada: Copilot não respondeu (captcha) nesta rodada do
  Conselho; nenhuma resposta dele foi inventada.

## Riscos conhecidos
- Arquivo único `index.html` (~4,6 mil linhas, 21 módulos): regressão é o
  maior risco; bateria de cliques headless é o teste de fumaça atual.
- Memória: vídeos grandes + Whisper + export podem estourar RAM em aparelho
  fraco; downloads revogam object URL, mas buffers de mídia seguem no aparelho.
- Texto e legenda compartilham o mesmo objeto na ferramenta simples
  (elementos de texto da timeline são separados).

## Matriz de exportação (auditoria ferramenta por ferramenta)
- Foto PNG: quase tudo entra. É o export mais fiel.
- Vídeo normal: clipes, trim, transições, legenda/segmentos, elementos, filtro.
  Trilha de áudio extra, chroma, avatar, composição, máscara/blend e
  estabilização NÃO entram nessa rota.
- Export Pro MP4: cor Pro, elementos, segmentos, áudio vídeo+trilha mixado.
  Ignora trim/clipes/proporção e trilhas extras.
- WebCodecs Max: vídeo + legenda fixa, sem áudio (avisado).
- Unificar num export só com checklist do que entra é o próximo salto.
