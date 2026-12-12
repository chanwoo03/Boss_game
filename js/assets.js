// =============================================================
//  이미지 불러오기
//  - assets 폴더에 정해진 이름의 PNG가 있으면 그 이미지를 쓰고,
//    없으면 null을 돌려줘서 game.js가 코드로 그린 그림을 대신 씁니다.
//  - 파일 이름 목록은 ASSETS_GPT.md 를 보세요.
// =============================================================
window.Assets = (() => {
  const images = {};       // 성공적으로 불러온 이미지들: { 'office/bg': Image, ... }
  const tried = [];        // 시도한 파일 목록 (몇 개가 적용됐는지 보여주기 위해)
  const boxes = {};        // 물건 이미지에서 '실제로 그려진 부분'의 사각형 { x, y, w, h } (투명 여백 제외)

  // 투명하지 않은 픽셀이 있는 범위를 찾음.
  // GPT 그림마다 여백이 달라서(볼펜은 가늘고 길고, 이어폰은 여백이 큼) 그냥 그리면 크기가 들쭉날쭉해짐.
  // file:// 로 열면 보안 정책 때문에 픽셀을 못 읽음 → 그때는 그림 전체를 씀
  function measure(img) {
    try {
      const w = img.naturalWidth, h = img.naturalHeight;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(img, 0, 0);
      const d = k.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (x1 < 0) return null;
      return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    } catch (e) { return null; }
  }

  function load(key, src) {
    tried.push(key);
    const img = new Image();
    img.onload = () => {
      images[key] = img;
      if (key.startsWith('items/')) boxes[key] = measure(img) || { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
    };
    img.onerror = () => { /* 파일이 없으면 조용히 넘어감 → 코드 그림 사용 */ };
    img.src = src;
  }

  // 설정 파일을 보고 필요한 모든 이미지 경로를 만들어서 불러옴
  function loadAll(cfg) {
    const poses = ['back', 'turn', 'normal', 'hurt', 'dizzy', 'shocked', 'angry', 'grab', 'worried', 'cry'];   // worried, cry: 없어도 됨 (멘탈 낮을 때 표정)
    cfg.maps.forEach(m => {
      load(`${m.id}/bg`, `assets/${m.id}/bg.png`);
      load(`${m.id}/cover`, `assets/${m.id}/cover.png`);
      poses.forEach(p => load(`${m.id}/boss_${p}`, `assets/${m.id}/boss_${p}.png`));
    });
    Object.keys(cfg.items).forEach(id => load(`items/${id}`, `assets/items/${id}.png`));
    ['fist', 'finger', 'hold', 'watergun'].forEach(h => load(`hands/${h}`, `assets/hands/${h}.png`));
  }

  return {
    loadAll,
    get: key => images[key] || null,
    box: key => boxes[key] || null,
    stats: () => ({ total: tried.length, loaded: Object.keys(images).length })
  };
})();
