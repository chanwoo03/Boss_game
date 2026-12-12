// =============================================================
//  스모크 테스트: 게임이 실제 브라우저에서 오류 없이 도는지 확인
//
//  준비:  npm i -D playwright && npx playwright install chromium   (이미 있으면 생략)
//  실행:  python3 -m http.server 8765        (프로젝트 폴더에서, 다른 터미널)
//         node tests/smoke.js [http://localhost:8765]
//  결과:  통과/실패를 출력하고, 화면은 tests/shots/ 에 저장 (git에는 안 올라감)
// =============================================================
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.argv[2] || 'http://localhost:8765';
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  const errors = [], fails = [];
  page.on('pageerror', e => errors.push(e.message));
  const check = (ok, msg) => { console.log(`${ok ? '통과' : '실패'}  ${msg}`); if (!ok) fails.push(msg); };
  const clip = { x: 75, y: 106, width: 950, height: 594 };

  await page.goto(`${BASE}/index.html`);
  await page.waitForTimeout(1500);
  console.log(await page.textContent('#assetInfo'));

  const maps = await page.evaluate(() => window.GAME_CONFIG.maps.map(m => m.id));
  for (const id of maps) {
    for (const mode of ['free', 'score']) {
      await page.evaluate(([m, id]) => window.__game.startGame(m, id), [mode, id]);
      await page.waitForTimeout(500);
      const [n, want] = await page.evaluate(() => [window.__game.S.tools.length, window.__game.S.map.items.length + 3]);
      check(n === want && n <= 16, `${id}/${mode}: 도구 ${n}개 (물건 + 주먹/물총/손가락 욕 = ${want}, 단축키 16개 이하)`);
      await page.screenshot({ path: path.join(SHOTS, `${id}-${mode}.png`), clip });
    }
    // 들켰을 때 → 게임 오버 화면까지
    await page.evaluate(id => { window.__game.startGame('score', id); window.__game.caught(); }, id);
    await page.waitForTimeout(2200);
    await page.screenshot({ path: path.join(SHOTS, `${id}-caught.png`), clip });
    await page.waitForTimeout(3000);
    check(await page.isVisible('#scr-over'), `${id}: 들킨 뒤 게임 오버 화면이 뜸`);
  }

  // 점수 모드: 상사가 반 마디(2박자) 경계에서 돌아보기 시작하는지
  await page.evaluate(() => window.__game.startGame('score', 'office'));
  const beat = await page.evaluate(() => new Promise(res => {
    const S = window.__game.S, t0 = performance.now();
    (function f() {
      if (S.boss.state === 'warning') return res(S.beat);
      if (performance.now() - t0 > 20000) return res(null);
      requestAnimationFrame(f);
    })();
  }));
  const off = beat === null ? 99 : Math.abs(beat / 2 - Math.round(beat / 2)) * 2;
  check(off < 0.15, `돌아보기 시작 박자 = ${beat && beat.toFixed(3)} (2의 배수 근처여야 함)`);

  // 물건 크기: 이미지 여백을 재서 맞췄는지, 실제 크기 순서대로인지 (키보드 > 볼펜)
  const sz = await page.evaluate(() => { window.__game.startGame('free', 'office');
    return { box: !!window.Assets.box('items/keyboard'), kb: window.__game.itemPx('keyboard'), pen: window.__game.itemPx('pen') }; });
  check(sz.box && sz.kb > sz.pen * 2, `물건 크기: 키보드 ${Math.round(sz.kb)}px > 볼펜 ${Math.round(sz.pen)}px, 여백 측정 ${sz.box}`);

  // 던진 물건이 바닥에 떨어져 쌓이는지
  await page.evaluate(() => { const S = window.__game.S; S.tool = S.tools.indexOf('keyboard'); });
  const cb = await page.$eval('canvas', c => { const r = c.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  const head = await page.evaluate(() => { const S = window.__game.S; S.boss.stun = 99; const g = window.__game.bossGeom(); return { x: g.x, y: g.y - 224 * g.s }; });   // 걷지 않게 멈추고 머리 위치
  await page.mouse.move(cb.x + head.x / 960 * cb.w, cb.y + head.y / 600 * cb.h);
  await page.mouse.down(); await page.mouse.up();
  await page.waitForTimeout(2000);
  const fl = await page.evaluate(() => window.__game.S.floor.length);
  check(fl === 1, `던진 물건이 바닥에 쌓임 (${fl}개)`);
  await page.screenshot({ path: path.join(SHOTS, 'office-floor.png'), clip });

  // 바닥 치우기 (C 키)
  await page.keyboard.press('c'); await page.waitForTimeout(200);
  check(await page.evaluate(() => window.__game.S.floor.length) === 0, '바닥 치우기(C)로 쌓인 물건이 사라짐');

  // 자유 모드: 멘탈 0% → 기절 → 결과 화면 → 새 게임
  await page.evaluate(() => { const S = window.__game.S; S.boss.pain = 99; S.tool = S.tools.indexOf('keyboard'); });
  const head2 = await page.evaluate(() => { const S = window.__game.S; S.boss.stun = 99; const g = window.__game.bossGeom(); return { x: g.x, y: g.y - 224 * g.s }; });
  await page.mouse.move(cb.x + head2.x / 960 * cb.w, cb.y + head2.y / 600 * cb.h);
  await page.mouse.down(); await page.mouse.up();
  await page.waitForTimeout(1200);
  check(await page.evaluate(() => window.__game.S.boss.state) === 'fainted', '멘탈 0%가 되면 기절');
  await page.screenshot({ path: path.join(SHOTS, 'office-faint.png'), clip });
  await page.waitForTimeout(2200);
  check(await page.isVisible('#scr-ko'), '기절 뒤 결과 화면이 뜸');
  await page.click('#btnKoRetry'); await page.waitForTimeout(300);
  const re = await page.evaluate(() => [window.__game.S.screen, window.__game.S.boss.state, window.__game.S.boss.pain]);
  check(re[0] === 'play' && re[1] !== 'fainted' && re[2] === 0, `새 게임 버튼으로 다시 시작 (${re.join(', ')})`);

  // 콤보와 도전 과제
  await page.evaluate(() => { window.__game.startGame('free', 'office'); const S = window.__game.S; S.boss.stun = 99; S.tool = S.tools.indexOf('pen'); });
  const g3 = await page.evaluate(() => { const g = window.__game.bossGeom(); return { x: g.x, y: g.y - 150 * g.s }; });
  for (let i = 0; i < 4; i++) { await page.mouse.move(cb.x + g3.x / 960 * cb.w, cb.y + g3.y / 600 * cb.h); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(250); }
  await page.waitForTimeout(250);
  const cm = await page.evaluate(() => window.__game.S.maxCombo);
  check(cm >= 4, `연달아 맞히면 콤보가 오름 (최고 ${cm}콤보)`);
  const ach = await page.evaluate(() => window.__game.achDone());
  check(!!ach.firstKo, `도전 과제 저장됨 (첫 K.O.: ${!!ach.firstKo})`);
  // 주변 사물: 배경의 물건을 클릭하면 대신 공격 (들고 있는 물건은 안 던짐), 쓰고 나면 기다려야 함
  const at = async (x, y) => page.mouse.move(cb.x + x / 960 * cb.w, cb.y + y / 600 * cb.h);
  await page.evaluate(() => { window.__game.startGame('free', 'office'); const S = window.__game.S; S.boss.stun = 99; S.tool = S.tools.indexOf('pen'); });
  await at(779, 151); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(150);
  const e1 = await page.evaluate(() => { const S = window.__game.S; return { cd: S.envCd.clock || 0, proj: S.proj.length, hits: S.hits, fx: S.envFx.length }; });
  check(e1.cd > 0 && e1.proj === 0 && e1.hits === 1, `주변 사물(벽시계) 클릭 → 알람 공격, 볼펜은 안 던짐 (대기 ${e1.cd.toFixed(1)}초, 명중 ${e1.hits})`);
  await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(100);
  const e2 = await page.evaluate(() => window.__game.S.envFx.length);
  check(e2 <= e1.fx, `대기 시간 중에는 다시 못 씀 (진행 중 효과 ${e2}개)`);
  await at(780, 228); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(800);
  const e3 = await page.evaluate(() => { const S = window.__game.S; return { hits: S.hits, wet: S.boss.wetT }; });
  check(e3.hits === 2 && e3.wet > 0, `정수기 물통이 날아가 머리에 맞고 젖음 (명중 ${e3.hits})`);
  await page.screenshot({ path: path.join(SHOTS, 'env-office.png'), clip });
  // 떨어지는 액자: 상대가 바로 아래에 없으면 빗나감 / 점수 모드에서는 안 나옴
  await page.evaluate(() => { window.__game.startGame('free', 'classroom'); window.__game.S.boss.stun = 99; });
  await at(628, 97); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(900);
  const e4 = await page.evaluate(() => ({ cd: window.__game.S.envCd.frame || 0, hits: window.__game.S.hits }));
  check(e4.cd > 0 && e4.hits === 0, `급훈 액자: 상대가 아래에 없으면 바닥에 떨어져 빗나감 (명중 ${e4.hits})`);
  const e5 = await page.evaluate(() => { window.__game.startGame('score', 'classroom'); return window.__game.envList().map(e => e.id).join(','); });
  check(!e5.includes('frame'), `점수 모드 교실에는 액자가 없음 (${e5})`);
  // 점수 모드: 일어서서 주변 사물 위에서 손을 떼면 작동 + 점수
  await page.evaluate(() => { window.__game.startGame('score', 'lecture'); window.__game.S.boss.timer = 9; });
  await at(495, 55); await page.mouse.down(); await page.waitForTimeout(400); await page.mouse.up(); await page.waitForTimeout(200);
  const e6 = await page.evaluate(() => ({ score: window.__game.S.score, cd: window.__game.S.envCd.projector || 0 }));
  check(e6.cd > 0 && e6.score > 0, `점수 모드: 일어서서 빔프로젝터 → 점수 ${e6.score}`);
  await page.screenshot({ path: path.join(SHOTS, 'env-lecture-score.png'), clip });

  await page.evaluate(() => window.__game.startGame('free', 'office')); await page.keyboard.press('Escape'); await page.click('#btnPauseHome');
  await page.click('#btnAch'); await page.waitForTimeout(200);
  const achN = await page.$$eval('#achList li', l => l.length);
  check(achN === await page.evaluate(() => window.GAME_CONFIG.achievements.length), `도전 과제 화면에 ${achN}개 표시`);
  await page.screenshot({ path: path.join(SHOTS, 'achievements.png'), clip });

  check(errors.length === 0, `자바스크립트 오류 없음 ${errors.length ? JSON.stringify(errors) : ''}`);
  await browser.close();
  console.log(fails.length ? `\n실패 ${fails.length}개` : '\n전부 통과');
  process.exit(fails.length ? 1 : 0);
})();
