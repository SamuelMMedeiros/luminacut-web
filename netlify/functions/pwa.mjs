/* Manifest, service worker e icon.svg servidos por funcao: a raiz publicada
   so entrega index.html e js/ (manifest/sw respondiam 404 no ar, conferido
   02/01/2027). Conteudo gerado dos arquivos-fonte do repo; lista fechada. */
const ARQUIVOS = {
  'manifest': { tipo: 'application/manifest+json', dados:
    'ewogICJuYW1lIjogIkx1bWluYUN1dCDigJQgRWRpdG9yIGRlIHbDrWRlbyBlIGZvdG8iLAogICJzaG9ydF9uYW1lIjogIkx1bWlu' +
    'YUN1dCIsCiAgImRlc2NyaXB0aW9uIjogIkVkaXRvciBkZSB2w61kZW8gbm8gbmF2ZWdhZG9yOiBpbXBvcnRlLCBjb3J0ZSwgbGVn' +
    'ZW5kYSBwZXJzb25hbGl6w6F2ZWwgZSBleHBvcnRlIHNlbSBtYXJjYSBk4oCZw6FndWEuIiwKICAibGFuZyI6ICJwdC1CUiIsCiAg' +
    'ImlkIjogIi8iLAogICJzdGFydF91cmwiOiAiLi8/b3JpZ2VtPWluc3RhbGFkbyIsCiAgInNjb3BlIjogIi4vIiwKICAiZGlzcGxh' +
    'eSI6ICJzdGFuZGFsb25lIiwKICAiYmFja2dyb3VuZF9jb2xvciI6ICIjMGYxMTE1IiwKICAidGhlbWVfY29sb3IiOiAiIzBmMTEx' +
    'NSIsCiAgImljb25zIjogWwogICAgeyJzcmMiOiAiaWNvbi0xOTIucG5nIiwgInNpemVzIjogIjE5MngxOTIiLCAidHlwZSI6ICJp' +
    'bWFnZS9wbmciLCAicHVycG9zZSI6ICJhbnkifSwKICAgIHsic3JjIjogImljb24tNTEyLnBuZyIsICJzaXplcyI6ICI1MTJ4NTEy' +
    'IiwgInR5cGUiOiAiaW1hZ2UvcG5nIiwgInB1cnBvc2UiOiAiYW55In0sCiAgICB7InNyYyI6ICJpY29uLW1hc2thYmxlLTUxMi5w' +
    'bmciLCAic2l6ZXMiOiAiNTEyeDUxMiIsICJ0eXBlIjogImltYWdlL3BuZyIsICJwdXJwb3NlIjogIm1hc2thYmxlIn0sCiAgICB7' +
    'InNyYyI6ICJpY29uLnN2ZyIsICJzaXplcyI6ICJhbnkiLCAidHlwZSI6ICJpbWFnZS9zdmcreG1sIiwgInB1cnBvc2UiOiAiYW55' +
    'In0KICBdLAogICJzaG9ydGN1dHMiOiBbCiAgICB7Im5hbWUiOiAiTm92byBwcm9qZXRvIiwgInNob3J0X25hbWUiOiAiTm92byIs' +
    'ICJkZXNjcmlwdGlvbiI6ICJJbXBvcnRhciB1bSB2w61kZW8gZSBjb21lw6dhciBhIGVkaXRhciIsICJ1cmwiOiAiLi8/YXRhbGhv' +
    'PW5vdm8iLCAiaWNvbnMiOiBbeyJzcmMiOiAiaWNvbi0xOTIucG5nIiwgInNpemVzIjogIjE5MngxOTIiLCAidHlwZSI6ICJpbWFn' +
    'ZS9wbmcifV19LAogICAgeyJuYW1lIjogIk1ldXMgcHJvamV0b3MiLCAic2hvcnRfbmFtZSI6ICJQcm9qZXRvcyIsICJkZXNjcmlw' +
    'dGlvbiI6ICJBYnJpciBhIGxpc3RhIGRlIHByb2pldG9zIHNhbHZvcyBuZXN0ZSBhcGFyZWxobyIsICJ1cmwiOiAiLi8/YXRhbGhv' +
    'PXByb2pldG9zIiwgImljb25zIjogW3sic3JjIjogImljb24tMTkyLnBuZyIsICJzaXplcyI6ICIxOTJ4MTkyIiwgInR5cGUiOiAi' +
    'aW1hZ2UvcG5nIn1dfSwKICAgIHsibmFtZSI6ICJMZWdlbmRhcyIsICJzaG9ydF9uYW1lIjogIkxlZ2VuZGFzIiwgImRlc2NyaXB0' +
    'aW9uIjogIkFicmlyIG8gZWRpdG9yIGRpcmV0byBuYXMgbGVnZW5kYXMiLCAidXJsIjogIi4vP2F0YWxobz1sZWdlbmRhcyIsICJp' +
    'Y29ucyI6IFt7InNyYyI6ICJpY29uLTE5Mi5wbmciLCAic2l6ZXMiOiAiMTkyeDE5MiIsICJ0eXBlIjogImltYWdlL3BuZyJ9XX0K' +
    'ICBdLAogICJzY3JlZW5zaG90cyI6IFsKICAgIHsic3JjIjogInNjcmVlbnNob3QtaG9tZS5wbmciLCAic2l6ZXMiOiAiNzIweDEy' +
    'ODAiLCAidHlwZSI6ICJpbWFnZS9wbmciLCAiZm9ybV9mYWN0b3IiOiAibmFycm93IiwgImxhYmVsIjogIlRlbGEgaW5pY2lhbCBk' +
    'byBMdW1pbmFDdXQgY29tIE5vdm8gdsOtZGVvLCBFZGl0YXIgZm90bywgZmVycmFtZW50YXMgZSBwcm9qZXRvcyJ9LAogICAgeyJz' +
    'cmMiOiAic2NyZWVuc2hvdC1lZGl0b3IucG5nIiwgInNpemVzIjogIjcyMHgxMjgwIiwgInR5cGUiOiAiaW1hZ2UvcG5nIiwgImZv' +
    'cm1fZmFjdG9yIjogIm5hcnJvdyIsICJsYWJlbCI6ICJFZGl0b3IgZG8gTHVtaW5hQ3V0IGNvbSBwcsOpdmlhLCBsZWdlbmRhIGUg' +
    'bGluaGEgZG8gdGVtcG8ifQogIF0sCiAgInNoYXJlX3RhcmdldCI6IHsKICAgICJhY3Rpb24iOiAiY29tcGFydGlsaGFyIiwKICAg' +
    'ICJtZXRob2QiOiAiUE9TVCIsCiAgICAiZW5jdHlwZSI6ICJtdWx0aXBhcnQvZm9ybS1kYXRhIiwKICAgICJwYXJhbXMiOiB7CiAg' +
    'ICAgICJ0aXRsZSI6ICJ0aXRsZSIsICJ0ZXh0IjogInRleHQiLCAidXJsIjogInVybCIsCiAgICAgICJmaWxlcyI6IFt7Im5hbWUi' +
    'OiAiYXJxdWl2b3MiLCAiYWNjZXB0IjogWyJ2aWRlby8qIiwgImltYWdlLyoiLCAiLmxjdXQuanNvbiJdfV0KICAgIH0KICB9LAog' +
    'ICJmaWxlX2hhbmRsZXJzIjogWwogICAgeyJhY3Rpb24iOiAiLi8/YXJxdWl2bz1wcm9qZXRvIiwgImFjY2VwdCI6IHsiYXBwbGlj' +
    'YXRpb24vanNvbiI6IFsiLmxjdXQuanNvbiJdfX0KICBdLAogICJsYXVuY2hfaGFuZGxlciI6IHsiY2xpZW50X21vZGUiOiAiZm9j' +
    'dXMtZXhpc3RpbmcifQp9Cg==' },
  'sw': { tipo: 'application/javascript; charset=utf-8', dados:
    'LyogTHVtaW5hQ3V0IFBXQSB2MTA6IGNhc2NhIHByw6ktZ3VhcmRhZGEsIGF0dWFsaXphw6fDo28gc8OzIGNvbSBhY2VpdGUgZGEK' +
    'ICAgcMOhZ2luYSAoc2VtIHRyb2NhciBvIGNow6NvIG5vIG1laW8gZGEgZWRpw6fDo28pIGUgcmVjZWJlciBjb21wYXJ0aWxoYW1l' +
    'bnRvCiAgIGNvbSB0cmF2YSBkZSB0aXBvL3RhbWFuaG8vdG90YWwgZSBleHBpcmHDp8Ojby4gTmFkYSBzYWkgZG8gYXBhcmVsaG8u' +
    'ICovCmNvbnN0IENBQ0hFID0gJ2x1bWluYWN1dC12MTInOwpjb25zdCBTSEFSRV9DQUNIRSA9ICdsdW1pbmFjdXQtY29tcGFydGls' +
    'aGFkbyc7CmNvbnN0IFNIQVJFX01BWCA9IDQ7CmNvbnN0IFNIQVJFX1RUTCA9IDI0ICogNjAgKiA2MCAqIDEwMDA7CmNvbnN0IExJ' +
    'TUlURVMgPSB7IHByb2pldG86IDUgKiAxMDI0ICogMTAyNCwgaW1hZ2VtOiA1MCAqIDEwMjQgKiAxMDI0LCB2aWRlbzogNTEyICog' +
    'MTAyNCAqIDEwMjQgfTsKY29uc3QgQ0FTQ0EgPSBbCiAgJy8nLCAnL2luZGV4Lmh0bWwnLCAnL21hbmlmZXN0LndlYm1hbmlmZXN0' +
    'JywgJy9pY29uLnN2ZycsCiAgJy9pY29uLTE5Mi5wbmcnLCAnL2ljb24tNTEyLnBuZycsICcvaWNvbi1tYXNrYWJsZS01MTIucG5n' +
    'JywgJy9hcHBsZS10b3VjaC1pY29uLnBuZycsCiAgJy9qcy9sYy1tZW1vcmlhLmpzP3Y9MScsICcvanMvbGMtaW50ZXJmYWNlLmpz' +
    'P3Y9NCcsICcvanMvbGMtdGV4dG8uanM/dj0xJywKICAnL2pzL2xjLWV4cG9ydC5qcz92PTQnLCAnL2pzL2xjLW5vbWUuanM/dj0y' +
    'JywgJy9qcy9sYy1uYXYuanM/dj0zJywKICAnL2pzL2xjLWFndWxoYS5qcz92PTEnLCAnL2pzL2xjLXNoYXJlLmpzP3Y9MScsICcv' +
    'anMvbGMtbGltcGV6YS5qcz92PTEnLAogICcvanMvbGMtcHdhLmpzP3Y9MycsICcvanMvbGMtaW50ZWdyaWRhZGUuanM/dj0yJywg' +
    'Jy9qcy9sYy1lc3R1ZGlvLWlhLmpzP3Y9MScsICcvanMvbGMtcmVjZWl0YXMuanM/dj0xJwpdOwoKc2VsZi5hZGRFdmVudExpc3Rl' +
    'bmVyKCdpbnN0YWxsJywgZSA9PiB7CiAgLyogc2VtIHNraXBXYWl0aW5nOiBhIHDDoWdpbmEgb2ZlcmVjZSBhIGF0dWFsaXphw6fD' +
    'o28gZSBndWFyZGEgbyByYXNjdW5obyBhbnRlcyAqLwogIGUud2FpdFVudGlsKGNhY2hlcy5vcGVuKENBQ0hFKS50aGVuKGMgPT4K' +
    'ICAgIFByb21pc2UuYWxsKENBU0NBLm1hcCh1ID0+IGMuYWRkKHUpLmNhdGNoKCgpID0+IHt9KSkpKSk7Cn0pOwoKc2VsZi5hZGRF' +
    'dmVudExpc3RlbmVyKCdtZXNzYWdlJywgZSA9PiB7CiAgaWYgKGUuZGF0YSAmJiBlLmRhdGEudGlwbyA9PT0gJ1NLSVBfV0FJVElO' +
    'RycpIHNlbGYuc2tpcFdhaXRpbmcoKTsKfSk7Cgphc3luYyBmdW5jdGlvbiBsaW1wYXJDb21wYXJ0aWxoYWRvVmVsaG8oKSB7CiAg' +
    'dHJ5IHsKICAgIGNvbnN0IGNhY2hlID0gYXdhaXQgY2FjaGVzLm9wZW4oU0hBUkVfQ0FDSEUpOwogICAgZm9yIChjb25zdCBrZXkg' +
    'b2YgYXdhaXQgY2FjaGUua2V5cygpKSB7CiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGNhY2hlLm1hdGNoKGtleSk7CiAgICAgIGNv' +
    'bnN0IGF0ID0gTnVtYmVyKHJlcyAmJiByZXMuaGVhZGVycy5nZXQoJ1gtTHVtaW5hLVJlY2ViaWRvLUVtJykgfHwgMCk7CiAgICAg' +
    'IGlmICghYXQgfHwgRGF0ZS5ub3coKSAtIGF0ID4gU0hBUkVfVFRMKSBhd2FpdCBjYWNoZS5kZWxldGUoa2V5KTsKICAgIH0KICB9' +
    'IGNhdGNoIChlcnIpIHt9Cn0KCnNlbGYuYWRkRXZlbnRMaXN0ZW5lcignYWN0aXZhdGUnLCBlID0+IHsKICBlLndhaXRVbnRpbChj' +
    'YWNoZXMua2V5cygpCiAgICAudGhlbihrcyA9PiBQcm9taXNlLmFsbChrcy5maWx0ZXIoayA9PiBrICE9PSBDQUNIRSAmJiBrICE9' +
    'PSBTSEFSRV9DQUNIRSAmJiAhL3doaXNwZXJ8dHJhbnNmb3JtZXJzL2kudGVzdChrKSkubWFwKGsgPT4gY2FjaGVzLmRlbGV0ZShr' +
    'KSkpKQogICAgLnRoZW4obGltcGFyQ29tcGFydGlsaGFkb1ZlbGhvKQogICAgLnRoZW4oKCkgPT4gc2VsZi5jbGllbnRzLmNsYWlt' +
    'KCkpKTsKfSk7CgpmdW5jdGlvbiB0aXBvU2hhcmUoZikgewogIGlmICghZiB8fCB0eXBlb2YgZiAhPT0gJ29iamVjdCcgfHwgIWYu' +
    'c2l6ZSkgcmV0dXJuIG51bGw7CiAgY29uc3QgbmFtZSA9IFN0cmluZyhmLm5hbWUgfHwgJycpLnRvTG93ZXJDYXNlKCk7CiAgaWYg' +
    'KG5hbWUuZW5kc1dpdGgoJy5sY3V0Lmpzb24nKSkgcmV0dXJuIGYuc2l6ZSA8PSBMSU1JVEVTLnByb2pldG8gPyAncHJvamV0bycg' +
    'OiBudWxsOwogIGlmICgvXnZpZGVvXC8vLnRlc3QoZi50eXBlKSkgcmV0dXJuIGYuc2l6ZSA8PSBMSU1JVEVTLnZpZGVvID8gJ3Zp' +
    'ZGVvJyA6IG51bGw7CiAgaWYgKC9eaW1hZ2VcLy8udGVzdChmLnR5cGUpKSByZXR1cm4gZi5zaXplIDw9IExJTUlURVMuaW1hZ2Vt' +
    'ID8gJ2ltYWdlbScgOiBudWxsOwogIHJldHVybiBudWxsOyAvKiBKU09OIGdlbsOpcmljbyBuw6NvIGVudHJhOiBwcm9qZXRvIMOp' +
    'IC5sY3V0Lmpzb24gKi8KfQoKYXN5bmMgZnVuY3Rpb24gcmVjZWl2ZVNoYXJlKHJlcXVlc3QpIHsKICBjb25zdCBkZXN0aW5vID0g' +
    'biA9PiBSZXNwb25zZS5yZWRpcmVjdChuZXcgVVJMKCcvP2NvbXBhcnRpbGhhZG89JyArIG4sIHNlbGYubG9jYXRpb24ub3JpZ2lu' +
    'KS5ocmVmLCAzMDMpOwogIHRyeSB7CiAgICBjb25zdCBmb3JtID0gYXdhaXQgcmVxdWVzdC5mb3JtRGF0YSgpOwogICAgY29uc3Qg' +
    'cmVjZWJpZG9zID0gZm9ybS5nZXRBbGwoJ2FycXVpdm9zJyk7CiAgICBjb25zdCBmaWxlcyA9IHJlY2ViaWRvcy5maWx0ZXIoZiA9' +
    'PiB0aXBvU2hhcmUoZikpLnNsaWNlKDAsIFNIQVJFX01BWCk7CiAgICBjb25zdCByZWN1c2Fkb3MgPSByZWNlYmlkb3MubGVuZ3Ro' +
    'IC0gZmlsZXMubGVuZ3RoOwogICAgaWYgKCFmaWxlcy5sZW5ndGgpIHJldHVybiBkZXN0aW5vKCdlcnJvJyk7CiAgICBjb25zdCB0' +
    'b3RhbCA9IGZpbGVzLnJlZHVjZSgocywgZikgPT4gcyArIGYuc2l6ZSwgMCk7CiAgICBpZiAobmF2aWdhdG9yLnN0b3JhZ2UgJiYg' +
    'bmF2aWdhdG9yLnN0b3JhZ2UuZXN0aW1hdGUpIHsKICAgICAgY29uc3QgZSA9IGF3YWl0IG5hdmlnYXRvci5zdG9yYWdlLmVzdGlt' +
    'YXRlKCkuY2F0Y2goKCkgPT4gbnVsbCk7CiAgICAgIGlmIChlICYmIGUucXVvdGEgJiYgdG90YWwgPiAoZS5xdW90YSAtIChlLnVz' +
    'YWdlIHx8IDApKSAqIDAuOSkgcmV0dXJuIGRlc3Rpbm8oJ3NlbS1lc3BhY28nKTsKICAgIH0KICAgIGNvbnN0IGNhY2hlID0gYXdh' +
    'aXQgY2FjaGVzLm9wZW4oU0hBUkVfQ0FDSEUpOwogICAgLyogZ3JhdmEgZW0gY2hhdmVzIHRlbXBvcsOhcmlhcyBwcmltZWlybzog' +
    'ZmFsaGEgbsOjbyBhcGFnYSBvIGFudGVyaW9yICovCiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGZpbGVzLmxlbmd0aDsgaSsrKSB7' +
    'CiAgICAgIGNvbnN0IGYgPSBmaWxlc1tpXTsKICAgICAgYXdhaXQgY2FjaGUucHV0KCcvY29tcGFydGlsaGFkby1ub3ZvLycgKyBp' +
    'LCBuZXcgUmVzcG9uc2UoZiwgewogICAgICAgIGhlYWRlcnM6IHsKICAgICAgICAgICdDb250ZW50LVR5cGUnOiBmLnR5cGUgfHwg' +
    'J2FwcGxpY2F0aW9uL29jdGV0LXN0cmVhbScsCiAgICAgICAgICAnWC1MdW1pbmEtTm9tZSc6IGVuY29kZVVSSUNvbXBvbmVudChm' +
    'Lm5hbWUgfHwgKCdhcnF1aXZvLScgKyBpKSksCiAgICAgICAgICAnWC1MdW1pbmEtUmVjZWJpZG8tRW0nOiBTdHJpbmcoRGF0ZS5u' +
    'b3coKSkKICAgICAgICB9CiAgICAgIH0pKTsKICAgIH0KICAgIGZvciAoY29uc3Qga2V5IG9mIGF3YWl0IGNhY2hlLmtleXMoKSkg' +
    'ewogICAgICBpZiAoIW5ldyBVUkwoa2V5LnVybCkucGF0aG5hbWUuc3RhcnRzV2l0aCgnL2NvbXBhcnRpbGhhZG8tbm92by8nKSkg' +
    'YXdhaXQgY2FjaGUuZGVsZXRlKGtleSk7CiAgICB9CiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGZpbGVzLmxlbmd0aDsgaSsrKSB7' +
    'CiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGNhY2hlLm1hdGNoKCcvY29tcGFydGlsaGFkby1ub3ZvLycgKyBpKTsKICAgICAgaWYg' +
    'KHJlcykgYXdhaXQgY2FjaGUucHV0KCcvY29tcGFydGlsaGFkby8nICsgaSwgcmVzLmNsb25lKCkpOwogICAgICBhd2FpdCBjYWNo' +
    'ZS5kZWxldGUoJy9jb21wYXJ0aWxoYWRvLW5vdm8vJyArIGkpOwogICAgfQogICAgcmV0dXJuIGRlc3Rpbm8oZmlsZXMubGVuZ3Ro' +
    'ICsgKHJlY3VzYWRvcyA/ICcmcmVjdXNhZG9zPScgKyByZWN1c2Fkb3MgOiAnJykpOwogIH0gY2F0Y2ggKGVycikgewogICAgdHJ5' +
    'IHsKICAgICAgY29uc3QgY2FjaGUgPSBhd2FpdCBjYWNoZXMub3BlbihTSEFSRV9DQUNIRSk7CiAgICAgIGZvciAoY29uc3Qga2V5' +
    'IG9mIGF3YWl0IGNhY2hlLmtleXMoKSkgewogICAgICAgIGlmIChuZXcgVVJMKGtleS51cmwpLnBhdGhuYW1lLnN0YXJ0c1dpdGgo' +
    'Jy9jb21wYXJ0aWxoYWRvLW5vdm8vJykpIGF3YWl0IGNhY2hlLmRlbGV0ZShrZXkpOwogICAgICB9CiAgICB9IGNhdGNoIChlKSB7' +
    'fQogICAgcmV0dXJuIGRlc3Rpbm8oJ2Vycm8nKTsKICB9Cn0KCmZ1bmN0aW9uIGNhY2hlYXZlbCh1cmwsIHJlcXVlc3QpIHsKICBp' +
    'ZiAodXJsLnBhdGhuYW1lID09PSAnL2NvbXBhcnRpbGhhcicgfHwgdXJsLnBhdGhuYW1lLnN0YXJ0c1dpdGgoJy9jb21wYXJ0aWxo' +
    'YWRvJykpIHJldHVybiBmYWxzZTsKICAvKiBzw7MgYSBjYXNjYSBlIGFzc2V0cyB2ZXJzaW9uYWRvczsgcXVlcnkgZXN0cmFuaGEg' +
    'bsOjbyBlbnZlbmVuYSBvIGNhY2hlICovCiAgaWYgKHVybC5zZWFyY2ggJiYgIS9eXD92PVxkKyQvLnRlc3QodXJsLnNlYXJjaCkp' +
    'IHJldHVybiBmYWxzZTsKICByZXR1cm4gdHJ1ZTsKfQoKc2VsZi5hZGRFdmVudExpc3RlbmVyKCdmZXRjaCcsIGUgPT4gewogIGNv' +
    'bnN0IHVybCA9IG5ldyBVUkwoZS5yZXF1ZXN0LnVybCk7CiAgaWYgKGUucmVxdWVzdC5tZXRob2QgPT09ICdQT1NUJyAmJiB1cmwu' +
    'b3JpZ2luID09PSBzZWxmLmxvY2F0aW9uLm9yaWdpbiAmJiB1cmwucGF0aG5hbWUgPT09ICcvY29tcGFydGlsaGFyJykgewogICAg' +
    'ZS5yZXNwb25kV2l0aChyZWNlaXZlU2hhcmUoZS5yZXF1ZXN0KSk7CiAgICByZXR1cm47CiAgfQogIGlmIChlLnJlcXVlc3QubWV0' +
    'aG9kICE9PSAnR0VUJyB8fCB1cmwub3JpZ2luICE9PSBzZWxmLmxvY2F0aW9uLm9yaWdpbikgcmV0dXJuOwoKICBpZiAoZS5yZXF1' +
    'ZXN0Lm1vZGUgPT09ICduYXZpZ2F0ZScpIHsKICAgIC8qIHJlZGUgcHJpbWVpcm87IG9mZmxpbmUgY2FpIG5hIGNhc2NhIGd1YXJk' +
    'YWRhLCBudW5jYSBlbSBww6FnaW5hIHZlbGhhIGNvbSBxdWVyeSAqLwogICAgZS5yZXNwb25kV2l0aChmZXRjaChlLnJlcXVlc3Qp' +
    'LnRoZW4ociA9PiB7CiAgICAgIGlmIChyLm9rICYmIHIudHlwZSA9PT0gJ2Jhc2ljJyAmJiAhdXJsLnNlYXJjaCkgewogICAgICAg' +
    'IGNvbnN0IGNvcHkgPSByLmNsb25lKCk7CiAgICAgICAgY2FjaGVzLm9wZW4oQ0FDSEUpLnRoZW4oYyA9PiBjLnB1dCgnL2luZGV4' +
    'Lmh0bWwnLCBjb3B5KSkuY2F0Y2goKCkgPT4ge30pOwogICAgICB9CiAgICAgIHJldHVybiByOwogICAgfSkuY2F0Y2goKCkgPT4g' +
    'Y2FjaGVzLm1hdGNoKCcvaW5kZXguaHRtbCcpKSk7CiAgICByZXR1cm47CiAgfQoKICBpZiAoIWNhY2hlYXZlbCh1cmwsIGUucmVx' +
    'dWVzdCkpIHJldHVybjsKICBjb25zdCB2ZXJzaW9uYWRvID0gL15cP3Y9XGQrJC8udGVzdCh1cmwuc2VhcmNoKTsKICBpZiAodmVy' +
    'c2lvbmFkbykgewogICAgLyogYXNzZXQgdmVyc2lvbmFkbzogY2FjaGUgcHJpbWVpcm8gKGVuZGVyZcOnbyBub3ZvID0gYXJxdWl2' +
    'byBub3ZvKSAqLwogICAgZS5yZXNwb25kV2l0aChjYWNoZXMubWF0Y2goZS5yZXF1ZXN0KS50aGVuKGhpdCA9PiBoaXQgfHwgZmV0' +
    'Y2goZS5yZXF1ZXN0KS50aGVuKHIgPT4gewogICAgICBpZiAoci5vayAmJiByLnR5cGUgPT09ICdiYXNpYycpIHsKICAgICAgICBj' +
    'b25zdCBjb3B5ID0gci5jbG9uZSgpOwogICAgICAgIGNhY2hlcy5vcGVuKENBQ0hFKS50aGVuKGMgPT4gYy5wdXQoZS5yZXF1ZXN0' +
    'LCBjb3B5KSkuY2F0Y2goKCkgPT4ge30pOwogICAgICB9CiAgICAgIHJldHVybiByOwogICAgfSkpKTsKICAgIHJldHVybjsKICB9' +
    'CiAgZS5yZXNwb25kV2l0aChmZXRjaChlLnJlcXVlc3QpLnRoZW4ociA9PiB7CiAgICBpZiAoci5vayAmJiByLnR5cGUgPT09ICdi' +
    'YXNpYycpIHsKICAgICAgY29uc3QgY29weSA9IHIuY2xvbmUoKTsKICAgICAgY2FjaGVzLm9wZW4oQ0FDSEUpLnRoZW4oYyA9PiBj' +
    'LnB1dChlLnJlcXVlc3QsIGNvcHkpKS5jYXRjaCgoKSA9PiB7fSk7CiAgICB9CiAgICByZXR1cm4gcjsKICB9KS5jYXRjaCgoKSA9' +
    'PiBjYWNoZXMubWF0Y2goZS5yZXF1ZXN0KSkpOwp9KTsK' },
  'icon': { tipo: 'image/svg+xml', dados:
    'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA1MTIgNTEyIj48cmVjdCB3aWR0aD0i' +
    'NTEyIiBoZWlnaHQ9IjUxMiIgcng9IjExMiIgZmlsbD0iIzBmMTExNSIvPjxjaXJjbGUgY3g9IjI1NiIgY3k9IjI1NiIgcj0iMTUw' +
    'IiBmaWxsPSIjZmZmIi8+PHBhdGggZD0iTTEyMCAzOTIgTDM5MiAxMjAgTDQzMCAxNTggTDE1OCA0MzAgWiIgZmlsbD0iIzBmMTEx' +
    'NSIvPjwvc3ZnPgo=' },
};
export default async (req) => {
  const url = new URL(req.url);
  /* No rewrite do Netlify a query do destino nao chega na funcao (chega a
     query original); o caminho original sim. Mesmo padrao da funcao icone. */
  const porCaminho = {
    '/manifest.webmanifest': 'manifest',
    '/sw.js': 'sw',
    '/icon.svg': 'icon'
  };
  const nome = url.searchParams.get('nome') || porCaminho[url.pathname] || '';
  const arq = Object.hasOwn(ARQUIVOS, nome) ? ARQUIVOS[nome] : null;
  if (!arq) return new Response('não encontrado', { status: 404 });
  return new Response(Buffer.from(arq.dados, 'base64'), {
    headers: {
      'Content-Type': arq.tipo,
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
      'Service-Worker-Allowed': '/'
    }
  });
};
