// 카카오톡 안의 브라우저 도우미: 바깥 브라우저로 열기, 어디서나 되는 복사
export const KAKAO = /KAKAOTALK/i.test(navigator.userAgent);
export const openOutside = () => { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); };
export async function copyText(t, box = document.body) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* 옛 방식으로 */ }
  const e = document.createElement('textarea'); e.className = 'ghost'; e.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px'; e.value = t; e.readOnly = true; box.append(e); e.select(); e.setSelectionRange(0, t.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* 막힌 브라우저 */ }
  e.remove(); return ok;
}
