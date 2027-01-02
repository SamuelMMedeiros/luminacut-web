# LuminaCut Studio Web

Editor de vídeo e foto no navegador, sem conta e sem marca d'água:
https://luminacut-web.netlify.app/

- Vídeo: multiclipe, timeline arrastável com keyframes, corte, transições,
  cor/HSL/curvas, máscaras, chroma, velocidade, estabilizar (prévia).
- Legenda automática do áudio do próprio vídeo (Whisper local, sob demanda),
  segmentos editáveis, karaokê, SRT/VTT.
- Áudio avançado: waveform, offset em ms, EQ/compressor, ducking, beat,
  multitrack, keyframes de volume, LUFS aproximado.
- Foto: corte estilo galeria, aprimorar/ajustar/filtros/retoque/colagem/moldura.
- Estúdio IA local (referência funcional Open Higgsfield, MIT, sem código
  copiado): arte procedural 4 variações com câmera/lente/focal/abertura no
  prompt, foto de referência com filtro + ampliar 2x, movimento de câmera
  no player, foto (ou início+fim) vira clipe WebM, cortes sugeridos da
  legenda Whisper, narração com voz do aparelho, música sintetizada WAV,
  efeito de voz local, estúdios Shorts/Anúncio/Marketing/Sem aparecer,
  fluxos salvos com {{ideia}} e acervo buscável. Difusão/vídeo por modelo,
  lip sync, face swap e clone de voz exigem chave paga ou GPU própria e
  não rodam no celular: declarado na tela, sem chave e sem envio.
- Projetos reais no aparelho (IndexedDB): renomear, duplicar, baixar
  `.lcut.json`, excluir com desfazer; autosave e recuperação de rascunho.
- Exportação MP4/WebM sem marca d'água: preset **Rápido 720p é o padrão**
  (decodificação sequencial por hardware via WebCodecs/Mediabunny, até
  30 fps, áudio AAC mixado respeitando corte/velocidade, progresso real
  com tempo restante e botão cancelar). Qualidade 1080p e Leve 480p são
  opções. Sem WebCodecs, a reserva é gravação em tempo real, declarada
  na tela com o mesmo progresso/cancelar.

Estado honesto de cada recurso, limites e stubs: ver [VERDADE.md](VERDADE.md).

Publicação: push na `main` deste repo → Netlify publica. Sem pílula
"Powered by Netlify" (desligada na configuração do projeto e conferida).

## Desenvolvimento
- Teste de fumaça: `node tests/smoke.mjs` (também roda no GitHub Actions).
- PWA instalável: `manifest.webmanifest` + `sw.js` (casca pré-guardada, rede primeiro na navegação, atualização só com aceite e rascunho guardado antes). Ícones PNG/maskable/apple, atalhos, capturas, compartilhar vídeo/foto/projeto para o app (`share_target`), abrir `.lcut.json` tocando no arquivo (`file_handlers`) e armazenamento persistente.
- Integridade local (`js/lc-integridade.js`): autosave v2 com slots atual/anterior/por aba (vazio nunca apaga rascunho bom), recuperação restaurando clipes+legendas, quota visível com aviso antes de encher, importação `.lcut.json` validada (máx. 5 MB), aviso de mesmo projeto em outra aba e trava de escrita entre abas.
- Licença: MIT (ver `LICENSE`). Bibliotecas de terceiros carregadas sob demanda
  mantêm as próprias licenças (Whisper/Transformers.js, Mediabunny MPL-2.0).
- Modularização: hoje um `index.html` com módulos em `<script>` separados;
  extrair para arquivos é o próximo passo estrutural, sem mudar comportamento.

## Memória em aparelho fraco (explicação simples)
Celular com pouca RAM trava se juntar vídeo grande + efeitos + legenda IA.
O módulo `js/lc-memoria.js` detecta aparelho fraco (≤4 GB ou ≤4 núcleos),
usa prévia menor (proxy 480p), limita o cache de miniaturas (40 itens/24 MB,
descarta o mais antigo) e mostra checklist antes de exportar. Aparelho forte:
proxy 720p e cache maior. Modularização começou por esse módulo separado;
o restante segue em `<script>` por módulo dentro do index.html.
