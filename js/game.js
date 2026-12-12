// =============================================================
//  상사 괴롭히기 - 게임 본체
//  구성: 1.기본 도구  2.소리  3.그리기  4.게임 규칙  5.입력  6.화면(UI)  7.메인 루프
// =============================================================
(() => {
'use strict';
const CFG = window.GAME_CONFIG;
const W = CFG.width, H = CFG.height;
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const $ = id => document.getElementById(id);
const FONT = '"Black Han Sans", "Noto Sans KR", sans-serif';

Assets.loadAll(CFG);

// ---------------------------------------------------------
// 1. 기본 도구
// ---------------------------------------------------------
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const srand = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }; // 항상 같은 값이 나오는 난수 (배경 건물용)

function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); }
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
function star(c, x, y, r, color) {
  c.fillStyle = color; c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
    c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  c.closePath(); c.fill();
}
// 대사 고르기: 맵 전용 대사가 있으면 그걸, 없으면 공통 대사
const line = kind => pick((S.map.lines && S.map.lines[kind]) || CFG.lines[kind]);

// 화면 크기 맞추기 (선명하게 보이도록 기기 픽셀 비율 반영)
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const r = cv.getBoundingClientRect();
  cv.width = Math.max(1, Math.round(r.width * dpr));
  cv.height = Math.max(1, Math.round(r.height * dpr));
}
const resizeObs = new ResizeObserver(resize);
resizeObs.observe(cv);

// ---------------------------------------------------------
// 2. 소리 (파일 없이 코드로 만든 효과음)
// ---------------------------------------------------------
const Snd = (() => {
  let ac = null, muted = false;
  function ensure() {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
  }
  function tone(freq, dur, type, vol, slide) {
    if (!ac || muted) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  function noise(dur, vol, freq) {
    if (!ac || muted) return;
    const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(ac.destination); s.start();
  }
  return {
    ensure,
    hit: force => { noise(0.12, 0.5, 700 + force * 200); tone(160 - force * 25, 0.15, 'sine', 0.35, -70); },
    whoosh: () => noise(0.16, 0.18, 2600),
    thud: () => noise(0.1, 0.25, 500),
    alert: () => { tone(880, 0.09, 'square', 0.08); setTimeout(() => tone(660, 0.14, 'square', 0.08), 100); },
    over: () => { tone(320, 0.6, 'sawtooth', 0.12, -220); },
    coin: () => tone(1200, 0.06, 'triangle', 0.08, 300),
    splash: () => noise(0.07, 0.1, 1800),
    ko: () => {                                                      // 기절: 뿌우우~ 내려가는 소리 + 띵
      tone(520, 0.9, 'triangle', 0.16, -380);
      setTimeout(() => { tone(1320, 0.5, 'sine', 0.12); tone(1980, 0.5, 'sine', 0.06); }, 750);
    },
    // 물건 재질마다 다른 부딪힘 소리 (config.js 의 snd)
    mat(k) {
      switch (k) {
        case 'paper':   noise(0.12, 0.14, 4200); break;                                         // 바스락
        case 'plastic': tone(1400, 0.05, 'square', 0.05); noise(0.06, 0.16, 2600); break;       // 딱
        case 'metal':   tone(880, 0.35, 'sine', 0.1); tone(1397, 0.28, 'sine', 0.06); break;    // 땡
        case 'can':     tone(1250, 0.2, 'sine', 0.08); tone(1870, 0.15, 'sine', 0.05); noise(0.05, 0.12, 3000); break;   // 깡
        case 'book':    noise(0.09, 0.38, 420); tone(110, 0.14, 'sine', 0.25, -40); break;      // 퍽 (둔탁)
        case 'splash':  noise(0.28, 0.24, 1300); noise(0.12, 0.12, 3600); break;               // 철퍽
        case 'slap':    noise(0.06, 0.5, 3300); break;                                          // 짝!
        case 'crash':   noise(0.3, 0.3, 2800); setTimeout(() => noise(0.16, 0.2, 5200), 60); break;   // 와장창
        case 'ball':    tone(240, 0.24, 'sine', 0.26, 340); break;                              // 뽀잉
        case 'twang':   tone(196, 0.45, 'triangle', 0.13, -24); tone(203, 0.45, 'triangle', 0.08, -30); break;   // 띠용~ (자가 떨림)
        case 'click':   tone(2300, 0.03, 'square', 0.05); noise(0.03, 0.1, 5000); break;        // 톡
        case 'soft':    noise(0.08, 0.22, 700); break;                                          // 폭
      }
    },
    combo: n => tone(520 + Math.min(n, 30) * 30, 0.09, 'triangle', 0.09),                      // 콤보가 오를수록 음이 높아짐
    ach: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.1), i * 90)),   // 빠바바밤
    sweep: () => { noise(0.25, 0.16, 3200); setTimeout(() => noise(0.2, 0.12, 2400), 140); },   // 빗자루 쓱싹
    uhoh: () => { tone(500, 0.18, 'triangle', 0.12, 260); setTimeout(() => tone(760, 0.22, 'triangle', 0.12, 120), 170); },   // 띠용? (돌아보기 시작)
    // 주변 사물 소리
    env(k) {
      switch (k) {
        case 'wind':     noise(1.7, 0.16, 900); setTimeout(() => noise(1.2, 0.1, 1700), 300); break;                      // 쏴아아
        case 'beam':     tone(2600, 0.6, 'sine', 0.05, 500); noise(0.05, 0.12, 4000); break;                              // 찌잉
        case 'fall':     tone(1300, 0.45, 'sine', 0.07, -800); break;                                                     // 휘이익
        case 'alarm':    for (let i = 0; i < 11; i++) setTimeout(() => tone(i % 2 ? 1760 : 2093, 0.1, 'square', 0.05), i * 110); break;   // 따르르릉
        case 'feedback': tone(1500, 1.1, 'sawtooth', 0.04, 900); tone(3000, 1.1, 'sine', 0.03, -200); break;            // 삐-익
        case 'howl':     tone(900, 1.1, 'sine', 0.08, 1700); tone(1800, 0.9, 'sine', 0.035, 900); break;                // 삐이이잉
        case 'music':    for (let i = 0; i < 6; i++) setTimeout(() => {                                                    // 쿵쿵 + 멜로디
                           tone(70, 0.18, 'sine', 0.35, -30); noise(0.05, 0.2, 300); tone([523, 659, 784, 659, 880, 1047][i], 0.15, 'square', 0.05);
                         }, i * 220); break;
      }
    },
    ctx: () => ac,
    toggle() { muted = !muted; Music.setMuted(muted); return muted; }
  };
})();

// ---------------------------------------------------------
// 3. 그리기
// ---------------------------------------------------------

// ---- 3-1. 배경 (이미지가 있으면 이미지, 없으면 코드 그림) ----
// scene: 코드 그림을 다른 맵과 같이 쓸 때 (교실 옆자리 → 교실 그림)
function drawBackground(c, map) {
  const img = Assets.get(`${map.id}/bg`);
  if (img) { c.drawImage(img, 0, 0, W, H); return; }
  const scene = map.scene || map.id;
  if (scene === 'office') bgOffice(c);
  else if (scene === 'lecture') bgLecture(c);
  else bgClassroom(c);
}

function bgOffice(c) {
  let g = c.createLinearGradient(0, 0, 0, 300);
  g.addColorStop(0, '#e6ece9'); g.addColorStop(1, '#c8d2ce');
  c.fillStyle = g; c.fillRect(0, 0, W, 300);
  for (let i = 0; i < 3; i++) {                                   // 형광등
    const x = 110 + i * 300;
    c.fillStyle = 'rgba(255,255,235,.22)';
    c.beginPath(); c.moveTo(x, 18); c.lineTo(x + 190, 18); c.lineTo(x + 240, 80); c.lineTo(x - 50, 80); c.fill();
    c.fillStyle = '#fbfbf2'; rr(c, x, 6, 190, 12, 4);
  }
  const wx = 390, wy = 52, ww = 380, wh = 205;                    // 창문
  c.fillStyle = '#8b989d'; rr(c, wx - 9, wy - 9, ww + 18, wh + 18, 4);
  g = c.createLinearGradient(0, wy, 0, wy + wh);
  g.addColorStop(0, '#94c9ea'); g.addColorStop(1, '#dcf0f8');
  c.fillStyle = g; c.fillRect(wx, wy, ww, wh);
  c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
  for (let i = 0; i < 10; i++) {
    const bw = 30 + srand(i) * 26, bh = 60 + srand(i + 9) * 120, bx = wx - 8 + i * 40;
    c.fillStyle = i % 2 ? '#7e95a5' : '#98adbb'; c.fillRect(bx, wy + wh - bh, bw, bh);
    c.fillStyle = 'rgba(255,255,255,.35)';
    for (let yy = wy + wh - bh + 8; yy < wy + wh - 6; yy += 14) for (let xx = bx + 5; xx < bx + bw - 6; xx += 10) c.fillRect(xx, yy, 5, 7);
  }
  c.restore();
  c.fillStyle = 'rgba(238,240,238,.93)';                          // 블라인드
  for (let y = wy; y < wy + wh * 0.4; y += 9) c.fillRect(wx, y, ww, 6);
  c.fillStyle = '#8b989d'; c.fillRect(wx + ww / 2 - 3, wy, 6, wh);
  c.fillStyle = '#fff'; circ(c, 200, 110, 30); c.strokeStyle = '#4b5557'; c.lineWidth = 4;   // 시계
  c.beginPath(); c.arc(200, 110, 30, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 3; c.beginPath(); c.moveTo(200, 110); c.lineTo(200, 90); c.moveTo(200, 110); c.lineTo(214, 116); c.stroke();
  c.fillStyle = '#9aa6a3'; c.fillRect(0, 294, W, 8);              // 걸레받이
  g = c.createLinearGradient(0, 302, 0, H);
  g.addColorStop(0, '#7f8e8f'); g.addColorStop(1, '#4f5b59');
  c.fillStyle = g; c.fillRect(0, 302, W, H - 302);
  c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1;
  for (let i = -7; i <= 7; i++) { c.beginPath(); c.moveTo(480 + i * 60, 302); c.lineTo(480 + i * 230, H); c.stroke(); }
  farDesk(c, 20, 262, 3); farDesk(c, 800, 262, 2);
  c.fillStyle = '#8a5a3c'; rr(c, 344, 262, 34, 40, 4);            // 화분
  c.fillStyle = '#3f7d4e'; ell(c, 352, 238, 16, 30); ell(c, 372, 244, 14, 26); ell(c, 360, 226, 12, 24);
}
function farDesk(c, x, y, n) {
  for (let i = 0; i < n; i++) {
    const mx = x + 14 + i * 100;
    c.fillStyle = '#2b3236'; rr(c, mx, y - 50, 72, 46, 4);
    c.fillStyle = '#5fa3c9'; rr(c, mx + 4, y - 46, 64, 38, 2);
    c.fillStyle = '#2b3236'; c.fillRect(mx + 32, y - 4, 8, 6);
  }
  c.fillStyle = '#bba78b'; c.fillRect(x, y, n * 100 + 10, 12);
  c.fillStyle = '#8597a3'; c.fillRect(x, y + 12, n * 100 + 10, 34);
}

function bgClassroom(c) {
  c.fillStyle = '#efe5cc'; c.fillRect(0, 0, W, 300);
  c.fillStyle = '#d9cba6'; c.fillRect(0, 0, W, 16);
  c.fillStyle = '#7a5434'; rr(c, 196, 62, 568, 196, 6);           // 칠판
  const g = c.createLinearGradient(0, 70, 0, 250);
  g.addColorStop(0, '#2f6049'); g.addColorStop(1, '#244b39');
  c.fillStyle = g; c.fillRect(208, 74, 544, 172);
  c.fillStyle = 'rgba(255,255,255,.55)'; c.font = `30px ${FONT}`; c.textAlign = 'left';
  c.fillText('수학 p.52', 236, 116); c.fillText('x² + 3x - 4 = 0', 236, 160);
  c.font = `24px ${FONT}`; c.fillText('오늘의 숙제: 문제집 3단원', 236, 206);
  c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(560, 100, 150, 3); c.fillRect(580, 130, 110, 3);
  c.fillStyle = '#6a4a2f'; c.fillRect(204, 246, 552, 10);          // 분필 받침
  c.fillStyle = '#fff'; c.fillRect(300, 241, 22, 5); c.fillStyle = '#f2c94c'; c.fillRect(330, 241, 18, 5);
  c.fillStyle = '#c99c5c'; rr(c, 34, 86, 136, 132, 4);             // 게시판
  [['#fff', 44, 96], ['#fde68a', 102, 104], ['#bfdbfe', 50, 150], ['#fff', 108, 156]].forEach(([col, x, y]) => {
    c.fillStyle = col; c.fillRect(x, y, 50, 46); c.fillStyle = '#d33'; circ(c, x + 25, y + 4, 3);
  });
  c.fillStyle = '#fff'; circ(c, 850, 96, 28); c.strokeStyle = '#333'; c.lineWidth = 4;
  c.beginPath(); c.arc(850, 96, 28, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 3; c.beginPath(); c.moveTo(850, 96); c.lineTo(850, 78); c.moveTo(850, 96); c.lineTo(838, 104); c.stroke();
  c.fillStyle = '#8a6a48'; c.fillRect(0, 294, W, 8);
  c.fillStyle = '#b98b5a'; c.fillRect(0, 302, W, H - 302);         // 나무 바닥
  c.strokeStyle = 'rgba(80,50,20,.18)'; c.lineWidth = 2;
  for (let y = 302; y < H; y += 26) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.fillStyle = '#8d6238'; c.fillRect(660, 268, 120, 16);          // 교탁
  c.fillStyle = '#a2744a'; c.fillRect(668, 284, 104, 56);
}

function bgLecture(c) {
  c.fillStyle = '#d8cfbf'; c.fillRect(0, 0, W, 320);
  c.fillStyle = '#a47148'; c.fillRect(0, 214, W, 106);             // 나무 벽판
  c.fillStyle = 'rgba(0,0,0,.12)'; for (let x = 40; x < W; x += 80) c.fillRect(x, 214, 2, 106);
  c.fillStyle = '#3a3a3a'; c.fillRect(250, 18, 460, 8);              // 스크린
  c.fillStyle = '#f8f9fa'; rr(c, 262, 26, 436, 200, 4);
  c.fillStyle = '#1c7ed6'; c.fillRect(262, 26, 436, 36);
  c.fillStyle = '#fff'; c.font = `22px ${FONT}`; c.textAlign = 'left'; c.fillText('경영학원론 · 7주차', 282, 52);
  c.fillStyle = '#343a40'; c.font = `19px ${FONT}`;
  c.fillText('• 수요와 공급의 법칙', 290, 100); c.fillText('• 기회비용 = 포기한 것 중 최선', 290, 136);
  c.fillStyle = '#e03131'; c.fillText('※ 중간고사 범위!!', 290, 180);
  c.fillStyle = '#2f9e44'; c.fillRect(60, 40, 76, 28);              // 비상구
  c.fillStyle = '#fff'; c.font = `15px ${FONT}`; c.fillText('비상구', 75, 60);
  const g = c.createLinearGradient(0, 320, 0, H);                    // 바닥
  g.addColorStop(0, '#5c677d'); g.addColorStop(1, '#3d4556');
  c.fillStyle = g; c.fillRect(0, 320, W, H - 320);
  c.fillStyle = '#7f5539'; c.fillRect(0, 316, W, 10);
  c.fillStyle = '#6f4518'; c.fillRect(740, 250, 110, 90);           // 교탁
  c.fillStyle = '#8b5e34'; c.fillRect(732, 244, 126, 12);
  c.strokeStyle = '#222'; c.lineWidth = 3; c.beginPath(); c.moveTo(770, 244); c.lineTo(760, 214); c.stroke();
}

// ---- 3-2. 엄폐물 (파티션 / 책 더미) ----
function drawCover(c, map, y) {
  const img = Assets.get(`${map.id}/cover`);
  const mapId = map.scene || map.id;
  if (img) {
    // 원래 비율대로 그리고, coverLine(숨는 기준선) 위치를 y에 맞춤
    const h = W * img.height / img.width, top = y - (map.coverLine ?? 0.08) * h;
    if (top + h < H) {
      // 그림 아래가 비면: 그림 아래쪽 띠(책상 서랍/다리 부분, 80~95%)를 늘려서 화면 끝까지 채움
      const sy = img.height * 0.8, sh = img.height * 0.15;
      c.fillStyle = '#1c1916'; c.fillRect(0, top + h * 0.8, W, H - top - h * 0.8);
      c.drawImage(img, 0, sy, img.width, sh, 0, top + h * 0.8, W, H - top - h * 0.8);
    }
    c.drawImage(img, 0, top, W, h);
    return;
  }
  if (mapId === 'office') {
    c.fillStyle = '#62798a'; c.fillRect(0, y, W, H - y);
    c.fillStyle = 'rgba(255,255,255,.05)';
    for (let yy = y + 10; yy < H; yy += 12) for (let xx = (yy / 12 % 2) * 6; xx < W; xx += 12) c.fillRect(xx, yy, 3, 3);
    c.fillStyle = '#4f6473'; c.fillRect(478, y, 5, H - y);
    c.fillStyle = '#ccd4d8'; rr(c, -10, y - 10, W + 20, 16, 6);
    c.fillStyle = '#fde047'; c.save(); c.translate(130, y + 40); c.rotate(-0.08); c.fillRect(0, 0, 54, 50); c.restore();
    c.fillStyle = '#f9a8d4'; c.save(); c.translate(196, y + 34); c.rotate(0.06); c.fillRect(0, 0, 50, 48); c.restore();
    c.fillStyle = '#333'; c.font = `14px ${FONT}`; c.textAlign = 'left';
    c.save(); c.translate(136, y + 64); c.rotate(-0.08); c.fillText('퇴사 D-?', 0, 0); c.restore();
  } else if (mapId === 'classroom') {
    const books = [['#c0392b', 150, 34], ['#2e86de', 140, 30], ['#f1c40f', 156, 28], ['#27ae60', 136, 32]];
    let by = y;
    books.forEach(([col, w, h], i) => {                          // 책 더미
      by -= h; c.fillStyle = col; rr(c, 70 + i * 6, by, w, h, 3);
      c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(70 + i * 6 + 6, by + h / 2 - 2, w - 24, 4);
    });
    c.fillStyle = '#c9925a'; c.fillRect(0, y, W, 26);              // 책상 윗면
    c.fillStyle = '#a5713f'; c.fillRect(0, y + 26, W, H - y);
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, y + 26, W, 6);
    c.fillStyle = '#7e57c2'; rr(c, 700, y - 22, 140, 24, 10);      // 필통
  } else if (mapId === 'lecture') {
    c.fillStyle = '#adb5bd'; rr(c, 90, y - 112, 196, 116, 8);       // 노트북 뒷면
    c.fillStyle = '#ced4da'; circ(c, 188, y - 56, 13);
    c.fillStyle = 'rgba(255,255,255,.75)';                         // 아이스 커피
    c.beginPath(); c.moveTo(690, y - 74); c.lineTo(742, y - 74); c.lineTo(735, y); c.lineTo(697, y); c.fill();
    c.fillStyle = '#3b1f0e'; c.beginPath(); c.moveTo(693, y - 56); c.lineTo(739, y - 56); c.lineTo(735, y - 2); c.lineTo(697, y - 2); c.fill();
    c.fillStyle = '#2b8a3e'; c.fillRect(720, y - 100, 5, 30);
    c.fillStyle = '#e9ecef'; c.fillRect(0, y, W, 22);               // 긴 강의실 책상
    c.fillStyle = '#868e96'; c.fillRect(0, y + 22, W, H - y);
    c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(0, y + 22, W, 6);
  }
}

// 상사 앞에 놓이는 물건 (교실 옆자리: 짝꿍 책상 → 하반신을 가림)
function drawFrontProp(c, map) {
  if (map.id !== 'seatmate') return;
  c.fillStyle = '#d3a069'; c.beginPath(); c.moveTo(452, 372); c.lineTo(812, 372); c.lineTo(826, 392); c.lineTo(438, 392); c.fill();
  c.fillStyle = '#a5713f'; c.fillRect(446, 392, 372, H - 392);
  c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(446, 392, 372, 6);
  c.fillStyle = '#fff'; c.save(); c.translate(520, 366); c.rotate(-0.05); c.fillRect(0, 0, 90, 12); c.restore();   // 공책
  c.fillStyle = '#f2c94c'; c.save(); c.translate(640, 368); c.rotate(0.2); c.fillRect(0, 0, 60, 5); c.restore();   // 연필
}

// ---- 3-3. 상사 그리기 ----
// 기준: 발 중앙이 (0,0), 머리 꼭대기가 약 -270
function drawBossProc(c, ch, facing, expr, t, state) {
  const suit = ch.suit, skin = ch.skin;
  const dark = 'rgba(0,0,0,.25)';
  c.fillStyle = '#26262b'; rr(c, -42, -92, 36, 90, 8); rr(c, 6, -92, 36, 90, 8);   // 다리
  c.fillStyle = '#141414'; ell(c, -24, -4, 26, 9); ell(c, 24, -4, 26, 9);          // 신발

  // 팔 각도: 0이면 아래로 축 늘어짐
  let la = 0.15, ra = -0.15;
  if (facing === 'back' && state === 'working') ra = ch.young ? -0.7 + Math.sin(t * 9) * 0.12 : -2.5 + Math.sin(t * 7) * 0.18;   // 일하는 척(필기/판서/통화)
  if (facing === 'front') {
    if (expr === 'hurt') { la = 0.55; ra = -0.55; }
    if (expr === 'dizzy') { la = 0.9 + Math.sin(t * 9) * 0.3; ra = -0.9 - Math.sin(t * 9) * 0.3; }
    if (expr === 'shocked') { la = 2.6; ra = -2.6; }
    if (expr === 'angry') { la = 0.35 + Math.sin(t * 20) * 0.08; ra = -0.35 - Math.sin(t * 20) * 0.08; }
  }
  const arm = (sx, a) => {
    c.save(); c.translate(sx, -182); c.rotate(a);
    c.fillStyle = suit; rr(c, -13, -4, 26, 92, 12);
    c.fillStyle = skin; circ(c, 0, 94, 12);
    c.restore();
  };
  if (state !== 'grab') { arm(-64, la); arm(64, ra); }   // 멱살 잡을 때 팔은 drawGrabber가 따로 그림

  c.fillStyle = suit;                                              // 몸통
  c.beginPath(); c.moveTo(-64, -190); c.quadraticCurveTo(0, -200, 64, -190);
  c.lineTo(58, -86); c.lineTo(-58, -86); c.closePath(); c.fill();
  if (facing !== 'back') {
    c.fillStyle = '#f5f5f5'; c.beginPath(); c.moveTo(-20, -192); c.lineTo(20, -192); c.lineTo(0, -140); c.closePath(); c.fill();
    c.fillStyle = ch.tie; c.beginPath(); c.moveTo(-6, -186); c.lineTo(6, -186); c.lineTo(10, -128); c.lineTo(0, -116); c.lineTo(-10, -128); c.closePath(); c.fill();
    c.fillStyle = dark; c.fillRect(-2, -140, 4, 52);
    c.fillStyle = '#d9d9d9'; circ(c, 0, -112, 3); circ(c, 0, -96, 3);
  } else {
    c.fillStyle = dark; c.fillRect(-2, -150, 4, 64);
  }
  c.fillStyle = skin; c.fillRect(-12, -200, 24, 14);              // 목

  const hx = 0, hy = -224, R = 46;                                 // 머리
  if (facing === 'back') {
    c.fillStyle = skin; circ(c, -45, hy + 4, 9); circ(c, 45, hy + 4, 9); circ(c, hx, hy, R);
    drawHair(c, ch, 'back', hx, hy, R);
    return;
  }
  if (facing === 'turn') {                                         // 반쯤 돌아보는 중
    c.fillStyle = skin; circ(c, -38, hy + 4, 9); circ(c, hx, hy, R);
    drawHair(c, ch, 'turn', hx, hy, R);
    c.fillStyle = '#222'; ell(c, 26, hy - 2, 4.5, 6);
    c.strokeStyle = '#222'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(16, hy - 18); c.lineTo(36, hy - 22); c.stroke();
    c.beginPath(); c.moveTo(26, hy + 24); c.lineTo(38, hy + 22); c.stroke();
    if (ch.glasses) { c.lineWidth = 2.5; c.beginPath(); c.arc(26, hy - 2, 12, 0, Math.PI * 2); c.stroke(); }
    return;
  }
  c.fillStyle = skin; circ(c, -46, hy + 4, 9); circ(c, 46, hy + 4, 9); circ(c, hx, hy, R);
  if (expr === 'angry') { c.fillStyle = 'rgba(230,40,30,.35)'; circ(c, hx, hy, R); }
  drawHair(c, ch, 'front', hx, hy, R);
  drawFace(c, expr, hx, hy, t);
  if (ch.glasses) {
    c.strokeStyle = '#1d1d1d'; c.lineWidth = 2.5;
    c.beginPath(); c.arc(hx - 17, hy - 2, 13, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(hx + 17, hy - 2, 13, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(hx - 4, hy - 2); c.lineTo(hx + 4, hy - 2); c.stroke();
  }
}

function drawHair(c, ch, view, hx, hy, R) {
  c.fillStyle = ch.hairColor;
  if (ch.hair === 'bald') {
    if (view === 'back') { c.beginPath(); c.arc(hx, hy, R, 0.15 * Math.PI, 0.85 * Math.PI); c.lineTo(hx - R * 0.95, hy - 4); c.quadraticCurveTo(hx, hy + 14, hx + R * 0.95, hy - 4); c.fill(); }
    else { ell(c, hx - 40, hy - 10, 10, 16); ell(c, hx + 40, hy - 10, 10, 16); }
    c.fillStyle = 'rgba(255,255,255,.45)'; ell(c, hx - 12, hy - 32, 12, 6);  // 반짝이는 정수리
  } else if (ch.hair === 'neat') {
    if (view === 'back') { c.beginPath(); c.arc(hx, hy, R + 2, Math.PI * 0.95, Math.PI * 2.05); c.lineTo(hx + R, hy + 18); c.quadraticCurveTo(hx, hy + 32, hx - R, hy + 18); c.closePath(); c.fill(); }
    else { c.beginPath(); c.arc(hx, hy - 4, R + 2, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(hx + 10, hy - 26, hx - 30, hy - 20); c.closePath(); c.fill(); }
  } else if (ch.hair === 'student') {                              // 짧은 학생 머리
    if (view === 'back') { circ(c, hx, hy - 2, R + 1); }
    else { c.beginPath(); c.arc(hx, hy - 4, R + 2, Math.PI * 1.0, Math.PI * 2.0); c.closePath(); c.fill(); }
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.1 + i * 0.13);
      c.beginPath(); c.moveTo(hx + Math.cos(a) * (R - 4), hy - 4 + Math.sin(a) * (R - 4));
      c.lineTo(hx + Math.cos(a + 0.07) * (R + 14), hy - 4 + Math.sin(a + 0.07) * (R + 14));
      c.lineTo(hx + Math.cos(a + 0.16) * (R - 4), hy - 4 + Math.sin(a + 0.16) * (R - 4)); c.fill();
    }
  } else {
    const n = view === 'back' ? 14 : 9, start = view === 'back' ? 0.85 : 1.0, end = view === 'back' ? 2.15 : 2.0;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (start + (end - start) * i / (n - 1));
      circ(c, hx + Math.cos(a) * R * 0.92, hy - 4 + Math.sin(a) * R * 0.92, 14);
    }
    if (view === 'back') circ(c, hx, hy - 4, R * 0.8);
  }
}

function drawFace(c, expr, hx, hy, t) {
  const ex = 17, ey = hy - 2, my = hy + 24;
  c.strokeStyle = '#222'; c.fillStyle = '#222'; c.lineWidth = 3; c.lineCap = 'round';
  const brow = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  if (expr === 'normal') {
    ell(c, hx - ex, ey, 4.5, 5.5); ell(c, hx + ex, ey, 4.5, 5.5);
    brow(hx - 27, ey - 16, hx - 9, ey - 13); brow(hx + 9, ey - 13, hx + 27, ey - 16);
    brow(hx - 10, my, hx + 10, my);
  } else if (expr === 'hurt') {
    brow(hx - 23, ey - 5, hx - 13, ey); brow(hx - 13, ey, hx - 23, ey + 5);     // > <
    brow(hx + 23, ey - 5, hx + 13, ey); brow(hx + 13, ey, hx + 23, ey + 5);
    brow(hx - 27, ey - 12, hx - 10, ey - 20); brow(hx + 10, ey - 20, hx + 27, ey - 12);
    c.fillStyle = '#5a1a1a'; ell(c, hx, my + 2, 11, 9); c.fillStyle = '#e57373'; ell(c, hx, my + 7, 6, 3);
    c.fillStyle = '#7cc7ff'; c.beginPath(); c.moveTo(hx + 40, hy - 34); c.quadraticCurveTo(hx + 48, hy - 20, hx + 40, hy - 16); c.quadraticCurveTo(hx + 32, hy - 20, hx + 40, hy - 34); c.fill();
  } else if (expr === 'dizzy') {
    [-ex, ex].forEach(dx => {                                      // 빙글빙글 눈
      c.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.3) {
        const r = a * 1.1, x = hx + dx + Math.cos(a + t * 8) * r, y = ey + Math.sin(a + t * 8) * r;
        a === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
      }
      c.lineWidth = 2; c.stroke();
    });
    c.lineWidth = 3; c.beginPath();
    for (let x = -12; x <= 12; x += 3) c.lineTo(hx + x, my + Math.sin(x * 0.8 + t * 10) * 3);
    c.stroke();
  } else if (expr === 'shocked') {
    c.fillStyle = '#fff'; circ(c, hx - ex, ey, 9); circ(c, hx + ex, ey, 9);
    c.lineWidth = 2; c.beginPath(); c.arc(hx - ex, ey, 9, 0, 7); c.stroke(); c.beginPath(); c.arc(hx + ex, ey, 9, 0, 7); c.stroke();
    c.fillStyle = '#222'; circ(c, hx - ex, ey, 3); circ(c, hx + ex, ey, 3);
    c.lineWidth = 3; brow(hx - 28, ey - 22, hx - 10, ey - 25); brow(hx + 10, ey - 25, hx + 28, ey - 22);
    c.fillStyle = '#5a1a1a'; ell(c, hx, my + 3, 8, 11);
    c.fillStyle = 'rgba(120,190,255,.8)'; c.fillRect(hx - ex - 3, ey + 9, 6, 26); c.fillRect(hx + ex - 3, ey + 9, 6, 26);
  } else if (expr === 'worried' || expr === 'cry') {                   // 멘탈 2단계(걱정) / 3단계(울음)
    brow(hx - 27, ey - 12, hx - 9, ey - 19); brow(hx + 9, ey - 19, hx + 27, ey - 12);   // 八자 눈썹
    if (expr === 'worried') {
      ell(c, hx - ex, ey, 3.5, 4.5); ell(c, hx + ex, ey, 3.5, 4.5);
      c.beginPath(); for (let x = -10; x <= 10; x += 2.5) c.lineTo(hx + x, my + (x / 2.5 % 2 ? 2 : -2)); c.stroke();
      c.fillStyle = '#7cc7ff'; c.beginPath(); c.moveTo(hx + 40, hy - 34); c.quadraticCurveTo(hx + 48, hy - 20, hx + 40, hy - 16); c.quadraticCurveTo(hx + 32, hy - 20, hx + 40, hy - 34); c.fill();
    } else {
      c.beginPath(); c.arc(hx - ex, ey + 2, 6, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      c.beginPath(); c.arc(hx + ex, ey + 2, 6, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      c.fillStyle = '#5a1a1a'; ell(c, hx, my + 4, 12, 8 + Math.sin(t * 12) * 2);
      c.fillStyle = 'rgba(120,190,255,.85)'; const tl = 22 + Math.sin(t * 6) * 6;
      c.fillRect(hx - ex - 3, ey + 4, 6, tl); c.fillRect(hx + ex - 3, ey + 4, 6, tl);
    }
  } else if (expr === 'angry') {
    ell(c, hx - ex, ey + 1, 5, 3.5); ell(c, hx + ex, ey + 1, 5, 3.5);
    c.lineWidth = 5; brow(hx - 28, ey - 18, hx - 8, ey - 8); brow(hx + 8, ey - 8, hx + 28, ey - 18);
    c.fillStyle = '#fff'; rr(c, hx - 14, my - 6, 28, 13, 3);
    c.lineWidth = 2; c.strokeRect(hx - 14, my - 6, 28, 13); brow(hx - 14, my, hx + 14, my);
    c.strokeStyle = '#d32f2f'; c.lineWidth = 3;                     // 이마 핏줄
    brow(hx + 20, hy - 36, hx + 30, hy - 28); brow(hx + 30, hy - 36, hx + 20, hy - 28);
  }
  c.lineCap = 'butt';
}

// 상사 위치
function bossGeom() { const p = S.map.bossPos; return { x: p.x + (S.boss ? S.boss.ox : 0), y: p.y, s: p.scale }; }

// 클릭한 곳이 상사의 머리인지 몸인지 판정
function hitPart(px, py) {
  if (py > (S.map.hitMaxY || Infinity)) return null;              // 책상에 가려진 부분
  const g = bossGeom(), lx = (px - g.x) / g.s, ly = (py - g.y) / g.s;
  if (lx * lx + (ly + 224) * (ly + 224) <= 52 * 52) return 'head';
  if (lx >= -72 && lx <= 72 && ly >= -198 && ly <= -2) return 'body';
  return null;
}

// 가슴에 다는 명찰 (상사 기준 좌표: 발 중앙이 0,0)
function drawNameTag(c, name) {
  c.save(); c.translate(40, -160); c.rotate(-0.06);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-27, -10, 56, 24);
  c.fillStyle = '#fff'; c.fillRect(-28, -12, 56, 24);
  c.fillStyle = '#1c7ed6'; c.fillRect(-28, -12, 56, 5);
  c.strokeStyle = '#1b1b1b'; c.lineWidth = 1.5; c.strokeRect(-28, -12, 56, 24);
  let size = 13; c.font = `${size}px ${FONT}`;
  while (c.measureText(name).width > 50 && size > 6) { size -= 1; c.font = `${size}px ${FONT}`; }   // 긴 이름은 글자 축소
  c.fillStyle = '#1b1b1b'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(name, 0, 3); c.textBaseline = 'alphabetic';
  c.restore();
}

function drawBoss(c) {
  const b = S.boss, g = bossGeom();
  const fz = b.state === 'fainted' ? faintPose(b) : null;          // 기절해서 쓰러지는 중
  c.fillStyle = 'rgba(0,0,0,.2)';                                    // 그림자 (누우면 길어짐)
  ell(c, g.x + (fz ? fz.flat * 20 * g.s : 0), g.y, 72 * g.s * (1 + (fz ? fz.flat * 1.4 : 0)), 12 * g.s);
  const ang = b.wobA * Math.sin(b.wobT * 16) * Math.exp(-b.wobT * 3.2);   // 휘청거림
  c.save();
  const stage = fz ? 1 : mentalStage();
  const step = Math.sin(b.walkT * 9) * b.walk;                       // 걷는 중: 통통 + 좌우로 살짝 기울기
  const shiver = (stage === 3 ? Math.sin(S.t * 45) * 1.5 : 0) + (b.coldT > 0 ? Math.sin(S.t * 70) * 2.5 : 0);   // 3단계, 추울 때: 덜덜 떪
  c.translate(g.x + b.kx * g.s + shiver, g.y - Math.abs(step) * 5 * g.s);
  c.rotate(ang + step * 0.035);                                      // 3단계: 덜덜 떪
  c.scale(g.s * (1 + b.sq * 0.6), g.s * (1 - b.sq) * (fz ? 1 : 1 + Math.sin(S.t * 2.2) * 0.008));   // 맞으면 찌그러짐, 평소엔 숨쉬기
  if (fz) { c.translate(fz.x, fz.y); c.rotate(fz.rot); }
  let expr = b.expr;                                                 // 멘탈이 떨어지면 평소 표정이 바뀜
  if (b.facing === 'front' && expr === 'normal' && stage >= 2) expr = stage === 3 ? 'cry' : 'worried';
  const pose = b.facing === 'back' ? 'back' : b.facing === 'turn' ? 'turn' : expr;
  let img = Assets.get(`${S.map.id}/boss_${pose}`), overlay = false;
  if (!img && (pose === 'worried' || pose === 'cry')) { img = Assets.get(`${S.map.id}/boss_normal`); overlay = !!img; }   // 전용 그림이 없으면 기본 그림 + 효과
  if (img) c.drawImage(img, -94, -282, 188, 282);
  else drawBossProc(c, S.map.boss, b.facing, expr, S.t, b.state);
  if (overlay || (img && b.facing === 'front' && stage === 3 && !Assets.get(`${S.map.id}/boss_cry`))) drawMoodFx(c, stage);
  if (b.facing === 'front') drawNameTag(c, targetName(S.map));        // 정면일 때만 명찰
  S.marks.forEach(m => {                                           // 반창고 / 멍
    c.globalAlpha = clamp(m.life / 2, 0, 1);
    if (m.type === 'bandage') {
      c.save(); c.translate(m.lx, m.ly); c.rotate(0.6);
      c.fillStyle = '#f0c896'; rr(c, -14, -5, 28, 10, 4); c.rotate(-1.2); rr(c, -14, -5, 28, 10, 4);
      c.restore();
    } else if (m.type === 'stain') {                                 // 액체 얼룩 + 흘러내림
      c.globalAlpha *= 0.6; c.fillStyle = m.color;
      ell(c, m.lx, m.ly, m.r, m.r * 0.7); ell(c, m.lx + m.r * 0.6, m.ly - m.r * 0.3, m.r * 0.4, m.r * 0.35);
      const drip = Math.min(1, (14 - m.life) / 2);
      c.fillRect(m.lx - m.r * 0.4, m.ly, 4, m.r * 1.1 * drip); c.fillRect(m.lx + m.r * 0.3, m.ly, 3.5, m.r * 0.7 * drip);
    } else if (m.type === 'print') {                                 // 신발 자국
      c.save(); c.translate(m.lx, m.ly); c.rotate(m.rot); c.globalAlpha *= 0.55; c.fillStyle = '#5c4a3a';
      ell(c, 0, -8, 11, 15); ell(c, 0, 14, 8, 9);
      c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = -14; i < 0; i += 5) c.fillRect(-8, i, 16, 1.5);
      c.restore();
    } else if (m.type === 'ink') {                                   // 잉크 점
      c.fillStyle = 'rgba(28,126,214,.75)'; circ(c, m.lx, m.ly, 4); circ(c, m.lx + 6, m.ly + 3, 2); circ(c, m.lx - 4, m.ly + 5, 1.5);
    } else { c.fillStyle = 'rgba(120,60,160,.55)'; ell(c, m.lx, m.ly, 11, 8); }
    c.globalAlpha = 1;
  });
  b.stuck.forEach(st => drawItem(c, 'postit', st.lx, st.ly, 30, st.rot + Math.sin(S.t * 3 + st.ph) * 0.06));   // 붙은 포스트잇 (살랑)
  if (b.wetT > 0) {                                                  // 물풍선 맞고 흠뻑: 물방울이 뚝뚝
    c.fillStyle = 'rgba(116,192,252,.8)';
    for (let i = 0; i < 4; i++) { const yy = ((S.t * 120 + i * 37) % 110); circ(c, -40 + i * 26, -200 + yy, 3); }
  }
  if (b.coldT > 0 && !fz) {                                         // 에어컨 바람: 머리에 서리가 내려앉음
    c.globalAlpha = clamp(b.coldT, 0, 1) * 0.85; c.fillStyle = '#e7f5ff';
    ell(c, 0, -268, 44, 11); ell(c, -26, -262, 14, 8); ell(c, 24, -263, 16, 8);
    c.fillStyle = '#a5d8ff'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 15 - 4, -262); c.lineTo(i * 15 + 4, -262); c.lineTo(i * 15, -248 + (i % 2) * 4); c.fill(); }
    c.globalAlpha = 1;
  }
  if (b.starT > 0) for (let i = 0; i < 3; i++) {                    // 머리 위 별
    const a = S.t * 5 + i * 2.1;
    star(c, Math.cos(a) * 48, -282 + Math.sin(a) * 12, 10, '#ffd43b');
  }
  c.restore();
}

// 멘탈 단계 효과 (이미지 위에 덧그림): 2 = 식은땀 + 이마 그늘, 3 = 눈물 + 우울한 줄
function drawMoodFx(c, stage) {
  c.fillStyle = 'rgba(70,40,140,.22)';
  for (let i = -3; i <= 3; i++) c.fillRect(i * 9 - 2, -268, 4, stage === 3 ? 34 : 20);
  c.fillStyle = '#7cc7ff';
  const drop = (x, y) => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y + 14, x, y + 18); c.quadraticCurveTo(x - 8, y + 14, x, y); c.fill(); };
  drop(44, -262 + (S.t * 30) % 20);
  if (stage === 3) {
    drop(-46, -250 + (S.t * 24 + 9) % 20);
    c.fillStyle = 'rgba(120,190,255,.85)'; const tl = 26 + Math.sin(S.t * 6) * 8;   // 주르륵
    c.fillRect(-21, -222, 6, tl); c.fillRect(15, -222, 6, tl);
  }
}

// ---- 3-4. 물건 / 손 ----
// 물건 크기(px) = 실제 길이(cm) 기준. config.js 의 itemSize 참고
function itemPx(id) {                     // 상대에게 도착했을 때 (상대가 가까이 있는 맵일수록 큼)
  const z = CFG.itemSize;
  return Math.max(z.minPx, CFG.items[id].cm * z.pxPerCm) * S.map.bossPos.scale;
}
function itemHandPx(id) {                 // 내 손에 들고 있을 때 (눈앞이라 큼)
  const z = CFG.itemSize;
  return clamp(CFG.items[id].cm * z.handPxPerCm, z.handMin, z.handMax);
}
// 바닥에 누웠을 때: 세로로 긴 그림(우산, 볼펜)은 옆으로 눕히고, 나머지는 거의 그대로
function isTall(id) { const b = Assets.box(`items/${id}`); return !!b && b.h > b.w * 1.15; }
function restRot(id) { return (isTall(id) ? (Math.random() < 0.5 ? -1 : 1) * Math.PI / 2 : 0) + rand(-0.2, 0.2); }
function restHalf(id, size) {             // 누웠을 때 가운데에서 바닥까지 거리 = 짧은 쪽 길이의 절반
  const b = Assets.box(`items/${id}`);
  return b ? size * Math.min(b.w, b.h) / Math.max(b.w, b.h) / 2 : size * 0.3;
}
function drawItem(c, id, x, y, size, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0);
  const img = Assets.get(`items/${id}`);
  if (img) {                                                       // size = 실제로 그려진 부분의 긴 쪽 길이
    const b = Assets.box(`items/${id}`) || { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
    const k = size / Math.max(b.w, b.h), w = b.w * k, h = b.h * k;
    c.drawImage(img, b.x, b.y, b.w, b.h, -w / 2, -h / 2, w, h); c.restore(); return;
  }
  const k = size / 40; c.scale(k, k);
  if (id === 'paper') {
    c.fillStyle = '#f7f7f2'; c.beginPath();
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, r = 17 + (i % 3) * 3; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.fill(); c.strokeStyle = '#b5b5ad'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-10, -6); c.lineTo(4, 2); c.lineTo(-2, 12); c.moveTo(8, -12); c.lineTo(2, -2); c.stroke();
  } else if (id === 'stapler') {
    c.fillStyle = '#333'; rr(c, -20, 4, 40, 10, 3);
    c.fillStyle = '#c0392b'; rr(c, -20, -8, 38, 12, 5); c.fillStyle = '#888'; c.fillRect(14, 2, 6, 4);
  } else if (id === 'coffee') {
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-12, -14); c.lineTo(12, -14); c.lineTo(9, 18); c.lineTo(-9, 18); c.closePath(); c.fill();
    c.fillStyle = '#8d5b3a'; c.fillRect(-12, -2, 23, 10);
    c.fillStyle = '#3b3b3b'; rr(c, -14, -20, 28, 7, 3);
  } else if (id === 'chalk') {
    c.fillStyle = '#fbfbf8'; rr(c, -18, -5, 36, 10, 5); c.fillStyle = '#ddd'; c.fillRect(12, -5, 6, 10);
  } else if (id === 'eraser') {
    c.fillStyle = '#b07a43'; rr(c, -20, -10, 40, 12, 3); c.fillStyle = '#3c3c3c'; c.fillRect(-20, 2, 40, 9);
    c.fillStyle = '#f2f2f2'; c.fillRect(-20, 9, 40, 3);
  } else if (id === 'slipper') {
    c.fillStyle = '#f2f2f2'; ell(c, 0, 0, 20, 11); c.fillStyle = '#3b82f6'; c.beginPath(); c.ellipse(-4, 0, 11, 11, 0, -Math.PI / 2, Math.PI / 2); c.fill();
  } else if (id === 'pencil') {
    c.fillStyle = '#f2c94c'; c.fillRect(-14, -4, 28, 8);
    c.fillStyle = '#f4d7b0'; c.beginPath(); c.moveTo(14, -4); c.lineTo(22, 0); c.lineTo(14, 4); c.fill();
    c.fillStyle = '#333'; c.beginPath(); c.moveTo(19, -1.5); c.lineTo(22, 0); c.lineTo(19, 1.5); c.fill();
    c.fillStyle = '#bbb'; c.fillRect(-18, -4, 4, 8); c.fillStyle = '#f08ca0'; rr(c, -23, -4, 6, 8, 2);
  } else if (id === 'rubber') {
    c.fillStyle = '#fafafa'; rr(c, -16, -9, 32, 18, 3); c.fillStyle = '#2f6fdb'; c.fillRect(-4, -9, 20, 18);
    c.fillStyle = '#fff'; c.font = `bold 8px ${FONT}`; c.textAlign = 'center'; c.fillText('MONO', 6, 3);
  } else if (id === 'pencase') {
    c.fillStyle = '#7e57c2'; rr(c, -20, -10, 40, 20, 9); c.fillStyle = '#5e35b1'; c.fillRect(-18, -2, 36, 3);
    c.fillStyle = '#ddd'; rr(c, 12, -4, 6, 6, 2);
  } else if (id === 'pen') {
    c.fillStyle = '#1c4fd8'; rr(c, -18, -3.5, 32, 7, 3); c.fillStyle = '#ddd'; c.beginPath(); c.moveTo(14, -3); c.lineTo(21, 0); c.lineTo(14, 3); c.fill();
    c.fillStyle = '#0f2f8a'; c.fillRect(-14, -6, 12, 3);
  } else if (id === 'mouse') {
    c.fillStyle = '#e9ecef'; ell(c, 0, 2, 13, 18); c.strokeStyle = '#868e96'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(0, -16); c.lineTo(0, -2); c.moveTo(-13, -2); c.lineTo(13, -2); c.stroke();
    c.fillStyle = '#495057'; rr(c, -2, -12, 4, 7, 2); c.strokeStyle = '#495057'; c.beginPath(); c.moveTo(0, -16); c.quadraticCurveTo(4, -24, 10, -22); c.stroke();
  } else if (id === 'keyboard') {
    c.fillStyle = '#343a40'; rr(c, -24, -9, 48, 18, 3); c.fillStyle = '#868e96';
    for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) c.fillRect(-22 + k * 5.6, -7 + r * 5, 4.4, 3.6);
  } else if (id === 'plane') {
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(20, 0); c.lineTo(-18, -12); c.lineTo(-10, 0); c.closePath(); c.fill();
    c.fillStyle = '#dee2e6'; c.beginPath(); c.moveTo(20, 0); c.lineTo(-18, 12); c.lineTo(-10, 0); c.closePath(); c.fill();
    c.strokeStyle = '#adb5bd'; c.lineWidth = 1; c.beginPath(); c.moveTo(20, 0); c.lineTo(-10, 0); c.stroke();
  } else if (id === 'balloon') {
    c.fillStyle = '#4dabf7'; ell(c, 0, -2, 15, 17); c.fillStyle = 'rgba(255,255,255,.55)'; ell(c, -5, -8, 4, 6);
    c.fillStyle = '#1c7ed6'; c.beginPath(); c.moveTo(-3, 15); c.lineTo(3, 15); c.lineTo(0, 19); c.fill();
  } else if (id === 'textbook') {
    c.fillStyle = '#e8590c'; rr(c, -18, -14, 36, 28, 3); c.fillStyle = '#fff'; c.fillRect(14, -12, 4, 24);
    c.fillStyle = '#fff'; c.font = `bold 9px ${FONT}`; c.textAlign = 'center'; c.fillText('수학', -2, 3);
  } else if (id === 'milk') {
    c.fillStyle = '#fff'; c.fillRect(-11, -8, 22, 24); c.fillStyle = '#e9ecef'; c.beginPath(); c.moveTo(-11, -8); c.lineTo(0, -18); c.lineTo(11, -8); c.fill();
    c.fillStyle = '#4dabf7'; c.fillRect(-11, 2, 22, 8); c.fillStyle = '#fff'; c.font = `bold 7px ${FONT}`; c.textAlign = 'center'; c.fillText('우유', 0, 9);
  } else if (!drawItemMore(c, id) && (id === 'fist' || id === 'finger' || id === 'watergun')) {
    drawHandShape(c, id, 0, 4, Assets.get(`hands/${id}`) ? 0.22 : 0.36);   // 이미지는 여백이 있어서 작게
  }
  c.restore();
}

// 추가 물건들 (코드 그림, 40x40 기준). 그렸으면 true
function drawItemMore(c, id) {
  const poly = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
  const txt = (t, x, y, px, col) => { c.fillStyle = col; c.font = `bold ${px}px ${FONT}`; c.textAlign = 'center'; c.fillText(t, x, y); };
  switch (id) {
    case 'postit': c.save(); c.rotate(0.15); c.fillStyle = '#fab005'; rr(c, -16, -16, 32, 32, 2); c.restore();
      c.fillStyle = '#ffe066'; rr(c, -16, -16, 32, 32, 2); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-10, -6, 20, 2); c.fillRect(-10, 0, 14, 2); break;
    case 'binder': c.fillStyle = '#1971c2'; rr(c, -14, -19, 28, 38, 3); c.fillStyle = '#0b4f8a'; c.fillRect(-14, -19, 7, 38);
      c.fillStyle = '#fff'; c.fillRect(-3, -12, 14, 10); circ(c, -10.5, 8, 2.5); break;
    case 'calculator': c.fillStyle = '#495057'; rr(c, -13, -18, 26, 36, 4); c.fillStyle = '#b2f2bb'; c.fillRect(-9, -14, 18, 8);
      c.fillStyle = '#dee2e6'; for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) c.fillRect(-9 + k * 6.5, -3 + r * 5, 5, 3.6); break;
    case 'cupnoodle': poly([[-14, -12], [14, -12], [11, 18], [-11, 18]], '#fff'); c.fillStyle = '#e03131'; c.fillRect(-13, -4, 26, 11);
      c.fillStyle = '#e9ecef'; ell(c, 0, -13, 15, 4); txt('라면', 0, 4, 7, '#fff'); break;
    case 'plant': c.fillStyle = '#2f9e44'; ell(c, -7, -8, 7, 12); ell(c, 7, -10, 7, 12); ell(c, 0, -15, 6, 11);
      poly([[-12, 2], [12, 2], [9, 19], [-9, 19]], '#c2703d'); c.fillStyle = '#a0522d'; c.fillRect(-13, 0, 26, 5); break;
    case 'shoe': c.fillStyle = '#212529'; c.beginPath(); c.moveTo(-20, 8); c.lineTo(-18, -6); c.quadraticCurveTo(-8, -10, 0, -4);
      c.quadraticCurveTo(14, 0, 20, 6); c.lineTo(20, 10); c.lineTo(-20, 10); c.fill(); c.fillStyle = '#495057'; c.fillRect(-20, 9, 40, 3);
      c.fillStyle = 'rgba(255,255,255,.3)'; ell(c, 8, 1, 5, 2); break;
    case 'ruler': c.rotate(-0.5); c.fillStyle = '#ffd43b'; rr(c, -22, -5, 44, 10, 1); c.fillStyle = '#5c4813';
      for (let i = -20; i <= 20; i += 4) c.fillRect(i, -5, 1, i % 8 === 0 ? 5 : 3); break;
    case 'ball': c.fillStyle = '#fff'; circ(c, 0, 0, 17); c.lineWidth = 3; c.strokeStyle = '#1c7ed6';
      c.beginPath(); c.arc(-14, -10, 18, -0.2, 1.2); c.stroke(); c.strokeStyle = '#fcc419'; c.beginPath(); c.arc(14, -6, 18, 1.9, 3.3); c.stroke();
      c.strokeStyle = '#333'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 17, 0, 7); c.stroke(); break;
    case 'lunchbox': c.fillStyle = '#74c0fc'; rr(c, -18, -8, 36, 22, 4); c.fillStyle = '#339af0'; rr(c, -19, -12, 38, 8, 3);
      c.fillStyle = '#fff'; c.fillRect(-5, -15, 10, 5); break;
    case 'globe': c.fillStyle = '#8d6e63'; c.fillRect(-2, 10, 4, 6); c.fillRect(-10, 16, 20, 3); c.fillStyle = '#4dabf7'; circ(c, 0, -3, 14);
      c.fillStyle = '#51cf66'; ell(c, -5, -7, 5, 4); ell(c, 5, 1, 4, 5); c.strokeStyle = '#adb5bd'; c.lineWidth = 2;
      c.beginPath(); c.arc(0, -3, 17, -1.9, 1.4); c.stroke(); break;
    case 'rollbook': c.fillStyle = '#2b8a3e'; rr(c, -15, -19, 30, 38, 2); c.fillStyle = '#fff'; c.fillRect(-10, -12, 20, 10); txt('출석부', 0, -4, 6, '#2b8a3e'); break;
    case 'triangle': poly([[-18, 17], [18, 17], [-18, -19]], 'rgba(116,192,252,.85)'); poly([[-12, 11], [2, 11], [-12, -3]], 'rgba(255,255,255,.6)');
      c.fillStyle = '#1c7ed6'; for (let i = -16; i < 16; i += 4) c.fillRect(i, 14, 1, 3); break;
    case 'bag': c.strokeStyle = '#364fc7'; c.lineWidth = 4; c.beginPath(); c.arc(0, -12, 8, Math.PI, 0); c.stroke();
      c.fillStyle = '#364fc7'; rr(c, -16, -12, 32, 30, 8); c.fillStyle = '#4c6ef5'; rr(c, -12, 0, 24, 14, 4); break;
    case 'americano': poly([[-12, -12], [12, -12], [9, 18], [-9, 18]], 'rgba(255,255,255,.7)'); poly([[-11, -6], [11, -6], [9, 17], [-9, 17]], '#3b1f0e');
      c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-6, -4, 6, 6); c.fillRect(2, 3, 6, 6); c.fillStyle = 'rgba(255,255,255,.85)'; ell(c, 0, -13, 13, 3);
      c.fillStyle = '#2b8a3e'; c.fillRect(3, -22, 3, 10); break;
    case 'majorbook': c.fillStyle = '#5f3dc4'; rr(c, -17, -19, 34, 38, 2); c.fillStyle = '#f8f9fa'; c.fillRect(13, -17, 4, 34);
      c.fillStyle = '#ffd43b'; c.fillRect(-13, -10, 22, 3); txt('전공', -2, 7, 8, '#fff'); break;
    case 'laptop': c.fillStyle = '#adb5bd'; rr(c, -18, -16, 36, 25, 3); c.fillStyle = '#1c7ed6'; c.fillRect(-15, -13, 30, 19);
      poly([[-18, 9], [18, 9], [22, 15], [-22, 15]], '#ced4da'); break;
    case 'energy': c.fillStyle = '#212529'; c.fillRect(-9, -15, 18, 32); poly([[3, -10], [-5, 2], [0, 2], [-3, 12], [6, -2], [1, -2]], '#94d82d');
      c.fillStyle = '#ced4da'; ell(c, 0, -15, 9, 3); break;
    case 'report': c.fillStyle = '#dee2e6'; c.fillRect(-11, -15, 28, 36); c.fillStyle = '#fff'; c.fillRect(-14, -18, 28, 36);
      c.fillStyle = '#adb5bd'; for (let y = -4; y < 14; y += 5) c.fillRect(-10, y, 20, 1.5); c.fillStyle = '#495057'; c.fillRect(-12, -21, 4, 8);
      txt('REPORT', 0, -9, 5, '#1c7ed6'); break;
    case 'umbrella': c.rotate(-0.6); c.fillStyle = '#495057'; c.fillRect(-20, -1, 40, 2);
      poly([[-12, 0], [0, -6], [16, -1], [16, 1], [0, 6]], '#e64980'); c.strokeStyle = '#495057'; c.lineWidth = 3;
      c.beginPath(); c.arc(-20, 5, 5, -Math.PI / 2, Math.PI / 2, true); c.stroke(); break;
    default: return false;
  }
  return true;
}

// 플레이어의 손 (중앙 좌표 x,y 기준)
function drawHandShape(c, kind, x, y, s) {
  const img = Assets.get(`hands/${kind}`);
  c.save(); c.translate(x, y); c.scale(s, s);
  if (img) { c.drawImage(img, -110, -110, 220, 220); c.restore(); return; }
  const skin = '#f2c9a3', line = 'rgba(120,70,40,.5)';
  c.fillStyle = '#4a6fa5'; rr(c, -40, 46, 80, 140, 16);             // 소매
  c.fillStyle = skin;
  if (kind === 'fist') {
    rr(c, -46, -30, 92, 80, 26);
    c.strokeStyle = line; c.lineWidth = 3;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 22, -28); c.lineTo(i * 22, -6); c.stroke(); }
    c.fillStyle = '#e9b88c'; rr(c, -50, 0, 40, 22, 11);
  } else if (kind === 'finger') {
    // 손바닥이 나를 향한 모습 (= 손등은 상대를 향함 → 상대에게 하는 욕)
    // 그래서 손톱은 안 보이고, 손가락 마디 주름과 접힌 손가락 끝이 보임
    rr(c, -42, -14, 84, 70, 24);                                      // 손바닥
    rr(c, -11, -96, 22, 96, 11);                                      // 가운뎃손가락 (안쪽 면)
    c.strokeStyle = line; c.lineWidth = 3;
    [-66, -40].forEach(y => { c.beginPath(); c.moveTo(-8, y); c.lineTo(8, y); c.stroke(); });   // 마디 주름
    c.fillStyle = '#eab68a';                                          // 접혀서 손바닥에 닿은 검지, 약지, 새끼 끝
    rr(c, -38, -22, 24, 26, 11); rr(c, 13, -22, 24, 26, 11); rr(c, 33, -12, 16, 22, 8);
    c.fillStyle = skin; rr(c, -48, 0, 58, 22, 11);                    // 접힌 손가락을 감싸는 엄지
    c.strokeStyle = line; c.lineWidth = 2.5; c.beginPath(); c.roundRect(-48, 0, 58, 22, 11); c.stroke();
    c.strokeStyle = line; c.lineWidth = 2.5;                          // 손바닥 주름
    c.beginPath(); c.moveTo(-28, 30); c.quadraticCurveTo(0, 40, 30, 22); c.stroke();
    c.beginPath(); c.moveTo(-10, 48); c.quadraticCurveTo(4, 30, 28, 34); c.stroke();
  } else if (kind === 'watergun') {                                 // 물총 쥔 손
    c.fillStyle = '#ff922b'; rr(c, -70, -58, 110, 34, 14);           // 몸통
    c.fillStyle = '#e8590c'; rr(c, -96, -50, 30, 14, 5);             // 총구
    c.fillStyle = 'rgba(116,192,252,.85)'; rr(c, -30, -100, 52, 46, 18);   // 물탱크
    c.fillStyle = 'rgba(255,255,255,.5)'; rr(c, -22, -94, 12, 30, 6);
    c.fillStyle = '#ff922b'; c.fillRect(-10, -26, 26, 40);           // 손잡이
    c.fillStyle = skin; rr(c, -40, -12, 80, 66, 24);
  } else {                                                          // 물건 쥔 손
    rr(c, -40, -12, 80, 66, 24);
  }
  c.restore();
}

// ---------------------------------------------------------
// 4. 게임 규칙
// ---------------------------------------------------------
const S = {
  screen: 'title', mode: 'free', map: CFG.maps[0],
  tools: [], tool: 0,
  mx: W / 2, my: H / 2, down: false,
  standing: false, standAmt: 1,      // 점수 모드: 일어선 정도 (0=숨음, 1=완전히 일어남)
  fingerHeld: false, fingerCd: 0, fingerBank: 0,
  sprayTick: 0, sprayBank: 0, sprayCounted: false,   // 물총
  boss: null, proj: [], parts: [], floats: [], marks: [], punchFx: null, used: {},
  drops: [], floor: [],              // 떨어지는 중인 물건, 바닥에 쌓인 물건
  score: 0, best: 0, playTime: 0, t: 0, paused: false, hits: 0, lastHitAt: 0,
  combo: 0, comboT: 0, comboPop: 0, maxCombo: 0,   // 연속 명중 콤보
  punchStreak: 0, lastPunch: -9, shake: 0, overTimer: 0, flash: 0, handKick: 0,
  heads: 0, dmgTools: {}, newAch: [], toasts: [],   // 도전 과제용 기록
  envFx: [], envCd: {}, envUsed: {},  // 주변 사물: 진행 중인 효과, 남은 대기 시간, 이번 판에 쓴 것
  beat: 0, bpm: 120,                 // 음악 박자 시계 (박자 단위로 흐르는 시간)
  song: 'sneaky'                     // 지금 나오는 곡 (music.js 의 SONGS 이름)
};

function newBoss() {
  return { state: 'free', timer: 0, facing: 'front', expr: 'normal', exprT: 0, wobA: 0, wobT: 9,
           say: null, pain: 0, caughtT: 0, wet: 0, suspicious: false, sayCd: 3, starT: 0,
           ox: 0, tx: 0, paceT: 2, walk: 0, walkT: 0, stun: 0,   // 좌우로 걷기
           sq: 0, kx: 0, lastHurt: -9, stuck: [],                 // 맞을 때 찌그러짐, 밀림, 붙은 포스트잇
           coldT: 0, lastTool: null };                            // 에어컨 바람에 덜덜, 마지막으로 멘탈을 깎은 도구
}
function say(text, dur) { S.boss.say = { text, t: dur || 1.3 }; }
function floatText(text, x, y, color) { S.floats.push({ text, x, y, life: 1, color: color || '#ffd43b' }); }
function curTool() { return S.tools[S.tool]; }
// 자유 모드: 멘탈 깎기. 0%가 되면 기절
function hurtMental(amount, tool) {
  const b = S.boss;
  if (S.mode !== 'free' || b.state === 'fainted') return;
  b.pain = Math.min(100, b.pain + amount); b.lastHurt = S.t;
  if (tool) { S.dmgTools[tool] = true; b.lastTool = tool; }         // 도전 과제(물총만/손가락 욕만/주변 사물로 마무리)용
  if (b.pain >= 100) faint();
}
function faint() {
  const b = S.boss;
  b.state = 'fainted'; b.faintT = 0; b.expr = 'dizzy'; b.exprT = 999; b.starT = 999;
  b.wobA = 0; b.faintLine = line('faint'); say(b.faintLine, 2.4);
  unlock('firstKo');
  if (S.playTime <= 20) unlock('speedKo');
  const used = Object.keys(S.dmgTools);
  if (used.length === 1 && used[0] === 'watergun') unlock('waterKo');
  if (used.length === 1 && used[0] === 'finger') unlock('fingerKo');
  if (b.lastTool === 'env') unlock('envKo');
  S.down = false; S.fingerHeld = false; S.shake = 8;
  Snd.ko();
}
// ---- 콤보: 연달아 맞히면 오름. window 초 안에 다음 명중이 없거나 빗나가면 끊김 ----
function comboMult() { const C = CFG.combo; return Math.min(C.max, 1 + C.step * Math.max(0, S.combo - 1)); }
function registerHit(x, y) {
  const C = CFG.combo;
  S.combo++; S.comboT = S.mode === 'score' ? C.scoreWindow : C.window; S.comboPop = 1;
  S.maxCombo = Math.max(S.maxCombo, S.combo);
  if (S.combo >= 2) Snd.combo(S.combo);
  if (S.combo >= 10) unlock('combo10');
  if (S.combo >= 25) unlock('combo25');
  if (S.combo > 0 && S.combo % 10 === 0) floatText(`${S.combo} 콤보!!`, W / 2, 150, '#ff922b');   // 10, 20, 30...
}
function breakCombo() {
  if (S.combo >= 5) floatText('콤보 끊김...', 150, 160, '#adb5bd');
  S.combo = 0; S.comboT = 0;
}

// ---- 도전 과제: 달성 기록은 브라우저에 저장 ----
const ACH_KEY = 'bossgame.ach';
function achDone() { try { return JSON.parse(localStorage.getItem(ACH_KEY)) || {}; } catch (e) { return {}; } }
function unlock(id) {
  if (S.screen !== 'play' && S.screen !== 'ko') return;             // 메뉴 뒤 배경 화면에서는 안 셈
  const done = achDone();
  if (done[id]) return;
  const a = CFG.achievements.find(v => v.id === id);
  if (!a) return;
  done[id] = Date.now();
  try { localStorage.setItem(ACH_KEY, JSON.stringify(done)); } catch (e) { /* 저장 불가 */ }
  S.newAch.push(a.name);
  S.toasts.push({ a, t: 0 });
  Snd.ach();
}
function bumpStat(key) {                                            // 누적 횟수 (바닥 치우기 등)
  let n = 0; try { n = (Number(localStorage.getItem(key)) || 0) + 1; localStorage.setItem(key, String(n)); } catch (e) { n = 0; }
  return n;
}

// ---- 자유 모드: 좌우로 왔다 갔다 (맵의 pace 범위 안에서) ----
function updatePace(b, dt) {
  const range = S.map.pace || 0;
  b.walk = 0;
  if (S.mode !== 'free' || !range || b.state === 'fainted' || S.screen !== 'play') return;
  b.stun = Math.max(0, b.stun - dt); b.paceT -= dt;
  if (b.paceT <= 0) {                                                // 새 목적지 (가끔은 제자리)
    b.tx = Math.random() < 0.25 ? b.ox : clamp(b.ox + rand(-120, 120), -range, range);
    b.paceT = rand(2.5, 5);
  }
  if (b.stun > 0) return;                                            // 맞은 직후엔 멈칫
  const d = b.tx - b.ox, step = 46 * S.map.bossPos.scale * dt;
  if (Math.abs(d) < 0.5) return;
  b.ox += Math.sign(d) * Math.min(Math.abs(d), step); b.walk = 1; b.walkT += dt;
}

// 쓰러지는 모습: 보통은 옆으로 털썩, 옆자리 짝꿍은 책상에 엎드림 (맵의 faintStyle: 'desk')
function faintPose(b) {
  const k = clamp(b.faintT / 0.55, 0, 1), e = 1 - Math.pow(1 - k, 3);
  const bounce = k >= 1 ? Math.exp(-(b.faintT - 0.55) * 9) * Math.sin((b.faintT - 0.55) * 30) * 6 : 0;   // 바닥에 닿고 살짝 출렁
  if (S.map.faintStyle === 'desk') return { x: 0, y: 62 * e + bounce, rot: 0.2 * e, flat: 0 };   // 얼굴이 책상 위로 보이게
  return { x: 130 * e, y: -48 * e + bounce, rot: -Math.PI / 2 * e, flat: e };
}

// 멘탈 단계 (자유 모드만): 1 = 멀쩡, 2 = 60% 이하, 3 = 30% 이하
function mentalStage() {
  if (S.mode !== 'free' || !S.boss) return 1;
  const m = 100 - S.boss.pain;
  return m > 60 ? 1 : m > 30 ? 2 : 3;
}

// ---- 상대 이름 (직접 입력, 브라우저에 저장) ----
function nameKey(map) { return `bossgame.name.${map.id}`; }
function targetName(map) {
  let n = '';
  try { n = localStorage.getItem(nameKey(map)) || ''; } catch (e) { n = ''; }
  return n.trim() || map.bossName;
}
function saveName(map, n) { try { localStorage.setItem(nameKey(map), n.trim()); } catch (e) { /* 저장 불가 */ } }
// 받침 있으면 a(이), 없으면 b(가)
function josa(word, a, b) {
  const code = word.charCodeAt(word.length - 1) - 0xAC00;
  if (code < 0 || code > 11171) return `${a}(${b})`;            // 한글이 아니면 둘 다 표시
  return code % 28 ? a : b;
}
const isItem = id => !!CFG.items[id];

// ---- 점수 모드: 상사의 행동 순서 ----
// working(뒤돌아 일함) → warning(돌아보려 함) → looking(쳐다봄) → working ...
// 맞으면: alerted(잠깐 뒤 돌아봄 예약) → warning → looking(오래, 화난 얼굴)
function level() { return Math.min(8, Math.floor(S.playTime / CFG.score.levelEvery)); }
function bpmNow() { return S.mode === 'score' ? CFG.music.sneakyBpm + level() * CFG.music.bpmPerLevel : CFG.music.happyBpm; }
const beatSec = () => 60 / S.bpm;                                   // 한 박자의 길이(초)
function toWorking(first) {
  const b = S.boss, L = level();
  if (b.suspicious && !first) say(line('relieved'), 1.4);
  b.suspicious = false; b.state = 'working'; b.expr = 'normal';
  S.bpm = bpmNow();                                                 // 레벨이 오르면 음악도 빨라짐
  const sc = CFG.score;                                             // 레벨마다 10%씩 짧아짐
  const dur = rand(Math.max(sc.workTimeMin[0], sc.workTime[0] * (1 - L * 0.1)),
                   Math.max(sc.workTimeMin[1], sc.workTime[1] * (1 - L * 0.1)));
  // 반 마디(2박자)가 바뀌는 순간에 맞춰 돌아보기 시작 → 음악 박자로 타이밍을 알 수 있음
  const endBeat = Math.ceil((S.beat + dur / beatSec()) / 2) * 2;
  b.timer = (endBeat - S.beat) * beatSec();
}
function toWarning() {
  const b = S.boss;
  b.state = 'warning';
  const L = level();
  b.timer = b.suspicious ? 0.3 : (L < 3 ? 2 : L < 6 ? 1.5 : 1) * beatSec();   // 돌아보는 데 걸리는 박자 수
  if (!b.suspicious) say(line('warning'), 0.9);
  Snd.uhoh();
}
function toLooking() {
  const b = S.boss;
  b.state = 'looking';
  b.timer = b.suspicious ? 2.0 : pick([2, 3, 4]) * beatSec();
  b.expr = b.suspicious ? 'angry' : 'normal';
  if (b.suspicious) say(line('suspicious'), 1.6);
  Snd.alert();
}
function toAlerted(delay) {
  const b = S.boss;
  b.suspicious = true;
  if (b.state === 'working') { b.state = 'alerted'; b.timer = delay; }
}
// ---- 들켰을 때: 다가와서 멱살 잡기 ----
// S.grab = 다가오는 사람 정보
//  - 일반 맵: 상사 본인이 다가옴 (start 0초)
//  - 짝꿍 맵: 짝꿍이 선생님한테 이르고(1.5초) → 선생님이 옆에서 다가옴
const GRAB_WALK = 1.3, GRAB_HOLD = 1.5;   // 다가오는 시간, 멱살 잡고 있는 시간
function caught() {
  const b = S.boss, tattle = S.map.tattle;
  b.state = 'caught'; b.caughtT = 0; b.facing = 'front'; b.expr = 'angry';
  S.standing = false; S.down = false; S.shake = 10;
  if (tattle) {
    const tm = CFG.maps.find(m => m.id === tattle.teacher);
    const tool = curTool();
    say(line(tool === 'finger' ? 'tattleFinger' : tool === 'watergun' ? 'tattleWater' : 'tattleThrow'), 1.6);
    S.grab = { self: false, ch: tm.boss, imgMap: tm.id, lines: tm.lines, name: targetName(tm), action: tm.caughtAction || 'grab',
               paper: tm.paper, result: tm.caughtResult,
               from: { x: -80, y: 380, s: 1.0 }, start: 1.5, say: null };
    Snd.alert();
  } else {
    b.say = null;
    const p = S.map.bossPos;
    S.grab = { self: true, ch: S.map.boss, imgMap: S.map.id, lines: S.map.lines, name: targetName(S.map), action: S.map.caughtAction || 'grab',
               paper: S.map.paper, result: S.map.caughtResult,
               from: { x: p.x, y: p.y, s: p.scale }, start: 0, say: null };
  }
}
function grabTime() { return S.boss.caughtT - S.grab.start; }   // 다가오기 시작한 뒤 지난 시간

function addScore(n, x, y) {
  S.score += n; floatText('+' + n, x, y); Snd.coin();
  if (S.score >= 3000) unlock('score3k');
  if (S.score >= 10000) unlock('score10k');
}

// ---- 맞았을 때 반응 (두 모드 공통) ----
function reactHit(part, force, x, y, tool, pain) {               // pain: 멘탈 깎는 양을 직접 정할 때 (주변 사물)
  const b = S.boss, heavy = force >= 3;
  b.wobA = (heavy ? 0.24 : 0.07 + force * 0.03) * (Math.random() < 0.5 ? -1 : 1); b.wobT = 0;
  b.sq = 0.05 + force * 0.035;                                       // 맞는 순간 찌그러졌다가 돌아옴 (무거울수록 크게)
  b.kx += (x < bossGeom().x ? 1 : -1) * (heavy ? 22 : 7);           // 맞은 반대쪽으로 밀림
  b.stun = heavy ? 1.2 : 0.6;                                        // 잠깐 걸음을 멈춤
  if (heavy) b.starT = 1.6;
  if (part === 'head') { S.heads++; if (S.heads >= 20) unlock('head20'); }
  registerHit(x, y);                                                 // 콤보
  let kind = heavy ? 'heavy' : part;
  if (S.mode === 'free') {
    const P = CFG.free.pain;
    hurtMental((pain || (heavy ? P.heavy : part === 'head' ? P.head : P.body)) * comboMult(), tool);
    if (b.state === 'fainted') { S.hits++; S.lastHitAt = S.t; Snd.hit(force); return; }   // 이번 한 방에 기절 → 기절 연출이 우선
    const st = mentalStage();                                         // 멘탈이 낮을수록 애원하는 대사
    if (st === 3 && Math.random() < 0.7) kind = 'hit3';
    else if (st === 2 && Math.random() < 0.5) kind = 'hit2';
    b.expr = heavy ? 'dizzy' : 'hurt'; b.exprT = heavy ? 1.6 : 0.9;
  }
  say(line(kind), 1.1);
  const g = bossGeom();
  if (Math.random() < 0.6) {
    S.marks.push({ lx: (x - g.x) / g.s, ly: (y - g.y) / g.s, type: part === 'head' ? 'bandage' : 'bruise', life: 14 });
    if (S.marks.length > 10) S.marks.shift();
  }
  for (let i = 0; i < (heavy ? 14 : 8); i++) {
    const a = rand(0, Math.PI * 2), sp = rand(120, 320);
    S.parts.push({ type: 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0, life: 0.5, max: 0.5, size: rand(5, 9), color: pick(['#ffd43b', '#fff', '#ff6b6b']) });
  }
  S.hits++; S.lastHitAt = S.t; S.shake = heavy ? 7 : 3;
  Snd.hit(force);
}

// ---- 자유 모드: 주먹 ----
function punch(x, y) {
  const part = hitPart(x, y);
  S.punchFx = { x, y, t: 0 };
  if (!part) { Snd.whoosh(); breakCombo(); return; }
  S.punchStreak = S.t - S.lastPunch < 0.6 ? S.punchStreak + 1 : 1;  // 빠르게 3연타하면 휘청
  S.lastPunch = S.t;
  if (S.mode === 'score') {                                          // 점수 모드: 일어나서 몰래 한 대 (점수 크지만 거의 들킴)
    reactHit(part, 2, x, y, 'fist');
    addScore(Math.round(CFG.score.punchPoints * (part === 'head' ? CFG.score.headBonus : 1) * (1 + level() * 0.1) * comboMult()), x, y - 30);
    if (part === 'head') floatText('헤드샷!', x, y - 64, '#ff8787');
    if (Math.random() < CFG.score.punchAlertChance) toAlerted(rand(0.5, 0.8));
    return;
  }
  reactHit(part, S.punchStreak >= 3 ? 3 : 2, x, y, 'fist');
  if (S.punchStreak >= 3) S.punchStreak = 0;
}

// ---- 손가락 욕 ----
function fingerReact() {
  const b = S.boss;
  b.expr = 'shocked'; b.exprT = 1.6;
  say(line('finger'), 1.4);
  hurtMental(CFG.free.pain.finger, 'finger');
}

// ---- 물총 ----
function nozzle() {                                                  // 물총 총구 위치 (이미지와 코드 그림이 다름)
  const lift = (1 - S.standAmt) * 240, o = Assets.get('hands/watergun') ? [-86, -94] : [-96, -43];
  return { x: 770 + o[0] * 1.1, y: 470 + lift + o[1] * 1.1 };
}
function sprayHit(x, y) {
  const b = S.boss;
  for (let i = 0; i < 4; i++) S.parts.push({ type: 'dot', x, y, vx: rand(-60, 60), vy: rand(-40, 60), g: 600, life: 0.5, max: 0.5, size: rand(2, 4), color: '#a5d8ff' });
  if (!b.say) say(line('wet'), 0.9);
  b.wobA = 0.03 * (Math.random() < 0.5 ? -1 : 1); b.wobT = 0;
  if (!S.sprayCounted) { S.sprayCounted = true; S.hits++; registerHit(x, y); }
  S.lastHitAt = S.t; Snd.splash();
  if (S.mode === 'free') {
    b.expr = 'hurt'; b.exprT = 0.5; hurtMental(CFG.free.pain.water, 'watergun');
  } else {
    S.sprayBank += CFG.score.waterPerHit * (1 + level() * 0.1);
    if (S.sprayBank >= 24) { const v = Math.floor(S.sprayBank); S.sprayBank -= v; addScore(v, x, y - 30); }
    b.wet += 0.2;                                                    // 1초 넘게 계속 맞으면 눈치챔
    if (b.wet >= 1) { b.wet = 0; toAlerted(0.5); }
  }
}

// ---- 던지기 ----
// 날아가는 모양: dur 걸리는 시간(초), arc 포물선 높이(px), spin 회전 속도(바퀴/초 아님, 라디안/초)
const FLY = {
  spin:      { dur: 0.42, arc: 150, spin: [8, 14] },
  dart:      { dur: 0.30, arc: 45,  spin: [0, 0] },     // 펜, 분필: 쭉 곧게, 날아가는 방향을 향함
  flip:      { dur: 0.52, arc: 170, spin: [3, 5] },     // 책, 키보드, 노트북: 무겁게 넘실
  lob:       { dur: 0.58, arc: 240, spin: [2, 4] },     // 화분, 공, 음료: 높이 던져 올림
  glide:     { dur: 0.95, arc: 70,  spin: [0, 0] },     // 종이비행기: 하늘하늘
  propeller: { dur: 0.45, arc: 120, spin: [20, 26] },   // 자, 우산: 프로펠러처럼
  flutter:   { dur: 0.62, arc: 110, spin: [0, 0] }      // 포스트잇: 팔랑팔랑
};
function throwItem(id, tx, ty) {
  const it = CFG.items[id], f = FLY[it.fly] || FLY.spin;
  S.proj.push({ id, it, f, sx: 790, sy: 500 + (1 - S.standAmt) * 240, tx, ty, p: 0, dur: f.dur, rot: -0.2,
                s0: itemHandPx(id), s1: itemPx(id), spin: rand(f.spin[0], f.spin[1]) * (Math.random() < 0.5 ? -1 : 1) });
  S.handKick = 1;                                                    // 던지는 손 동작
  Snd.whoosh();
}
// 날아가는 물건의 지금 위치와 각도 (e = 0~1 진행도)
function projPose(p, e) {
  const fly = p.it.fly, f = p.f;
  let x = lerp(p.sx, p.tx, e), y = lerp(p.sy, p.ty, e) - f.arc * Math.sin(Math.PI * e), rot = p.rot;
  if (fly === 'glide') { x += Math.sin(e * Math.PI * 3) * 28; y += Math.sin(e * Math.PI * 5) * 10; rot = -0.35 + Math.sin(e * Math.PI * 4) * 0.25; }
  else if (fly === 'flutter') { x += Math.sin(e * Math.PI * 4) * 18; rot = Math.sin(e * Math.PI * 7) * 0.6; }
  else if (fly === 'dart') {                                         // 진행 방향을 향하게 (세로로 긴 그림은 90도 보정)
    const x2 = lerp(p.sx, p.tx, e + 0.02), y2 = lerp(p.sy, p.ty, e + 0.02) - f.arc * Math.sin(Math.PI * (e + 0.02));
    rot = Math.atan2(y2 - y, x2 - x) - (isTall(p.id) ? Math.PI / 2 : 0);
  }
  return { x, y, rot, size: 1 / lerp(1 / p.s0, 1 / p.s1, e) };     // 1/크기를 고르게 바꿈 = 원근감
}
function resolveThrow(p) {
  const b = S.boss, it = p.it;
  const part = b.state !== 'caught' && b.state !== 'fainted' ? hitPart(p.tx, p.ty) : null;   // 쓰러진 뒤엔 안 맞음
  p.rot = projPose(p, 1).rot;
  hitFx(p, part);                                                    // 물건마다 다른 효과
  Snd.mat(it.snd);
  // 튕겨 나간 물건은 상대 발밑 높이(=같은 깊이의 바닥)에 떨어짐. 앞쪽 바닥을 겨눴으면 그 자리에
  // 예외: 물풍선(터짐), 몸에 붙은 포스트잇, 나한테 튕겨 오는 공
  const gone = it.fx === 'burst' || (part && (it.fx === 'stick' || it.fx === 'bounce'));
  if (!gone) {
    const g = bossGeom(), floorY = Math.max(g.y + rand(-6, 12) * g.s, p.ty) - restHalf(p.id, p.s1);
    const bouncy = it.fx === 'bounce';                               // 공은 바닥에서 더 잘 튐
    S.drops.push({ id: p.id, size: p.s1, x: p.tx, y: p.ty, vx: rand(-90, 90) * (bouncy ? 2 : 1), vy: rand(-180, -110) * (bouncy ? 1.5 : 1),
                   rot: p.rot, spin: p.spin * 0.6, rest: restRot(p.id), floorY, bounces: 0, bouncy });
  }
  if (part) {
    reactHit(part, it.force, p.tx, p.ty, p.id);
    if (S.mode === 'score') {
      const pts = Math.round(it.points * (part === 'head' ? CFG.score.headBonus : 1) * (1 + level() * 0.1) * comboMult());
      addScore(pts, p.tx, p.ty - 30);
      if (part === 'head') floatText('헤드샷!', p.tx, p.ty - 64, '#ff8787');
      if (Math.random() < CFG.score.hitAlertChance[p.it.force - 1]) toAlerted(rand(0.7, 1.0));   // 무거울수록 잘 눈치챔
    }
  } else {
    breakCombo();
    if (S.mode === 'score' && b.state === 'working' && Math.random() < CFG.score.missAlertChance) toAlerted(0.5);
  }
}

// 물건마다 다른 효과: 파티클(튀는 조각), 상대 몸의 자국(marks), 붙는 물건(stuck)
function hitFx(p, part) {
  const it = p.it, x = p.tx, y = p.ty, b = S.boss;
  const P = o => S.parts.push(Object.assign({ x, y, g: 800, life: 0.8, max: 0.8, vx: 0, vy: 0 }, o));
  const spray = (n, color, sp, sz) => { for (let i = 0; i < n; i++) P({ type: 'dot', vx: rand(-sp, sp), vy: rand(-sp * 1.3, sp * 0.2), size: rand(sz[0], sz[1]), color }); };
  const bits = (n, o) => { for (let i = 0; i < n; i++) P(Object.assign({ type: 'rect', vx: rand(-220, 220), vy: rand(-320, -80), rot: rand(0, 6), spin: rand(-12, 12) }, typeof o === 'function' ? o(i) : o)); };
  const puff = (n, color, big) => { for (let i = 0; i < n; i++) P({ type: 'puff', x: x + rand(-14, 14), y: y + rand(-10, 10), vx: rand(-50, 50), vy: rand(-50, 10), g: 0, size: rand(8, 14) * big, grow: 26 * big, color, life: 0.9, max: 0.9 }); };
  switch (it.fx) {
    case 'splash': spray(20, it.splash, 220, [3, 7]); if (part) addMark(x, y, { type: 'stain', color: it.splash, r: 20 }); break;
    case 'noodle': spray(14, it.splash, 200, [3, 6]); bits(7, () => ({ type: 'squig', w: rand(16, 26), color: '#f2d27a', g: 700 }));
      if (part) addMark(x, y, { type: 'stain', color: it.splash, r: 18 }); break;
    case 'ice': spray(16, it.splash, 220, [3, 7]); bits(6, { w: 10, h: 10, color: 'rgba(225,243,255,.95)', edge: 'rgba(150,190,220,.9)' });
      if (part) addMark(x, y, { type: 'stain', color: it.splash, r: 20 }); break;
    case 'burst':                                                    // 물풍선: 펑! 크게 터지고 흠뻑 젖음
      spray(38, it.splash, 300, [4, 8]); puff(6, 'rgba(180,220,255,.5)', 1.6);
      bits(4, { w: 12, h: 8, color: '#228be6' });                    // 터진 고무 조각
      if (part) { addMark(x, y, { type: 'stain', color: it.splash, r: 34 }); b.wetT = 4; }
      break;
    case 'stick':                                                    // 포스트잇: 맞은 자리에 붙음
      if (part) {
        const g = bossGeom();
        b.stuck.push({ lx: (x - g.x) / g.s, ly: (y - g.y) / g.s, rot: rand(-0.5, 0.5), ph: rand(0, 6) });
        if (b.stuck.length > 12) b.stuck.shift();
        if (b.stuck.length >= 5) unlock('postit5');
      }
      break;
    case 'sheets': bits(7, () => ({ w: 13, h: 17, color: '#fff', edge: '#ced4da', g: 140, flutter: true, vx: rand(-140, 140), vy: rand(-220, -80), spin: rand(-4, 4), life: 1.5, max: 1.5 })); break;
    case 'keys': bits(11, { w: 8, h: 8, color: p.id === 'calculator' ? '#e9ecef' : '#343a40', edge: '#868e96' }); break;
    case 'spark': for (let i = 0; i < 14; i++) { const a = rand(0, Math.PI * 2), sp = rand(180, 380); P({ type: 'spark', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 300, life: 0.35, max: 0.35, color: pick(['#ffe066', '#fff3bf', '#74c0fc']) }); }
      puff(3, 'rgba(120,120,120,.45)', 1); break;
    case 'shatter': spray(16, '#6b4423', 240, [3, 6]); bits(6, { w: 11, h: 6, color: '#2f9e44', flutter: true, g: 200, life: 1.2, max: 1.2 });
      bits(5, { w: 9, h: 7, color: '#c2703d' }); break;              // 흙, 잎, 화분 조각
    case 'print': if (part) addMark(x, y, { type: 'print', rot: rand(-0.5, 0.5) }); puff(2, 'rgba(160,140,120,.4)', 0.8); break;
    case 'dust': puff(p.id === 'eraser' ? 9 : 5, 'rgba(250,250,245,.85)', p.id === 'eraser' ? 1.4 : 0.9);
      if (part && p.id === 'eraser') addMark(x, y, { type: 'stain', color: '#f8f9fa', r: 22 }); break;
    case 'pencils': bits(8, () => ({ w: 3.5, h: 20, color: pick(['#f2c94c', '#e64980', '#4dabf7', '#51cf66', '#ff922b']) }));
      if (p.id === 'bag') bits(3, () => ({ w: 14, h: 18, color: pick(['#fa5252', '#4c6ef5', '#40c057']) })); break;
    case 'food': spray(12, '#f8f9fa', 200, [2, 4]); bits(5, () => ({ w: 9, h: 6, color: pick(['#e03131', '#f08c00', '#40c057']) })); break;
    case 'staples': bits(7, { w: 7, h: 2, color: '#ced4da' }); break;
    case 'crumple': spray(8, '#f1f3f5', 140, [2, 3]); break;
    case 'ink': spray(6, '#1c7ed6', 120, [2, 3]); if (part) addMark(x, y, { type: 'ink' }); break;
    case 'stars': for (let i = 0; i < 10; i++) { const a = rand(0, Math.PI * 2), sp = rand(150, 330); P({ type: 'star', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0, life: 0.6, max: 0.6, size: rand(7, 11), color: pick(['#4dabf7', '#51cf66', '#ffd43b']) }); }
      if (part) b.starT = 2.5; break;
    case 'bounce':                                                   // 배구공: 맞고 나한테 튕겨 옴 → 화면이 퍽!
      if (part) S.parts.push({ type: 'back', id: p.id, x0: x, y0: y, x1: rand(300, 660), y1: 560, s0: p.s1, s1: 340,
                               rot: p.rot, spin: p.spin, life: 0.5, max: 0.5 });
      break;
  }
}
// 상대 몸에 남는 자국 (상대 기준 좌표로 저장 → 걷거나 쓰러져도 같이 움직임)
function addMark(x, y, m) {
  const g = bossGeom();
  S.marks.push(Object.assign({ lx: (x - g.x) / g.s, ly: (y - g.y) / g.s, life: 14 }, m));
  if (S.marks.length > 14) S.marks.shift();
}

// ---- 주변 사물 (맵의 env): 배경 그림 속 물건이 대신 공격해 줌 ----
// 물건 그림은 배경 이미지(bg.png)에서 rect 부분을 잘라 씀 → 따로 이미지가 필요 없음
// 종류(kind): wind 찬바람 / blast 시끄러운 소리 / beam 눈부신 빛 (멀리서 괴롭힘, 항상 맞음)
//             fly 날아가서 머리에 / drop 바로 아래로 떨어짐 (상대가 아래에 있어야 맞음)
function envList() {
  if (!S.map || !S.map.env || !Assets.get(`${S.map.id}/bg`)) return [];
  return S.map.env.filter(e => !e.modes || e.modes.includes(S.mode));
}
function envAt(x, y) {                                               // (x, y)에 있는 주변 사물 (가장자리 6px 여유)
  return envList().find(e => {
    const [rx, ry, rw, rh] = e.rect;
    return x >= rx - 6 && x <= rx + rw + 6 && y >= ry - 6 && y <= ry + rh + 6;
  }) || null;
}
function envCenter(e) { return { x: e.rect[0] + e.rect[2] / 2, y: e.rect[1] + e.rect[3] / 2 }; }
function envFrom(e) { return e.from ? { x: e.from[0], y: e.from[1] } : envCenter(e); }
function bossHead() { const g = bossGeom(); return { x: g.x + S.boss.kx * g.s, y: g.y - 224 * g.s, s: g.s }; }
// 배경에서 rect 부분을 잘라서 (cx, cy)를 가운데로 k배, rot만큼 돌려 그림
function drawEnvSprite(c, e, cx, cy, k, rot) {
  const img = Assets.get(`${S.map.id}/bg`);
  if (!img) return;
  const [rx, ry, rw, rh] = e.rect, sx = img.width / W, sy = img.height / H;
  c.save(); c.translate(cx, cy); if (rot) c.rotate(rot); c.scale(k, k);
  c.drawImage(img, rx * sx, ry * sy, rw * sx, rh * sy, -rw / 2, -rh / 2, rw, rh);
  c.restore();
}

function useEnv(e) {
  const cd = S.envCd[e.id] || 0;
  if (cd > 0) { floatText(`${Math.ceil(cd)}초 뒤에 다시`, envCenter(e).x, e.rect[1] + e.rect[3] + 34, '#ced4da'); Snd.thud(); return; }
  S.envCd[e.id] = e.cd;
  S.envUsed[e.id] = true;
  if (envList().every(v => S.envUsed[v.id])) unlock('envAll');
  const c = envCenter(e), fx = { e, t: 0, tick: 0, done: false, x: c.x, y: c.y, x0: c.x, y0: c.y, rot: 0 };
  if (e.kind === 'fly') { fx.dur = 0.55; Snd.whoosh(); }
  else if (e.kind === 'drop') { fx.vy = -40; fx.spin = rand(0.6, 1.2) * (Math.random() < 0.5 ? -1 : 1); Snd.env('fall'); }
  else {                                                             // 바람/소리/빛: 시작하자마자 맞은 것으로 침
    fx.dur = e.kind === 'wind' ? 1.8 : e.kind === 'beam' ? 1.5 : 1.4;
    Snd.env(e.kind === 'blast' ? e.snd : e.kind);
    const h = bossHead();
    envReact(e, h.x, h.y);
    if (e.kind === 'wind') { S.boss.coldT = 3.5; floatText('덜덜덜', h.x - 110 * h.s, h.y + 30 * h.s, '#a5d8ff'); }
  }
  S.envFx.push(fx);
}
// 바람/소리/빛에 당함: 콤보, 대사, 점수 (멘탈은 updateEnv 에서 조금씩 깎음)
function envReact(e, x, y) {
  const b = S.boss;
  if (b.state === 'caught' || b.state === 'fainted') return;
  registerHit(x, y); S.hits++; S.lastHitAt = S.t;
  b.wobA = 0.09 * (Math.random() < 0.5 ? -1 : 1); b.wobT = 0; b.stun = 1.6;
  if (S.mode === 'free') { b.expr = e.kind === 'beam' ? 'hurt' : 'shocked'; b.exprT = 1.8; }
  say(pick(e.lines), 1.7);
  envScore(e, x, y);
}
function envScore(e, x, y) {
  if (S.mode !== 'score') return;
  addScore(Math.round(e.points * (1 + level() * 0.1) * comboMult()), x, y - 30);
  if (Math.random() < e.alert) toAlerted(rand(0.7, 1.0));            // 사고처럼 보여서 물건보다 덜 들킴
}
// 날아간 / 떨어진 물건이 머리에 맞음
function envImpact(fx, x, y) {
  const e = fx.e, b = S.boss;
  const P = o => S.parts.push(Object.assign({ x, y, g: 800, life: 0.8, max: 0.8, vx: 0, vy: 0 }, o));
  reactHit('head', e.force, x, y, 'env', e.pain);
  if (b.state !== 'fainted') say(pick(e.lines), 1.7);
  envScore(e, x, y);
  if (e.fx === 'water') {                                            // 물통: 물이 콸콸, 흠뻑 젖음
    for (let i = 0; i < 34; i++) P({ type: 'dot', vx: rand(-300, 300), vy: rand(-380, 40), size: rand(4, 8), color: '#74c0fc' });
    addMark(x, y + 30 * bossGeom().s, { type: 'stain', color: '#74c0fc', r: 34 }); b.wetT = 5;
  } else if (e.fx === 'chalk') {                                     // 칠판지우개: 분필 가루 펑, 머리가 하얘짐
    for (let i = 0; i < 12; i++) P({ type: 'puff', x: x + rand(-24, 24), y: y + rand(-20, 16), vx: rand(-70, 70), vy: rand(-70, 10), g: 0,
                                     size: rand(10, 18), grow: 40, color: 'rgba(250,250,245,.9)', life: 1.1, max: 1.1 });
    addMark(x, y - 20 * bossGeom().s, { type: 'stain', color: '#f8f9fa', r: 30 });
  } else if (e.fx === 'howl') {                                      // 마이크: 하울링 소리 고리
    for (let i = 0; i < 4; i++) P({ type: 'ring', r: 20 + i * 26, vr: 260, g: 0, life: 0.6, max: 0.6, color: '#ff8787' });
    Snd.env('howl');
  } else envBreak(fx, x, y);                                         // 액자: 와장창
  if (e.snd) Snd.mat(e.snd);
  if (e.kind === 'fly') S.parts.push({ type: 'envsprite', e, x, y, vx: rand(-160, 160), vy: -260, g: 1100, rot: fx.rot, spin: rand(-8, 8), life: 0.9, max: 0.9 });
}
function envBreak(fx, x, y) {                                        // 액자가 깨짐: 나무틀 + 유리 조각 + 종이
  for (let i = 0; i < 9; i++) S.parts.push({ type: 'rect', x, y, vx: rand(-260, 260), vy: rand(-340, -80), g: 900, rot: rand(0, 6), spin: rand(-12, 12),
                                             w: rand(14, 26), h: 6, color: '#7a4a2a', life: 0.9, max: 0.9 });
  for (let i = 0; i < 10; i++) S.parts.push({ type: 'rect', x, y, vx: rand(-300, 300), vy: rand(-360, -60), g: 900, rot: rand(0, 6), spin: rand(-14, 14),
                                              w: rand(6, 12), h: rand(6, 12), color: 'rgba(225,243,255,.9)', edge: 'rgba(150,190,220,.9)', life: 0.8, max: 0.8 });
  S.parts.push({ type: 'rect', x, y, vx: rand(-60, 60), vy: -200, g: 140, flutter: true, rot: 0, spin: rand(-3, 3), w: 46, h: 30, color: '#fffdf5', edge: '#adb5bd', life: 1.6, max: 1.6 });
  Snd.mat('crash');
}

function updateEnv(dt) {
  for (const id in S.envCd) S.envCd[id] = Math.max(0, S.envCd[id] - dt);
  const b = S.boss, alive = b.state !== 'caught' && b.state !== 'fainted', g = bossGeom(), h = bossHead();
  S.envFx.forEach(fx => {
    const e = fx.e;
    fx.t += dt;
    if (e.kind === 'fly') {                                          // 포물선으로 머리를 향해 (걸어가도 따라감)
      const k = clamp(fx.t / fx.dur, 0, 1);
      fx.x = lerp(fx.x0, h.x, k); fx.y = lerp(fx.y0, h.y, k) - 110 * Math.sin(Math.PI * k); fx.rot += dt * 9;
      if (k >= 1) {
        fx.done = true;
        if (alive) envImpact(fx, h.x, h.y);
        else S.parts.push({ type: 'envsprite', e, x: fx.x, y: fx.y, vx: 0, vy: 0, g: 1100, rot: fx.rot, spin: 4, life: 0.9, max: 0.9 });
      }
    } else if (e.kind === 'drop') {                                  // 중력으로 떨어짐. 머리 높이를 지날 때 바로 아래에 있으면 맞음
      fx.vy += 1500 * dt; fx.y += fx.vy * dt; fx.rot += fx.spin * dt;
      const bottom = fx.y + e.rect[3] / 2;
      if (!fx.passed && bottom >= g.y - 276 * g.s) {
        fx.passed = true;
        if (alive && Math.abs(fx.x - h.x) < e.rect[2] / 2 + 20 * g.s) { fx.done = true; envImpact(fx, fx.x, h.y - 40 * g.s); return; }
      }
      if (bottom >= g.y + 8) {                                       // 바닥에 떨어져 깨짐 = 빗나감
        fx.done = true; envBreak(fx, fx.x, g.y); breakCombo();
        if (S.mode === 'score' && b.state === 'working' && Math.random() < 0.5) toAlerted(0.5);   // 큰 소리라 더 잘 들킴
      }
    } else {                                                         // 바람/소리/빛: 지속 시간 동안
      if (fx.t >= fx.dur || !alive) { fx.done = true; return; }
      fx.tick -= dt;
      if (fx.tick <= 0) { fx.tick = 0.25; hurtMental(e.pain * 0.25 / fx.dur * comboMult(), 'env'); }
      const s = envFrom(e);
      if (e.kind === 'wind') {
        for (let i = 0; i < 2; i++) {                                // 바람 줄기 + 눈송이
          const x0 = s.x + rand(-55, 55), tx = h.x + rand(-80, 80) * h.s, ty = h.y + rand(-30, 170) * h.s, T = rand(0.35, 0.5);
          S.parts.push({ type: 'streak', x: x0, y: s.y, vx: (tx - x0) / T, vy: (ty - s.y) / T, g: 0, life: T, max: T });
        }
        if (Math.random() < dt * 14) S.parts.push({ type: 'star', x: s.x + rand(-60, 60), y: s.y, vx: rand(-40, 40) + (h.x - s.x) * 0.8, vy: rand(120, 200),
                                                    g: 0, life: 1.1, max: 1.1, size: rand(4, 7), color: '#e7f5ff' });
      } else if (e.kind === 'blast') {
        fx.ring = (fx.ring || 0) - dt;
        if (fx.ring <= 0) {                                          // 상대 쪽으로 퍼지는 소리 고리
          fx.ring = 0.13;
          const color = e.snd === 'alarm' ? '#ffd43b' : e.snd === 'music' ? '#b197fc' : '#ff8787';
          S.parts.push({ type: 'ring', x: s.x, y: s.y, vx: 0, vy: 0, r: 14, vr: 520, ang: Math.atan2(h.y - s.y, h.x - s.x), g: 0, life: 0.6, max: 0.6, color });
          if (e.snd === 'music') {                                   // 음표가 날아감
            const T = 0.6;
            S.parts.push({ type: 'note', ch: pick(['♪', '♫', '♬']), x: s.x, y: s.y, vx: (h.x + rand(-40, 40) - s.x) / T, vy: (h.y + rand(-50, 50) - s.y) / T,
                           g: 0, life: T, max: T, color: pick(['#b197fc', '#ffd43b', '#63e6be']) });
          }
        }
      }
    }
  });
  S.envFx = S.envFx.filter(f => !f.done);
  b.coldT = Math.max(0, (b.coldT || 0) - dt);
  if (b.coldT > 0 && alive && Math.random() < dt * 3) {              // 추워서 입김이 나옴
    S.parts.push({ type: 'puff', x: h.x + 14 * h.s, y: h.y + 26 * h.s, vx: rand(10, 40), vy: rand(-30, -10), g: 0,
                   size: 6, grow: 18, color: 'rgba(240,248,255,.8)', life: 0.8, max: 0.8 });
  }
}

// 배경 바로 위 (상대보다 뒤): 날아간 물건 자리의 빈 벽, 소리 나는 물건이 덜덜 떨림
function drawEnvBack(c) {
  envList().forEach(e => {
    const cd = S.envCd[e.id] || 0;
    if ((e.kind === 'fly' || e.kind === 'drop') && cd > 0 && e.patch) {
      c.globalAlpha = clamp(cd / 0.4, 0, 1);                         // 다시 쓸 수 있을 때쯤 제자리에 스르륵 돌아옴
      e.patch.forEach(([x, y, w, h, col]) => { c.fillStyle = col; c.fillRect(x, y, w, h); });
      if (e.kind === 'drop') { c.fillStyle = '#5c4a3a'; circ(c, e.rect[0] + e.rect[2] / 2, e.rect[1] + 4, 3); }   // 남은 못
      c.globalAlpha = 1;
    }
  });
  S.envFx.forEach(fx => {
    if (fx.e.kind !== 'blast') return;
    const ce = envCenter(fx.e);
    drawEnvSprite(c, fx.e, ce.x + rand(-2.5, 2.5), ce.y + rand(-2, 2), 1.05 + Math.sin(S.t * 40) * 0.03, rand(-0.05, 0.05));
  });
}
// 상대 앞: 날아가는/떨어지는 물건, 빔 빛줄기
function drawEnvFront(c) {
  S.envFx.forEach(fx => {
    const e = fx.e;
    if (e.kind === 'fly' || e.kind === 'drop') drawEnvSprite(c, e, fx.x, fx.y, e.kind === 'fly' ? 1 + 0.15 * Math.sin(Math.PI * clamp(fx.t / fx.dur, 0, 1)) : 1, fx.rot);
    else if (e.kind === 'beam') {
      const s = envFrom(e), h = bossHead(), k = clamp(fx.t / 0.15, 0, 1) * clamp((fx.dur - fx.t) / 0.25, 0, 1);
      const a = k * (0.55 + Math.sin(S.t * 50) * 0.1), wdt = 52 * h.s;
      const grd = c.createLinearGradient(s.x, s.y, h.x, h.y);
      grd.addColorStop(0, `rgba(255,255,255,${a})`); grd.addColorStop(1, `rgba(255,226,110,${a * 0.75})`);
      c.fillStyle = grd;
      c.beginPath(); c.moveTo(s.x - 5, s.y); c.lineTo(s.x + 5, s.y); c.lineTo(h.x + wdt, h.y + 10); c.lineTo(h.x - wdt, h.y - 10); c.closePath(); c.fill();
      const glow = c.createRadialGradient(h.x, h.y, 0, h.x, h.y, 70 * h.s);
      glow.addColorStop(0, `rgba(255,255,255,${k * 0.95})`); glow.addColorStop(1, 'rgba(255,255,220,0)');
      c.fillStyle = glow; circ(c, h.x, h.y, 70 * h.s);
    }
  });
}
// 주변 사물 안내: 마우스를 올리면 점선 테두리 + 이름, 쓸 수 있으면 가끔 반짝, 못 쓰면 남은 시간
function drawEnvUI() {
  const list = envList(), b = S.boss;
  if (!list.length || b.state === 'caught' || b.state === 'fainted') return;
  const aim = S.mode === 'free' || S.standAmt > 0.6;
  const hov = aim && !hitPart(S.mx, S.my) ? envAt(S.mx, S.my) : null;
  list.forEach((e, i) => {
    const [x, y, w, h] = e.rect, cd = S.envCd[e.id] || 0;
    if (e === hov) {
      ctx.save(); ctx.setLineDash([7, 5]); ctx.lineDashOffset = -S.t * 24; ctx.lineWidth = 3;
      ctx.strokeStyle = cd > 0 ? '#adb5bd' : '#ffd43b';
      ctx.beginPath(); ctx.roundRect(x - 6, y - 6, w + 12, h + 12, 8); ctx.stroke(); ctx.restore();
      const label = cd > 0 ? `${e.name} · ${Math.ceil(cd)}초 뒤에` : `${e.name} · ${e.verb}`;
      ctx.font = `17px ${FONT}`;
      const tw = ctx.measureText(label).width + 22, lx = clamp(x + w / 2, tw / 2 + 6, W - tw / 2 - 6), ly = y + h + 12;
      ctx.fillStyle = cd > 0 ? 'rgba(52,58,64,.92)' : 'rgba(27,27,27,.9)';
      ctx.beginPath(); ctx.roundRect(lx - tw / 2, ly, tw, 28, 14); ctx.fill();
      ctx.fillStyle = cd > 0 ? '#ced4da' : '#ffe066'; ctx.textAlign = 'center'; ctx.fillText(label, lx, ly + 20);
    } else if (cd > 0) {                                             // 남은 시간 (시계 모양)
      const cx = x + w - 2, cy = y + 2;
      ctx.fillStyle = 'rgba(27,27,27,.6)'; circ(ctx, cx, cy, 9);
      ctx.fillStyle = 'rgba(206,212,218,.9)'; ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (cd / e.cd)); ctx.closePath(); ctx.fill();
    } else {                                                         // 쓸 수 있음: 3.5초마다 반짝
      const ph = (S.t + i * 1.2) % 3.5;
      if (ph < 0.7) sparkle(ctx, x + w - 4, y + 4, 11 * Math.sin(ph / 0.7 * Math.PI));
    }
  });
}
function sparkle(c, x, y, r) {                                       // 네 갈래 반짝이
  if (r <= 0.5) return;
  c.fillStyle = '#fff9db'; c.strokeStyle = 'rgba(240,140,0,.9)'; c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(x, y - r); c.lineTo(x + r * 0.25, y - r * 0.25); c.lineTo(x + r, y); c.lineTo(x + r * 0.25, y + r * 0.25);
  c.lineTo(x, y + r); c.lineTo(x - r * 0.25, y + r * 0.25); c.lineTo(x - r, y); c.lineTo(x - r * 0.25, y - r * 0.25);
  c.closePath(); c.fill(); c.stroke();
}

// ---- 게임 시작 / 끝 ----
function bestKey() { return `bossgame.best.${S.map.id}`; }
function loadBest() { try { return Number(localStorage.getItem(bestKey())) || 0; } catch (e) { return 0; } }
function saveBest(v) { try { localStorage.setItem(bestKey(), String(v)); } catch (e) { /* 저장 불가 환경 */ } }

function startGame(mode, mapId) {
  S.mode = mode;
  S.map = CFG.maps.find(m => m.id === mapId) || CFG.maps[0];
  S.tools = ['fist', ...S.map.items, 'watergun', 'finger'];        // 두 모드 모두 16개
  S.tool = 0;
  S.proj = []; S.parts = []; S.floats = []; S.marks = []; S.punchFx = null; S.drops = []; S.floor = [];
  S.envFx = []; S.envCd = {}; S.envUsed = {};
  S.score = 0; S.playTime = 0; S.hits = 0; S.lastHitAt = S.t; S.fingerBank = 0; S.used = {};
  S.combo = 0; S.comboT = 0; S.maxCombo = 0; S.punchStreak = 0; S.heads = 0; S.dmgTools = {}; S.newAch = []; S.flash = 0;
  S.boss = newBoss(); S.grab = null; S.standing = false; S.down = false; S.fingerHeld = false; S.paused = false;
  S.best = loadBest();
  S.bpm = bpmNow(); Music.reset(S.beat);
  S.song = (S.map.music && S.map.music[mode]) || (mode === 'score' ? 'sneaky' : 'happy');   // 맵마다 기본 곡이 다름
  if (mode === 'score') { S.standAmt = 0; toWorking(true); }
  else { S.standAmt = 1; say(line('idle'), 1.6); }
  buildToolbar(); showScreen('play');
}

function gameOver() {
  const isNew = S.score > S.best;
  if (isNew) { S.best = S.score; saveBest(S.score); }
  const G = S.grab, who = targetName(S.map);
  $('overQuote').textContent = `“${G.say || CFG.lines.caught[0]}”`;
  const result = G.action === 'paper' ? `${G.name}에게 걸려서 ${G.result || '반성문 쓰는 중...'}` : `${G.name}에게 멱살 잡혔다!`;
  $('overWho').textContent = G.self ? result : `${who}${josa(who, '이', '가')} 선생님한테 일렀다! ${result}`;
  $('overScore').textContent = S.score.toLocaleString();
  $('overBest').textContent = S.best.toLocaleString();
  $('overNew').hidden = !isNew;
  $('overInfo').textContent = `${S.map.name} · ${Math.floor(S.playTime)}초 버팀 · ${S.hits}번 명중`;
  showScreen('over');
}

// 자유 모드: 멘탈 0% → 기절 결과 화면 (기절까지 걸린 시간이 짧을수록 좋은 기록)
function koKey() { return `bossgame.ko.${S.map.id}`; }
function koScreen() {
  const t = Math.max(0.1, S.playTime), who = targetName(S.map);
  let best = 0; try { best = Number(localStorage.getItem(koKey())) || 0; } catch (e) { best = 0; }
  const isNew = !best || t < best;
  if (isNew) { best = t; try { localStorage.setItem(koKey(), t.toFixed(1)); } catch (e) { /* 저장 불가 */ } }
  let allKo = true; try { allKo = CFG.maps.every(m => localStorage.getItem(`bossgame.ko.${m.id}`)); } catch (e) { allKo = false; }
  if (allKo) unlock('allKo');
  const fav = Object.entries(S.used).sort((a, b) => b[1] - a[1])[0];
  setText('koTitle', `${who} 기절!`);
  $('koQuote').textContent = `“${S.boss.faintLine || '...(털썩)'}”`;
  setText('koTime', `${t.toFixed(1)}초`);
  setText('koBest', `${best.toFixed(1)}초`);
  $('koNew').hidden = !isNew;
  $('koInfo').textContent = `${S.map.name} · ${S.hits}대 맞고 기절 · 최고 ${S.maxCombo}콤보` + (fav ? ` · 제일 많이 쓴 도구: ${toolName(fav[0])}` : '');
  $('koAch').hidden = !S.newAch.length;
  $('koAch').textContent = `🏆 이번 판 도전 과제: ${S.newAch.join(', ')}`;
  showScreen('ko');
}

// 메뉴 뒤에 보이는 배경 화면용
function attract(mapId) {
  S.mode = 'free'; S.map = CFG.maps.find(m => m.id === mapId) || CFG.maps[0];
  S.boss = newBoss(); S.grab = null; S.standAmt = 1; S.proj = []; S.parts = []; S.floats = []; S.marks = []; S.drops = []; S.floor = [];
  S.envFx = []; S.envCd = {};
}

// ---- 매 프레임 상태 갱신 ----
function update(dt) {
  S.t += dt;
  const b = S.boss, playing = S.screen === 'play';
  S.beat += dt * S.bpm / 60;
  S.shake = Math.max(0, S.shake - dt * 40);

  // 일어서기 / 앉기 (점수 모드에서만 움직임)
  const target = S.mode === 'score' ? (S.standing ? 1 : 0) : 1;
  S.standAmt = clamp(S.standAmt + Math.sign(target - S.standAmt) * dt * 7, 0, 1);

  // 상사 공통
  b.wobT += dt; b.starT = Math.max(0, b.starT - dt);
  b.sq = Math.max(0, b.sq - dt * 0.9); b.kx *= Math.exp(-dt * 6);     // 찌그러짐, 밀림이 원래대로
  b.wetT = Math.max(0, (b.wetT || 0) - dt);
  updatePace(b, dt);
  if (playing && S.combo > 0) { S.comboT -= dt; if (S.comboT <= 0) { S.combo = 0; } }
  S.comboPop = Math.max(0, S.comboPop - dt * 4);
  S.handKick = Math.max(0, S.handKick - dt * 4);
  S.flash = Math.max(0, S.flash - dt * 2.5);
  S.toasts.forEach(o => { o.t += dt; }); S.toasts = S.toasts.filter(o => o.t < 3);
  if (b.say) { b.say.t -= dt; if (b.say.t <= 0) b.say = null; }
  if (b.exprT > 0) { b.exprT -= dt; if (b.exprT <= 0) b.expr = 'normal'; }

  if (b.state === 'fainted') {                                      // 기절: 쓰러지는 연출 뒤 결과 화면
    b.facing = 'front';
    const before = b.faintT; b.faintT += dt;
    if (playing && before < CFG.free.faintTime && b.faintT >= CFG.free.faintTime) koScreen();
  } else if (S.mode === 'free' || !playing) {
    b.facing = 'front';
    if (playing) S.playTime += dt;                                   // 자유 모드: 기절까지 걸린 시간
    if (S.t - b.lastHurt > CFG.free.recoverDelay) b.pain = Math.max(0, b.pain - dt * CFG.free.recoverPerSec);   // 계속 맞는 동안엔 회복 안 함
    b.sayCd -= dt;
    if (!b.say && b.sayCd <= 0 && S.t - S.lastHitAt > 3.5) {          // 가만히 있으면: 멀쩡할 땐 잔소리, 멘탈이 낮으면 신세 한탄
      const st = mentalStage();
      say(line(st === 3 ? 'idle3' : st === 2 ? 'idle2' : Math.random() < 0.65 ? 'nag' : 'idle'), 2.0); b.sayCd = 4.5;
    }
    if (playing && S.fingerHeld) {
      S.fingerCd -= dt;
      if (S.fingerCd <= 0) { fingerReact(); S.fingerCd = 2; }
    }
  } else {
    if (b.state !== 'caught') { S.playTime += dt; if (S.playTime >= 60) unlock('survive60'); }
    b.timer -= dt;
    switch (b.state) {
      case 'working':
        b.facing = 'back';
        b.sayCd -= dt;                                               // 뒤돌아서도 잔소리
        if (!b.say && b.sayCd <= 0 && b.timer > 1.2) { say(line('nag'), 2.0); b.sayCd = rand(3.5, 6); }
        if (b.timer <= 0) toWarning();
        break;
      case 'alerted': b.facing = 'back'; if (b.timer <= 0) toWarning(); break;
      case 'warning': b.facing = 'turn'; if (b.timer <= 0) toLooking(); break;
      case 'looking':
        b.facing = 'front';
        if (S.standAmt > 0.3) caught();
        else if (b.timer <= 0) toWorking();
        break;
      case 'caught': {
        b.caughtT += dt;
        const G = S.grab, gt = grabTime();
        if (gt >= 0 && !G.say) { G.say = pick((G.lines && G.lines.caught) || CFG.lines.caught); Snd.over(); }
        if (gt >= GRAB_WALK && !G.grabbed) {                           // 도착: 멱살 잡기 또는 반성문 내려놓기
          G.grabbed = true;
          if (G.action === 'paper') { G.say = pick((G.lines && G.lines.caughtPaper) || ['반성문 써 와!!!']); S.shake = 8; Snd.hit(2); }
          else { S.shake = 14; Snd.hit(3); }
        }
        if (G.grabbed && G.action === 'grab') S.shake = Math.max(S.shake, 3);   // 멱살 잡힌 채로 흔들림
        if (gt >= GRAB_WALK + GRAB_HOLD && S.screen === 'play') gameOver();
        break;
      }
    }
    // 손가락 욕: 일어서 있고, 상사가 쳐다보지 않는 동안 점수
    if (curTool() === 'finger' && S.standAmt > 0.9 && b.facing !== 'front') {
      S.fingerBank += CFG.score.fingerPerSec * dt * (1 + level() * 0.1);
      if (S.fingerBank >= 15) { const n = Math.floor(S.fingerBank); S.fingerBank -= n; addScore(n, 760, 380); }
    }
  }

  // 물총: 누르고 있는 동안 물이 나감 (점수 모드는 완전히 일어서야 함)
  const spraying = playing && S.down && curTool() === 'watergun' && b.state !== 'caught' &&
                   (S.mode === 'free' || S.standAmt >= 0.9);
  b.wet = Math.max(0, b.wet - dt * 0.3);
  if (spraying) {
    const n = nozzle();
    for (let i = 0; i < 3; i++) {                                    // 물줄기 (0.18초 뒤 조준점에 도착)
      const T = 0.18, tx = S.mx + rand(-6, 6), ty = S.my + rand(-6, 6);
      S.parts.push({ type: 'dot', x: n.x, y: n.y, vx: (tx - n.x) / T, vy: (ty - n.y) / T - 300 * T, g: 600,
                     life: T, max: T * 0.7, size: rand(3, 5), color: '#74c0fc' });
    }
    S.sprayTick -= dt;
    if (S.sprayTick <= 0) {
      S.sprayTick = 0.2;
      const part = hitPart(S.mx, S.my);
      if (part) sprayHit(S.mx, S.my);
    }
  }

  // 주변 사물
  if (playing) updateEnv(dt);

  // 날아가는 물건
  S.proj.forEach(p => { p.p += dt / p.dur; p.rot += p.spin * dt; if (p.p >= 1) { p.dead = true; resolveThrow(p); } });
  S.proj = S.proj.filter(p => !p.dead);
  // 떨어지는 물건: 중력 → 바닥에서 한두 번 튀고 멈추면 바닥 목록으로 옮김
  S.drops.forEach(d => {
    d.vy += 1100 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
    if (d.bounces === 0) d.rot += d.spin * dt;
    else {                                                           // 한 번 튄 뒤로는 누울 각도로 부드럽게 돌아감
      const diff = ((d.rest - d.rot) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      d.rot += diff * Math.min(1, dt * 14);
    }
    if (d.y >= d.floorY) {
      d.y = d.floorY; d.bounces++;
      if (d.bounces >= 3 || Math.abs(d.vy) < 140) {
        d.dead = true;
        S.floor.push({ id: d.id, x: d.x, y: d.y, size: d.size, rot: d.rest, shadowY: d.y + restHalf(d.id, d.size) });
        while (S.floor.length > CFG.maxFloorItems) S.floor.shift();          // 너무 많으면 오래된 것부터
        if (S.floor.length >= 30) unlock('pile30');
        S.floor.sort((a, b) => a.y - b.y);                                    // 뒤(위쪽)에 있는 것부터 그리기
      } else { d.vy *= d.bouncy ? -0.6 : -0.35; d.vx *= 0.5; d.spin *= 0.5; }   // 공은 통통 튐
    }
  });
  S.drops = S.drops.filter(d => !d.dead);
  // 파티클, 떠오르는 글자, 멍 자국
  S.parts.forEach(p => {
    p.life -= dt;
    if (p.type === 'back') {                                         // 나한테 튕겨 오는 공: 끝나면 화면에 퍽!
      p.rot += p.spin * dt;
      if (p.life <= 0) { S.shake = 12; S.flash = 0.6; floatText('퍽!', p.x1, p.y1 - 140, '#ff6b6b'); Snd.mat('ball'); Snd.hit(3); unlock('ballBack'); }
      return;
    }
    if (p.flutter) { p.vx *= Math.exp(-dt * 2.5); p.vy = Math.min(p.vy, 90); p.x += Math.sin(p.life * 9) * 40 * dt; }   // 종이/잎: 하늘하늘
    if (p.grow) p.size += p.grow * dt;                               // 가루 연기: 퍼짐
    if (p.vr) p.r += p.vr * dt;                                      // 소리 고리: 커짐
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
    if (p.rot !== undefined) p.rot += p.spin * dt;
  });
  S.parts = S.parts.filter(p => p.life > 0);
  S.floats.forEach(f => { f.y -= 50 * dt; f.life -= dt; });
  S.floats = S.floats.filter(f => f.life > 0);
  S.marks.forEach(m => { m.life -= dt; });
  S.marks = S.marks.filter(m => m.life > 0);
  if (S.punchFx) { S.punchFx.t += dt; if (S.punchFx.t > 0.25) S.punchFx = null; }

  // 배경 음악: 상사 상태에 따라 분위기가 바뀜 (들킨 뒤에는 멈춤)
  if (playing && b.state !== 'caught' && b.state !== 'fainted') {   // 들키거나 기절하면 음악 멈춤
    let mood = 'full';
    if (S.mode === 'score') {
      if (b.state === 'looking') mood = 'freeze';
      else if (b.state === 'warning') mood = 'tense';
      else if (b.state === 'working' && b.timer < CFG.music.fillBeats * beatSec()) mood = 'fill';
    }
    Music.tick(Snd.ctx(), S.beat, S.bpm, S.song, mood);
  }
}

// ---- 바닥 치우기: 쌓인 물건이 쓱 날아가며 사라짐 ----
function cleanFloor() {
  if (!S.floor.length) { floatText('치울 게 없어요', W / 2, 140, '#ced4da'); return; }
  S.floor.forEach(f => {
    const dir = f.x < S.map.bossPos.x ? -1 : 1;                        // 가까운 옆쪽으로 쓸려 나감
    S.parts.push({ type: 'item', id: f.id, size: f.size, x: f.x, y: f.y, vx: dir * rand(260, 420), vy: rand(-260, -160),
                   g: 900, rot: f.rot, spin: dir * rand(6, 10), life: 0.6, max: 0.6 });
    for (let i = 0; i < 3; i++) S.parts.push({ type: 'dot', x: f.x + rand(-10, 10), y: f.shadowY, vx: rand(-50, 50), vy: rand(-60, -20),
                                               g: 0, life: 0.5, max: 0.5, size: rand(3, 6), color: 'rgba(200,200,200,.8)' });   // 먼지
  });
  floatText(`싹 치움! (${S.floor.length}개)`, W / 2, 140, '#a5d8ff');
  S.floor = []; Snd.sweep();
  if (bumpStat('bossgame.cleans') >= 10) unlock('clean10');
}

// ---- 매 프레임 그리기 ----
function coverY() { return S.mode === 'free' ? 520 : lerp(400, 505, S.standAmt); }

function draw() {
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);                 // 지난 프레임 그림 지우기
  ctx.save();
  const b = S.boss, isCaught = b.state === 'caught', playing = S.screen === 'play';
  const lifted = isCaught && S.grab.grabbed && S.grab.action === 'grab';
  if (S.shake > 0 || lifted) {                                       // 흔들릴 때 가장자리 빈 곳이 안 보이게 살짝 확대
    ctx.translate(W / 2, H / 2); ctx.scale(1.1, 1.1); ctx.translate(-W / 2, -H / 2);
  }
  if (S.shake > 0) ctx.translate(rand(-S.shake, S.shake), rand(-S.shake, S.shake));
  if (lifted) ctx.translate(0, 26);                                  // 멱살 잡혀서 들어 올려짐 → 화면이 아래로
  drawBackground(ctx, S.map);
  if (playing) drawEnvBack(ctx);
  if (!isCaught || !S.grab.self) drawBoss(ctx);
  S.floor.forEach(f => {                                             // 바닥에 쌓인 물건 (그림자 + 물건)
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ell(ctx, f.x, f.shadowY, f.size * 0.45, Math.max(3, f.size * 0.08));
    drawItem(ctx, f.id, f.x, f.y, f.size, f.rot);
  });
  S.drops.forEach(d => drawItem(ctx, d.id, d.x, d.y, d.size, d.rot));
  drawFrontProp(ctx, S.map);
  if (playing) drawEnvFront(ctx);

  // 날아가는 물건: 막 던졌을 때(눈앞)는 엄폐물 앞에, 멀어지면 엄폐물 뒤에 그림
  const drawProj = near => S.proj.forEach(p => {
    if ((p.p < 0.3) !== near) return;
    const q = projPose(p, p.p);
    drawItem(ctx, p.id, q.x, q.y, q.size, q.rot);
  });
  drawProj(false);
  S.parts.forEach(p => { if (p.type !== 'back') drawPart(ctx, p); });

  drawCover(ctx, S.map, coverY());
  drawProj(true);
  S.parts.forEach(p => {                                             // 나한테 튕겨 오는 공 (눈앞이라 엄폐물 앞)
    if (p.type !== 'back') return;
    const e = 1 - p.life / p.max, k = e * e;
    drawItem(ctx, p.id, lerp(p.x0, p.x1, k), lerp(p.y0, p.y1, k) - 120 * Math.sin(Math.PI * e), 1 / lerp(1 / p.s0, 1 / p.s1, e), p.rot);
  });
  if (isCaught) drawGrabber(ctx);

  if (playing && !isCaught) {
    const tool = curTool(), kick = Math.sin(S.handKick * Math.PI);  // 던질 때 손이 앞으로 휙 (0→1→0)
    const lift = (1 - S.standAmt) * 240 + Math.sin(S.t * 2.4) * 3 - kick * 46;
    if (tool === 'finger' && (S.mode === 'score' || S.fingerHeld)) drawHandShape(ctx, 'finger', 770, 470 + lift, 1.15);
    else if (tool === 'watergun') drawHandShape(ctx, 'watergun', 770, 470 + lift, 1.1);
    else if (isItem(tool)) {
      drawHandShape(ctx, 'hold', 790, 520 + lift, 1);
      if (!S.proj.length || S.mode === 'free') drawItem(ctx, tool, 790, 500 + lift, itemHandPx(tool), -0.2);
    } else if (tool === 'fist' && !S.punchFx) drawHandShape(ctx, 'fist', 800, 540 + lift, 0.9);
  }
  if (S.punchFx) {                                                   // 주먹 날리는 효과
    const k = 1 - S.punchFx.t / 0.25;
    drawHandShape(ctx, 'fist', S.punchFx.x, S.punchFx.y + 30, 0.7 + k * 0.6);
  }
  if (playing && !isCaught) drawEnvUI();
  if (playing && !isCaught && (S.mode === 'free' || S.standAmt > 0.6) && curTool() !== 'finger') drawCrosshair();

  if (b.say && !(isCaught && S.grab.self)) {
    const g = bossGeom();
    if (b.state === 'fainted') {                                     // 쓰러진 머리 옆에 말풍선
      const desk = S.map.faintStyle === 'desk';
      drawSpeech(b.say.text, g.x + (desk ? 40 : -30) * g.s, g.y - (desk ? 220 : 130) * g.s);
    } else drawSpeech(b.say.text, g.x + 40 * g.s, g.y - 290 * g.s);
  }
  if (isCaught && S.grab.say && S.grab.head) drawSpeech(S.grab.say, S.grab.head.x + 60, S.grab.head.y - 40, true);
  if (playing && b.state === 'fainted' && b.faintT > 0.45) {                   // K.O.! 글자가 툭 튀어나옴
    const k = clamp((b.faintT - 0.45) / 0.25, 0, 1), pop = k < 1 ? 0.6 + k * 0.6 : 1.2 - Math.min(0.2, (b.faintT - 0.7) * 0.8);
    ctx.save(); ctx.translate(W / 2, 118); ctx.rotate(-0.08); ctx.scale(pop, pop);
    ctx.font = `88px ${FONT}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.lineWidth = 14; ctx.strokeStyle = '#1b1b1b'; ctx.strokeText('K.O.!', 0, 0);
    ctx.fillStyle = '#ffd43b'; ctx.fillText('K.O.!', 0, 0);
    ctx.font = `28px ${FONT}`; ctx.lineWidth = 7; const sub = `${targetName(S.map)} 기절!`;
    ctx.strokeText(sub, 0, 46); ctx.fillStyle = '#fff'; ctx.fillText(sub, 0, 46);
    ctx.restore();
  }
  if (playing) drawCombo();
  drawToasts();
  S.floats.forEach(f => {
    ctx.globalAlpha = clamp(f.life * 2, 0, 1);
    ctx.font = `30px ${FONT}`; ctx.textAlign = 'center';
    ctx.lineWidth = 6; ctx.strokeStyle = '#1b1b1b'; ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  });
  ctx.restore();
  if (S.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${S.flash * 0.6})`; ctx.fillRect(0, 0, W, H); }   // 공에 맞았을 때 번쩍

  if (playing && S.mode === 'score' && !isCaught) {                  // 위험 신호 (화면 가장자리)
    const danger = b.state === 'looking' ? 0.55 : b.state === 'warning' ? 0.3 + Math.sin(S.t * 30) * 0.15 : 0;
    if (danger > 0) {
      const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85);
      g.addColorStop(0, 'rgba(220,30,30,0)'); g.addColorStop(1, `rgba(220,30,30,${danger})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  }
}

// 다가와서 멱살 잡는 사람 그리기
function drawGrabber(c) {
  const G = S.grab, gt = grabTime();
  if (gt < 0) return;
  const k = clamp(gt / GRAB_WALK, 0, 1), e = k * k * (3 - 2 * k);
  const to = G.action === 'paper' ? { y: 640, s: 1.95 } : { y: 700, s: 2.6 };   // 종이 내려놓을 땐 덜 다가옴 (머리가 안 잘리게)
  const x = lerp(G.from.x, W / 2, e), y = lerp(G.from.y, to.y, e), s = lerp(G.from.s, to.s, e);
  const arrived = gt >= GRAB_WALK, grabbing = arrived && G.action === 'grab';
  G.head = { x, y: y - 224 * s };
  if (grabbing) {                                                   // 내 셔츠 깃 (상사보다 먼저 그려야 주먹이 위에 보임)
    c.fillStyle = '#4a6fa5'; c.fillRect(330, 548, 300, 70);
    c.fillStyle = '#fff';
    c.beginPath(); c.moveTo(380, 548); c.lineTo(480, 548); c.lineTo(450, 604); c.fill();
    c.beginPath(); c.moveTo(580, 548); c.lineTo(480, 548); c.lineTo(510, 604); c.fill();
  }
  c.save(); c.translate(x, y); c.scale(s, s);
  const img = Assets.get(`${G.imgMap}/boss_${grabbing ? 'grab' : 'angry'}`);
  if (img) c.drawImage(img, -94, -282, 188, 282);
  else drawBossProc(c, G.ch, 'front', 'angry', S.t, grabbing ? 'grab' : 'caught');
  if (!grabbing) drawNameTag(c, G.name);                             // 멱살 잡을 땐 주먹에 가려서 생략
  c.restore();
  if (!arrived) return;
  if (G.action === 'paper') { drawPaper(c, gt - GRAB_WALK, G.paper || {}); return; }
  if (img) return;                                                  // 이미지에는 팔이 이미 그려져 있음
  // 어깨에서 내 멱살까지 뻗은 두 팔
  const reach = clamp((gt - GRAB_WALK) / 0.15, 0, 1);
  [[-1, 410], [1, 550]].forEach(([side, fx]) => {
    const sx = x + side * 64 * s, sy = y - 182 * s, ex = lerp(sx, fx, reach), ey = lerp(sy, 552, reach);
    c.strokeStyle = G.ch.suit; c.lineWidth = 26 * s * 0.9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
    c.fillStyle = G.ch.skin; circ(c, ex, ey, 34);
    c.strokeStyle = 'rgba(120,70,40,.5)'; c.lineWidth = 3;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(ex + i * 12, ey - 30); c.lineTo(ex + i * 12, ey - 12); c.stroke(); }
  });
  c.lineCap = 'butt';
}

// 책상에 쾅 내려놓는 종이 (반성문 / 성적표). P = 맵 설정의 paper
function drawPaper(c, t, P) {
  const k = clamp(t / 0.15, 0, 1);
  c.save(); c.translate(480, 480); c.rotate(-0.05); c.scale(lerp(1.5, 1, k), lerp(1.5, 1, k)); c.globalAlpha = k;
  c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-142, -112, 300, 330);
  c.fillStyle = '#fffdf5'; c.fillRect(-150, -120, 300, 330);
  c.fillStyle = '#1b1b1b'; c.font = `44px ${FONT}`; c.textAlign = 'center'; c.fillText(P.title || '반성문', 0, -62);
  c.font = `16px ${FONT}`; c.textAlign = 'left'; c.fillText(P.sub || '', -120, -26);
  c.strokeStyle = '#ced4da'; c.lineWidth = 1.5;
  for (let y = 0; y < 200; y += 26) { c.beginPath(); c.moveTo(-120, y); c.lineTo(120, y); c.stroke(); }
  if (P.grade) {                                                     // 성적표: 빨간 동그라미 친 큰 F
    c.fillStyle = '#e03131'; c.font = `120px ${FONT}`; c.textAlign = 'center'; c.fillText(P.grade, 0, 120);
    c.strokeStyle = '#e03131'; c.lineWidth = 6; c.beginPath(); c.ellipse(0, 78, 82, 72, -0.1, 0, Math.PI * 2); c.stroke();
  }
  if (P.stamp) {
    c.save(); c.translate(80, 40); c.rotate(-0.25);
    c.strokeStyle = '#e03131'; c.lineWidth = 3; c.strokeRect(-44, -22, 88, 40);
    c.fillStyle = '#e03131'; c.font = `22px ${FONT}`; c.textAlign = 'center'; c.fillText(P.stamp, 0, 6);
    c.restore();
  }
  c.restore();
}

function drawPart(c, p) {
  c.globalAlpha = clamp(p.life / p.max * 1.5, 0, 1);
  if (p.type === 'star') star(c, p.x, p.y, p.size, p.color);
  else if (p.type === 'dot') { c.fillStyle = p.color; circ(c, p.x, p.y, p.size); }
  else if (p.type === 'puff') { c.globalAlpha *= 0.8; c.fillStyle = p.color; circ(c, p.x, p.y, p.size); }
  else if (p.type === 'spark') {                                     // 불꽃: 날아가는 방향으로 짧은 선
    c.strokeStyle = p.color; c.lineWidth = 2.5; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); c.stroke();
  } else if (p.type === 'rect' || p.type === 'squig') {
    c.save(); c.translate(p.x, p.y); c.rotate(p.rot || 0);
    if (p.type === 'squig') {                                        // 면발: 구불구불한 선
      c.strokeStyle = p.color; c.lineWidth = 3; c.beginPath();
      for (let i = 0; i <= 8; i++) c.lineTo(-p.w / 2 + p.w * i / 8, Math.sin(i * 1.6) * 3);
      c.stroke();
    } else {
      c.fillStyle = p.color; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      if (p.edge) { c.strokeStyle = p.edge; c.lineWidth = 1; c.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h); }
    }
    c.restore();
  } else if (p.type === 'ring') {                                   // 소리 고리 (ang 이 있으면 그 방향으로만 퍼지는 호)
    c.strokeStyle = p.color; c.lineWidth = 5; c.beginPath();
    if (p.ang === undefined) c.arc(p.x, p.y, p.r, 0, Math.PI * 2); else c.arc(p.x, p.y, p.r, p.ang - 0.5, p.ang + 0.5);
    c.stroke();
  } else if (p.type === 'streak') {                                  // 바람 줄기
    c.strokeStyle = 'rgba(231,245,255,.75)'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.07, p.y - p.vy * 0.07); c.stroke(); c.lineCap = 'butt';
  } else if (p.type === 'note') {                                    // 음표
    c.font = `28px ${FONT}`; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#1b1b1b';
    c.strokeText(p.ch, p.x, p.y); c.fillStyle = p.color; c.fillText(p.ch, p.x, p.y);
  } else if (p.type === 'envsprite') drawEnvSprite(c, p.e, p.x, p.y, 1, p.rot);   // 맞고 떨어지는 주변 사물
  else drawItem(c, p.id, p.x, p.y, p.size, p.rot);
  c.globalAlpha = 1;
}

// 콤보 표시 (왼쪽 위): 숫자 + 남은 시간 막대
function drawCombo() {
  if (S.combo < 2) return;
  const C = CFG.combo, win = S.mode === 'score' ? C.scoreWindow : C.window, k = clamp(S.comboT / win, 0, 1);
  const hot = S.combo >= 25 ? '#ff6b6b' : S.combo >= 10 ? '#ff922b' : '#ffd43b';
  ctx.save(); ctx.translate(26, 118); const pop = 1 + S.comboPop * 0.35; ctx.scale(pop, pop);
  ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  ctx.font = `52px ${FONT}`; ctx.lineWidth = 9; ctx.strokeStyle = '#1b1b1b'; ctx.strokeText(S.combo, 0, 0);
  ctx.fillStyle = hot; ctx.fillText(S.combo, 0, 0);
  const w = ctx.measureText(String(S.combo)).width;
  ctx.font = `22px ${FONT}`; ctx.lineWidth = 6; ctx.strokeText('콤보', w + 8, -4); ctx.fillStyle = '#fff'; ctx.fillText('콤보', w + 8, -4);
  ctx.font = `15px ${FONT}`; const m = `×${comboMult().toFixed(1)}`; ctx.lineWidth = 5; ctx.strokeText(m, w + 8, 16); ctx.fillStyle = hot; ctx.fillText(m, w + 8, 16);
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 12, 110, 6); ctx.fillStyle = hot; ctx.fillRect(0, 12, 110 * k, 6);
  ctx.restore();
}

// 도전 과제 달성 알림 (왼쪽 아래에서 쓱 나왔다 들어감. 위쪽은 K.O. 글자, 콤보, 말풍선 자리라서)
function drawToasts() {
  S.toasts.forEach((o, i) => {
    const inK = clamp(o.t / 0.25, 0, 1), outK = clamp((3 - o.t) / 0.3, 0, 1), k = Math.min(inK, outK);
    const x = 16 - (1 - k) * 420, y = 440 - i * 62;
    ctx.save(); ctx.globalAlpha = k;
    ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x, y, 380, 54, 10); ctx.fill(); ctx.stroke();
    star(ctx, x + 30, y + 27, 15, '#f08c00');
    ctx.textAlign = 'left'; ctx.fillStyle = '#5c3d00'; ctx.font = `13px ${FONT}`; ctx.fillText('도전 과제 달성!', x + 58, y + 21);
    ctx.fillStyle = '#1b1b1b'; ctx.font = `21px ${FONT}`; ctx.fillText(o.a.name, x + 58, y + 44);
    ctx.font = `12px "Noto Sans KR", sans-serif`; ctx.fillStyle = '#5c3d00'; ctx.textAlign = 'right'; ctx.fillText(o.a.desc, x + 368, y + 44);
    ctx.restore();
  });
}

function drawCrosshair() {
  const over = !!hitPart(S.mx, S.my), x = S.mx, y = S.my, env = !over && envAt(x, y);
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.55)';
  ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2.5; ctx.strokeStyle = over ? '#ff4d4d' : env ? '#ffd43b' : '#fff';
  ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.moveTo(x - 24, y); ctx.lineTo(x - 8, y); ctx.moveTo(x + 8, y); ctx.lineTo(x + 24, y);
  ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 8); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 24);
  ctx.stroke();
}

// 말풍선: (hx, hy) = 말풍선 왼쪽 아래 꼬리 근처. big=true면 크게 (멱살 잡을 때)
function drawSpeech(text, hx, hy, big) {
  ctx.font = `${big ? 34 : 24}px ${FONT}`;
  const w = ctx.measureText(text).width + 32, h = big ? 60 : 46;
  const x = clamp(hx, 10, W - w - 10), y = clamp(hy - h, 58, H - h - 8);   // 58: 위쪽 점수판과 겹치지 않게
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 18, y + h - 2); ctx.lineTo(x + 6, y + h + 16); ctx.lineTo(x + 34, y + h - 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 18, y + h); ctx.lineTo(x + 6, y + h + 16); ctx.lineTo(x + 34, y + h); ctx.stroke();
  ctx.fillStyle = '#1b1b1b'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 16, y + h / 2 + 1); ctx.textBaseline = 'alphabetic';
}

// ---------------------------------------------------------
// 5. 입력 (마우스 / 터치 / 키보드)
// ---------------------------------------------------------
const KEYS = '1234567890qwerty';                                    // 도구 16개 단축키
function setMouse(e) {
  const r = cv.getBoundingClientRect();
  S.mx = (e.clientX - r.left) / r.width * W;
  S.my = (e.clientY - r.top) / r.height * H;
}
cv.addEventListener('pointermove', setMouse);
cv.addEventListener('pointerdown', e => {
  if (S.screen !== 'play' || S.paused || S.boss.state === 'caught' || S.boss.state === 'fainted') return;
  Snd.ensure(); setMouse(e);
  if (S.mode === 'free') {                                           // 주변 사물을 누르면 그 사물이 대신 공격 (상대 몸이 앞에 있으면 상대가 먼저)
    const env = !hitPart(S.mx, S.my) && envAt(S.mx, S.my);
    if (env) { useEnv(env); return; }
  }
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
  S.down = true;
  S.sprayCounted = false;   // 물총: 한 번 누를 때마다 명중 횟수 1번만 셈
  const tool = curTool();
  S.used[tool] = (S.used[tool] || 0) + 1;                          // 결과 화면의 "제일 많이 쓴 도구"
  if (Object.keys(S.used).length >= S.tools.length) unlock('allTools');
  if (S.mode === 'score') { S.standing = true; return; }           // 점수 모드: 누르는 동안 일어섬
  if (tool === 'fist') punch(S.mx, S.my);
  else if (isItem(tool)) throwItem(tool, S.mx, S.my);
  else if (tool === 'finger') { S.fingerHeld = true; S.fingerCd = 2; fingerReact(); }
});
function release(e, cancelled) {
  if (!S.down) return;
  S.down = false;
  if (e) setMouse(e);
  if (S.mode === 'score') {
    // 완전히 일어선 상태에서 손을 떼야 던져짐 (살짝 클릭으로는 못 던짐)
    if (!cancelled && S.standAmt >= 0.9 && S.boss.state !== 'caught') {
      const env = !hitPart(S.mx, S.my) && envAt(S.mx, S.my);
      if (env) useEnv(env);                                          // 주변 사물 (도구와 상관없이)
      else if (isItem(curTool())) throwItem(curTool(), S.mx, S.my);
      else if (curTool() === 'fist') punch(S.mx, S.my);
    }
    S.standing = false;
  }
  S.fingerHeld = false;
}
cv.addEventListener('pointerup', e => release(e, false));
cv.addEventListener('pointercancel', () => release(null, true));
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => {
  if (S.screen !== 'play') return;
  e.preventDefault(); selectTool((S.tool + (e.deltaY > 0 ? 1 : -1) + S.tools.length) % S.tools.length);
}, { passive: false });
window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;                       // 이름 입력 중에는 단축키 무시
  if (S.screen === 'play') {
    const n = KEYS.indexOf(e.key.toLowerCase());
    if (n >= 0 && n < S.tools.length) selectTool(n);
    if (e.key === 'Escape' || e.key === 'p') togglePause();
    if (e.key === 'c') cleanFloor();
  } else if ((S.screen === 'ko' || S.screen === 'over') && (e.key === 'r' || e.key === 'Enter')) {
    startGame(S.mode, S.map.id);                                     // 결과 화면에서 R / Enter: 바로 새 게임
  } else if (S.screen === 'pause' && (e.key === 'Escape' || e.key === 'p')) togglePause();
  if (e.key === 'm') toggleMute();
  if (e.key === 'n' && (S.screen === 'play' || S.screen === 'pause')) nextSong();
});

// ---------------------------------------------------------
// 6. 화면 (메뉴, 도구 막대, 점수판)
// ---------------------------------------------------------
const screens = ['title', 'maps', 'name', 'pause', 'over', 'ko', 'ach'];
let pendingMode = 'free', pendingMap = null;

function showScreen(name) {
  S.screen = name === 'pause' ? 'pause' : name;
  screens.forEach(s => { $('scr-' + s).hidden = s !== name; });
  const inGame = name === 'play' || name === 'pause';
  $('hud').hidden = !inGame; $('toolbar').hidden = !inGame;
  $('help').textContent = !inGame ? '' : S.mode === 'free'
    ? '클릭: 사용 · 손가락 욕은 누르고 있기 · 1~0, Q~Y / 휠: 도구 변경 · C: 바닥 치우기 · 멘탈 0%가 되면 기절!'
    : '누르고 있기: 일어나서 조준 · 떼기: 던지기/주먹 · "두구두구" 소리가 나면 숨기! 음악이 멈추면 쳐다보는 중';
  if (name === 'maps') renderMaps();
  if (name === 'title') updateAchCount();
}

function togglePause() {
  if (S.screen === 'play') {
    if (S.boss.state === 'caught') return;
    S.paused = true; release(null, true); showScreen('pause');
  } else if (S.screen === 'pause') { S.paused = false; showScreen('play'); }
}
// 곡 바꾸기: 지금 모드의 곡 목록에서 다음 곡으로
function nextSong() {
  const list = S.mode === 'score' ? CFG.music.scoreSongs : CFG.music.freeSongs;
  S.song = list[(list.indexOf(S.song) + 1) % list.length];
  S.floats = S.floats.filter(f => !f.text.startsWith('♪'));        // 빨리 여러 번 눌러도 이름이 겹치지 않게 이전 이름은 지움
  floatText(`♪ ${Music.name(S.song)}`, W / 2, 110, '#a5d8ff');
}
function toggleMute() {
  const m = Snd.toggle(), btn = $('btnMute');
  btn.querySelector('i').textContent = m ? '🔇' : '🔊';            // 휴대폰에서는 아이콘만 보임
  btn.querySelector('span').textContent = m ? '소리 꺼짐' : '소리 켜짐';
  btn.setAttribute('aria-pressed', String(m));
}

function iconCanvas(id) {
  const c = document.createElement('canvas'), dpr = 2;
  c.width = 52 * dpr; c.height = 52 * dpr; c.className = 'ico';
  const k = c.getContext('2d'); k.scale(dpr, dpr);
  drawItem(k, id, 26, 26, id === 'fist' || id === 'finger' ? 40 : 40, 0);
  return c;
}
function toolName(id) { return { fist: '주먹', finger: '손가락 욕', watergun: '물총' }[id] || CFG.items[id].name; }

function buildToolbar() {
  const bar = $('toolbar'); bar.innerHTML = '';
  S.tools.forEach((id, i) => {
    const btn = document.createElement('button');
    btn.className = 'tool'; btn.type = 'button'; btn.dataset.i = i; btn.title = toolName(id);   // 마우스를 올리면 전체 이름
    btn.appendChild(iconCanvas(id));
    const lab = document.createElement('span'); lab.textContent = toolName(id); btn.appendChild(lab);
    const key = document.createElement('kbd'); key.textContent = (KEYS[i] || '').toUpperCase(); btn.appendChild(key);
    btn.addEventListener('click', () => selectTool(i));
    bar.appendChild(btn);
  });
  selectTool(0);
}
function selectTool(i) {
  if (S.down) return;               // 조준 중에는 도구 변경 안 됨
  S.tool = i; S.fingerHeld = false;
  [...$('toolbar').children].forEach((b, j) => b.classList.toggle('on', j === i));
}

function renderMaps() {
  $('mapsTitle').textContent = pendingMode === 'free' ? '자유 모드 · 맵 선택' : '점수 모드 · 맵 선택';
  $('mapsRule').textContent = pendingMode === 'free'
    ? '모든 도구를 마음껏 쓰세요. 게임오버는 없습니다.'
    : '상사가 등을 돌린 동안만 일어나서 공격하세요. 쳐다볼 때 서 있으면 게임오버!';
  const box = $('mapList'); box.innerHTML = '';
  CFG.maps.forEach(m => {
    const card = document.createElement('button');
    card.type = 'button'; card.className = 'mapcard';
    const th = document.createElement('canvas'); th.width = 320; th.height = 200;
    const k = th.getContext('2d'); k.scale(320 / W, 200 / H); drawBackground(k, m);
    k.save(); k.translate(m.bossPos.x, m.bossPos.y); k.scale(m.bossPos.scale, m.bossPos.scale);
    drawBossProc(k, m.boss, 'front', 'normal', 0, 'free'); k.restore();
    drawFrontProp(k, m);
    const name = document.createElement('strong'); name.textContent = m.name;
    const who = document.createElement('span'); who.className = 'who'; who.textContent = `상대: ${targetName(m)}`;
    const desc = document.createElement('span'); desc.className = 'desc'; desc.textContent = m.desc;
    card.append(th, name, who, desc);
    if (pendingMode === 'score') {
      let best = 0; try { best = Number(localStorage.getItem(`bossgame.best.${m.id}`)) || 0; } catch (e) { best = 0; }
      const bs = document.createElement('span'); bs.className = 'best'; bs.textContent = `최고 점수 ${best.toLocaleString()}`;
      card.append(bs);
    }
    card.addEventListener('click', () => { Snd.ensure(); openNameScreen(m); });
    box.appendChild(card);
  });
}

// 이름 입력 화면
function openNameScreen(m) {
  pendingMap = m;
  $('nameTitle').textContent = m.tattle ? '누구를 괴롭힐까요?' : '누구를 혼내 줄까요?';
  $('nameRule').textContent = `${m.name} · 비워 두면 '${m.bossName}'(으)로 시작해요.`;
  let saved = '';
  try { saved = localStorage.getItem(nameKey(m)) || ''; } catch (e) { saved = ''; }
  $('nameInput').value = saved; $('nameInput').placeholder = m.bossName;
  showScreen('name');
  setTimeout(() => $('nameInput').focus(), 30);
}
$('nameForm').addEventListener('submit', e => {
  e.preventDefault();
  saveName(pendingMap, $('nameInput').value);
  startGame(pendingMode, pendingMap.id);
});
$('btnNameBack').addEventListener('click', () => showScreen('maps'));

// HUD 갱신 (바뀐 경우에만 글자 교체)
const hudCache = {};
function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
function updateHud() {
  if (S.screen !== 'play' && S.screen !== 'pause') return;
  const free = S.mode === 'free';
  $('hudScoreBox').hidden = free; $('hudMental').hidden = !free;
  setText('hudMap', `${S.map.name} · ${targetName(S.map)}`);
  $('btnClean').disabled = !S.floor.length;
  if (free) {
    const mental = Math.round(100 - S.boss.pain);
    $('mentalFill').style.width = mental + '%';
    setText('mentalNum', `${mental}%`);
    setText('hudHits', `${S.hits}대`);
  } else {
    setText('hudScore', S.score.toLocaleString());
    setText('hudBest', Math.max(S.best, S.score).toLocaleString());
    setText('hudLevel', `Lv.${level() + 1}`);
    const st = S.boss.state === 'caught' ? '들켰다!' : S.standAmt > 0.3 ? '일어섬 · 조심!' : '숨는 중';
    setText('hudStance', st);
    $('hudStance').classList.toggle('up', S.standAmt > 0.3 || S.boss.state === 'caught');
  }
}

// 버튼 연결
$('btnFree').addEventListener('click', () => { pendingMode = 'free'; showScreen('maps'); });
$('btnScore').addEventListener('click', () => { pendingMode = 'score'; showScreen('maps'); });
$('btnMapsBack').addEventListener('click', () => showScreen('title'));
$('btnPause').addEventListener('click', togglePause);
$('btnMute').addEventListener('click', toggleMute);
$('btnSong').addEventListener('click', () => { Snd.ensure(); nextSong(); });
$('btnResume').addEventListener('click', togglePause);
$('btnPauseMaps').addEventListener('click', () => { S.paused = false; pendingMode = S.mode; attract(S.map.id); showScreen('maps'); });
$('btnPauseHome').addEventListener('click', () => { S.paused = false; attract('office'); showScreen('title'); });
$('btnRetry').addEventListener('click', () => startGame(S.mode, S.map.id));
$('btnOverMaps').addEventListener('click', () => { pendingMode = 'score'; attract(S.map.id); showScreen('maps'); });
$('btnOverHome').addEventListener('click', () => { attract('office'); showScreen('title'); });
$('btnKoRetry').addEventListener('click', () => startGame('free', S.map.id));
$('btnKoMaps').addEventListener('click', () => { pendingMode = 'free'; attract(S.map.id); showScreen('maps'); });
$('btnKoHome').addEventListener('click', () => { attract('office'); showScreen('title'); });
$('btnClean').addEventListener('click', () => { Snd.ensure(); cleanFloor(); });
$('btnAch').addEventListener('click', () => { renderAch(); showScreen('ach'); });
$('btnAchBack').addEventListener('click', () => { updateAchCount(); showScreen('title'); });

// 도전 과제 목록 화면
function renderAch() {
  const done = achDone(), list = $('achList'); list.innerHTML = '';
  CFG.achievements.forEach(a => {
    const li = document.createElement('li'); li.className = done[a.id] ? 'ok' : '';
    li.innerHTML = `<b></b><span></span>`;
    li.querySelector('b').textContent = (done[a.id] ? '🏆 ' : '🔒 ') + a.name;
    li.querySelector('span').textContent = a.desc;
    list.appendChild(li);
  });
  setText('achTitle', `도전 과제 ${Object.keys(done).filter(k => CFG.achievements.some(a => a.id === k)).length} / ${CFG.achievements.length}`);
}
function updateAchCount() {
  const done = achDone(), n = CFG.achievements.filter(a => done[a.id]).length;
  $('achCount').textContent = `${n}/${CFG.achievements.length}`;
}
updateAchCount();

// ---------------------------------------------------------
// 7. 메인 루프
// ---------------------------------------------------------
attract('office');
showScreen('title');
const st = Assets.stats;
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!S.paused) update(dt);
  draw(); updateHud();
  const s = st(); $('assetInfo').textContent = `적용된 이미지 ${s.loaded} / ${s.total}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// 테스트용으로 상태를 밖에서 볼 수 있게 열어둠
window.__game = { S, startGame, hitPart, bossGeom, caught, itemPx, itemHandPx, cleanFloor, faint, unlock, achDone, useEnv, envList, envAt, bossHead };
})();
