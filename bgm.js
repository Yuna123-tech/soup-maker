/* 으스스한 배경음 — 파일 없이 브라우저(Web Audio)에서 그때그때 만들어 내는 소리입니다.
   저작권 걱정이 없고, 외부로 아무것도 요청하지 않으며, 아무것도 저장하지 않습니다. */
(function () {
'use strict';
const NOTES = [440, 466.16, 523.25, 587.33, 622.25, 659.25, 830.61, 880]; // A 화성단음계 느낌
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function noiseBuffer(ctx, sec) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
  let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // 갈색 잡음
  return b;
}
function impulse(ctx, sec) {
  const n = ctx.sampleRate * sec, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
  return b;
}
// 소리 그래프를 만들고, 음표를 [t0, t1) 구간에 예약하는 함수를 돌려줍니다 (실시간·녹음 공용).
function build(ctx, out) {
  const rev = ctx.createConvolver(); rev.buffer = impulse(ctx, 3.2);
  const revGain = ctx.createGain(); revGain.gain.value = 0.9; rev.connect(revGain).connect(out);
  // 낮게 깔리는 울림
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 6;
  const droneGain = ctx.createGain(); droneGain.gain.value = 0.22; lp.connect(droneGain); droneGain.connect(out); droneGain.connect(rev);
  [[55, 'sine', 0.9], [55.35, 'sine', 0.9], [82.41, 'triangle', 0.25], [110.6, 'sine', 0.12]].forEach(([f, type, g]) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const gg = ctx.createGain(); gg.gain.value = g; o.connect(gg).connect(lp); o.start();
  });
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.045; const lfoG = ctx.createGain(); lfoG.gain.value = 140; lfo.connect(lfoG).connect(lp.frequency); lfo.start();
  // 바람 소리
  const ns = ctx.createBufferSource(); ns.buffer = noiseBuffer(ctx, 6); ns.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.9;
  const windG = ctx.createGain(); windG.gain.value = 0.05; ns.connect(bp).connect(windG); windG.connect(out); windG.connect(rev); ns.start();
  const wl = ctx.createOscillator(); wl.frequency.value = 0.07; const wlG = ctx.createGain(); wlG.gain.value = 300; wl.connect(wlG).connect(bp.frequency); wl.start();
  const wl2 = ctx.createOscillator(); wl2.frequency.value = 0.031; const wl2G = ctx.createGain(); wl2G.gain.value = 0.035; wl2.connect(wl2G).connect(windG.gain); wl2.start();
  // 오르골 같은 띵— 소리
  function plink(t, f, v) {
    [[1, 1], [2.01, 0.18], [3.98, 0.06]].forEach(([m, a]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * m;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
      o.connect(g); g.connect(rev); const dry = ctx.createGain(); dry.gain.value = 0.35; g.connect(dry).connect(out);
      o.start(t); o.stop(t + 3);
    });
  }
  let next = 0; const r = rnd(20261208);
  function schedule(t0, t1) {
    if (!next) next = t0 + 1.5;
    while (next < t1) {
      const f = NOTES[Math.floor(r() * NOTES.length)] / (r() < 0.3 ? 2 : 1);
      plink(next, f, 0.06 + r() * 0.04);
      if (r() < 0.35) plink(next + 0.32, f * (r() < 0.5 ? 1.059 : 0.944), 0.045);
      next += 2.4 + r() * 4.2;
    }
  }
  function sting(t) { [220, 233.08, 311.13].forEach((f, i) => plink(t + i * 0.05, f * 2, 0.07)); }
  return {schedule, sting};
}

let ctx = null, master = null, engine = null, timer = null, on = false, vol = 0.5;
function ensure() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = 0; master.connect(comp);
  engine = build(ctx, master);
}
function loop() { engine.schedule(ctx.currentTime, ctx.currentTime + 8); }
const BGM = {
  get on() { return on; },
  start() {
    ensure(); if (!ctx) return false;
    ctx.resume(); on = true; loop(); clearInterval(timer); timer = setInterval(loop, 3000);
    master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(master.gain.value, ctx.currentTime); master.gain.linearRampToValueAtTime(vol, ctx.currentTime + 2.5);
    BGM.onchange && BGM.onchange(); return true;
  },
  stop() {
    if (!ctx) return; on = false; clearInterval(timer);
    master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(master.gain.value, ctx.currentTime); master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
    setTimeout(() => { if (!on) ctx.suspend(); }, 1400);
    BGM.onchange && BGM.onchange();
  },
  toggle() { on ? BGM.stop() : BGM.start(); },
  setVolume(v) { vol = Math.max(0, Math.min(1, v)); if (ctx && on) master.gain.setTargetAtTime(vol, ctx.currentTime, 0.2); },
  get volume() { return vol; },
  sting() { if (on && engine) engine.sting(ctx.currentTime + 0.05); },
  build, // 녹음용
  onchange: null
};
window.SoupBGM = BGM;
})();
