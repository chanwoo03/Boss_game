// =============================================================
//  배경 음악 (파일 없이 코드로 연주)
//  - 박자 시계(beat)는 game.js가 들고 있고, 여기서는 그 박자에 맞춰 음을 미리 예약만 함
//  - 곡: sneaky(점수 모드: 살금살금), happy(자유 모드: 신나는 곡)
//  - mood(분위기)에 따라 연주가 바뀜
//      full   = 평소 연주
//      fill   = 평소 연주 + 작은북이 점점 세게 "두구두구" (곧 뒤돌아본다는 신호)
//      tense  = 멜로디가 끊기고 낮은 음만 빠르게 반복 (돌아보는 중)
//      freeze = 음악이 멈추고 째깍 소리만 (쳐다보는 중 → 움직이면 걸림)
// =============================================================
window.Music = (() => {
  let ac = null, bus = null, noiseBuf = null, muted = false;
  let next = 0;                       // 다음에 예약할 16분음표 번호
  const VOL = 0.32;

  // 'C#4' 같은 음 이름 → 주파수(Hz)
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function hz(name) {
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
    const midi = 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function setup(ctx) {
    if (ac === ctx) return;
    ac = ctx;
    bus = ac.createGain(); bus.gain.value = muted ? 0 : VOL; bus.connect(ac.destination);
    const n = Math.floor(ac.sampleRate * 0.5);
    noiseBuf = ac.createBuffer(1, n, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }

  // ---- 악기 ----
  function note(t, name, dur, type, vol, cutoff) {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = type; o.frequency.value = hz(name);
    f.type = 'lowpass'; f.frequency.value = cutoff || 4000;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(t, dur, vol, freq, ftype) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = ftype || 'highpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.02);
  }
  function kick(t, vol) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g).connect(bus); o.start(t); o.stop(t + 0.18);
  }
  const hat = (t, v) => noise(t, 0.03, v || 0.05, 7000);
  const snare = (t, v) => noise(t, 0.09, v || 0.12, 1800, 'bandpass');
  const block = (t, v) => note(t, 'E6', 0.05, 'sine', v || 0.12);   // 우드블록 "똑"

  // ---- 곡 ----
  // 4마디 반복. 각 마디는 [16분음표 위치(0~15), 음, 길이(16분음표 수)] 목록
  const SONGS = {
    sneaky: {   // 살금살금: 다단조, 짧게 끊어 치는 베이스 + 까치발 멜로디
      bass: [
        [[0, 'C2'], [4, 'G2'], [8, 'Eb2'], [12, 'G2']],
        [[0, 'Ab1'], [4, 'Eb2'], [8, 'C2'], [12, 'Eb2']],
        [[0, 'F1'], [4, 'C2'], [8, 'Ab1'], [12, 'C2']],
        [[0, 'G1'], [4, 'D2'], [8, 'B1'], [12, 'D2'], [14, 'G1']]
      ],
      lead: [
        [[0, 'C5'], [2, 'D5'], [3, 'Eb5'], [6, 'G5'], [10, 'F5'], [12, 'Eb5'], [14, 'D5']],
        [[0, 'C5'], [4, 'Ab4'], [6, 'C5'], [8, 'Eb5'], [12, 'D5']],
        [[0, 'F5'], [2, 'Eb5'], [4, 'D5'], [6, 'C5'], [8, 'Ab4'], [12, 'C5']],
        [[0, 'B4'], [2, 'C5'], [4, 'D5'], [8, 'G4'], [10, 'B4'], [12, 'D5'], [14, 'F5']]
      ],
      play(t, bar, k, sps) {
        this.bass[bar].forEach(([s, n]) => { if (s === k) note(t, n, 0.2, 'square', 0.16, 420); });
        this.lead[bar].forEach(([s, n]) => { if (s === k) note(t, n, sps * 1.1, 'square', 0.06, 2400); });
        if (k % 4 === 2) hat(t, 0.04);
        if (k === 4 || k === 12) block(t, 0.08);
      }
    },
    happy: {    // 신나는 곡: 다장조, 쿵짝 베이스
      chords: [['C2', 'G2', ['C4', 'E4', 'G4']], ['F1', 'C2', ['F4', 'A4', 'C5']], ['G1', 'D2', ['D4', 'G4', 'B4']], ['C2', 'G2', ['C4', 'E4', 'G4']]],
      lead: [
        [[0, 'E5'], [2, 'G5'], [4, 'C6'], [6, 'G5'], [8, 'E5'], [10, 'G5'], [12, 'A5', 2], [14, 'G5']],
        [[0, 'F5'], [2, 'A5'], [4, 'C6'], [6, 'A5'], [8, 'F5'], [12, 'E5'], [14, 'F5']],
        [[0, 'D5'], [2, 'G5'], [4, 'B5'], [6, 'D6'], [8, 'C6'], [10, 'B5'], [12, 'A5'], [14, 'B5']],
        [[0, 'C6', 3], [4, 'G5'], [6, 'E5'], [8, 'C5', 3], [12, 'G4', 3]]
      ],
      play(t, bar, k, sps) {
        const [root, fifth, triad] = this.chords[bar];
        if (k === 0) note(t, root, 0.25, 'triangle', 0.4);
        if (k === 8) note(t, fifth, 0.25, 'triangle', 0.4);
        if (k === 4 || k === 12) triad.forEach(n => note(t, n, 0.1, 'square', 0.025, 1800));
        this.lead[bar].forEach(([s, n, len]) => { if (s === k) note(t, n, sps * (len || 1.3), 'triangle', 0.13); });
        if (k === 0 || k === 8) kick(t, 0.5);
        if (k === 4 || k === 12) snare(t, 0.1);
        if (k % 4 === 2) hat(t, 0.04);
      }
    }
  };

  function playStep(songId, step, t, mood, sps) {
    const s = ((step % 64) + 64) % 64, bar = s >> 4, k = s & 15;
    if (mood === 'freeze') { if (k % 4 === 0) block(t, k === 0 ? 0.1 : 0.05); return; }   // 째깍... 째깍...
    if (mood === 'tense') { note(t, k % 2 ? 'Db2' : 'C2', sps * 0.9, 'sawtooth', 0.07, 500); if (k % 2 === 0) hat(t, 0.05); return; }
    SONGS[songId].play(t, bar, k, sps);
    if (mood === 'fill') snare(t, 0.05 + (k % 8) * 0.02);                                // 두구두구두구
  }

  return {
    // 박자 위치를 다시 맞춤 (게임 시작 / 일시정지 해제 때)
    reset(beat) { next = Math.ceil(beat * 4 - 1e-6); },
    setMuted(m) { muted = m; if (bus) bus.gain.value = m ? 0 : VOL; },
    // 매 프레임 호출: 지금부터 0.15초 안에 나올 음을 미리 예약 (프레임이 들쭉날쭉해도 박자가 안 흔들림)
    tick(ctx, beat, bpm, songId, mood) {
      const now = beat * 4;                                          // 지금 위치 (16분음표 단위)
      if (!ctx || ctx.state !== 'running') { next = Math.ceil(now); return; }
      setup(ctx);
      const sps = 60 / bpm / 4;                                      // 16분음표 하나의 길이(초)
      if (next < now - 2) next = Math.ceil(now);                     // 화면이 멈췄다 돌아오면 밀린 음은 건너뜀
      while (next <= now + 0.15 / sps) {
        const t = ac.currentTime + (next - now) * sps;
        playStep(songId, next, Math.max(t, ac.currentTime), mood, sps);
        next++;
      }
    }
  };
})();
