// 휴대폰 편의: 화면 꺼짐 방지, 전체 화면, 홈 화면 설치, 오프라인, 그래픽 복구
export function setupMobile({ ui, canvas, touch }) {
  let lock = null, want = false;
  const relock = async () => { try { if (want && !lock && !document.hidden) { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } } catch { /* 지원하지 않는 기기 */ } };
  document.addEventListener('visibilitychange', relock);

  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ui.setInstall?.(async () => { e.prompt(); await e.userChoice; ui.setInstall(null); }); });
  if (ios && !installed && !/KAKAOTALK/i.test(navigator.userAgent)) ui.setInstall?.('ios');
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});

  // 메모리 부족 등으로 그래픽이 끊기면 새로 불러온다. 진행은 저장돼 있다.
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 400); });
  return {
    awake(on) { want = on; if (on) relock(); else { lock?.release().catch(() => {}); lock = null; } },
    fullscreen() { if (touch && !installed && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); },
  };
}
