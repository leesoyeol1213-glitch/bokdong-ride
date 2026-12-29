// 3D 인물을 대화창용 투명 이미지로 찍는다. 한 번 찍은 것은 다시 쓴다.
const ASPECT = 1.3; // 흔드는 손과 넓은 모자가 잘리지 않게 가로로 넉넉히
export function createPortraits(THREE, renderer, createPerson, size = 384) {
  const wide = Math.round(size * ASPECT);
  const cache = {}, people = {}, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, ASPECT, 0.1, 20);
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0xa89080, 2.1));
  const key = new THREE.DirectionalLight(0xfff0d8, 2.4); key.position.set(3, 4, 2.5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfe0ff, 1.3); rim.position.set(-3, 3, -2.5); scene.add(rim);
  const cv = document.createElement('canvas'); cv.width = wide; cv.height = size; const c2 = cv.getContext('2d');
  const gamma = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) { const v = i / 255; gamma[i] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }
  const box = new THREE.Box3();
  function shoot(who, mood) {
    const p = people[who] ||= createPerson(THREE, who), old = renderer.getRenderTarget(), color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    p.setMood(mood); p.update?.(0); scene.add(p.group); p.group.rotation.y = -0.32;
    p.group.updateMatrixWorld(true); box.setFromObject(p.group); const top = box.max.y, small = top < 1.1, face = p.group.userData.faceY || top - 0.42;
    // 강아지는 몸 전체, 사람은 가슴 위. 높은 모자나 가방, 넓은 챙이 있으면 그만큼 물러난다
    const low = small ? -0.03 : face - 0.57, h = small ? top * 1.12 : Math.min(1.3, Math.max(0.98, top + 0.03 - low, (box.max.z - box.min.z + 0.06) / ASPECT));
    const cy = low + h / 2, d = (h / 2) / Math.tan(THREE.MathUtils.degToRad(12)) + 0.2;
    cam.position.set(d, cy + 0.05, 0); cam.lookAt(0, cy, 0);
    const rt = new THREE.WebGLRenderTarget(wide, size, { samples: 4, type: THREE.HalfFloatType }), shadow = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
    const half = new Uint16Array(wide * size * 4);
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, wide, size, half);
    renderer.setRenderTarget(old); renderer.setClearColor(color, alpha); renderer.shadowMap.enabled = shadow; rt.dispose(); scene.remove(p.group);
    const f = THREE.DataUtils.fromHalfFloat, img = c2.createImageData(wide, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < wide; x++) {
      const i = ((size - 1 - y) * wide + x) * 4, o = (y * wide + x) * 4, a = Math.min(1, f(half[i + 3]));
      if (a > 0) for (let k = 0; k < 3; k++) img.data[o + k] = gamma[Math.min(255, Math.max(0, Math.round(f(half[i + k]) / a * 255)))];
      img.data[o + 3] = a * 255;
    }
    c2.putImageData(img, 0, 0); return cv.toDataURL('image/png');
  }
  return { // 대화에 필요한 것만 미리 찍는다
    prepare(lines) { for (const l of lines) { const m = l.mood || 'normal'; (cache[l.who] ||= {})[m] ||= shoot(l.who, m); } return cache; },
  };
}
