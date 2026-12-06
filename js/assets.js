// =============================================================
//  이미지 불러오기
//  - assets 폴더에 정해진 이름의 PNG가 있으면 그 이미지를 쓰고,
//    없으면 null을 돌려줘서 game.js가 코드로 그린 그림을 대신 씁니다.
//  - 파일 이름 목록은 ASSETS_GPT.md 를 보세요.
// =============================================================
window.Assets = (() => {
  const images = {};       // 성공적으로 불러온 이미지들: { 'office/bg': Image, ... }
  const tried = [];        // 시도한 파일 목록 (몇 개가 적용됐는지 보여주기 위해)

  function load(key, src) {
    tried.push(key);
    const img = new Image();
    img.onload = () => { images[key] = img; };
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
    stats: () => ({ total: tried.length, loaded: Object.keys(images).length })
  };
})();
