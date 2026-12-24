// Sound and confetti for the host screen. Everything is made in the browser (WebAudio + canvas); no files to load.
window.FX = (() => {
  let ac = null, noiseBuf = null, on = true;
  const reduce = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
  const ctx = () => {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
    if (ac.state === "suspended") ac.resume();
    return ac;
  };
  const noise = c => {
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  };
  // a pitched note with a quick attack and a decay
  function tone(f, t = 0, d = .15, type = "triangle", vol = .18, slideTo = 0) {
    const c = on && ctx(); if (!c) return;
    try {
      const at = c.currentTime + t, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, at);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + d);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + .008); g.gain.exponentialRampToValueAtTime(.0001, at + d);
      o.connect(g).connect(c.destination); o.start(at); o.stop(at + d + .02);
    } catch (e) {}
  }
  // filtered noise: drums, cymbals, whooshes
  function hit(t = 0, d = .08, vol = .25, freq = 1800, type = "bandpass", q = 1.2) {
    const c = on && ctx(); if (!c) return;
    try {
      const at = c.currentTime + t, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = noise(c); f.type = type; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + .005); g.gain.exponentialRampToValueAtTime(.0001, at + d);
      s.connect(f).connect(g).connect(c.destination); s.start(at, Math.random()); s.stop(at + d + .02);
    } catch (e) {}
  }
  const sfx = {
    set on(v) { on = v; }, get on() { return on; },
    unlock() { ctx(); },
    // snare drumroll that gets faster and louder for `sec` seconds
    roll(sec) {
      let t = 0, i = 0;
      while (t < sec) { const p = t / sec; hit(t, .07, .06 + .16 * p, 1500 + 900 * p, "bandpass", 1); if (i % 4 === 0) tone(70, t, .12, "sine", .1 + .12 * p); t += .06 - .025 * p; i++; }
    },
    // one click of the "slot machine"; pitch rises as it slows down
    tick(p) { tone(520 + 700 * p, 0, .05, "square", .05 + .05 * p); },
    // the result: boom, cymbal crash and a short fanfare
    reveal() {
      tone(150, 0, .5, "sine", .35, 45);
      hit(0, 1.4, .22, 6000, "highpass", .7); hit(.02, .5, .16, 3000, "bandpass", .6);
      [523, 659, 784, 1047].forEach((f, i) => { tone(f, .06 + i * .085, .32, "triangle", .16); tone(f * 2, .06 + i * .085, .2, "sine", .05); });
      [523, 659, 784].forEach(f => tone(f, .45, .7, "triangle", .1));
    },
    join() { tone(880, 0, .07, "sine", .12); tone(1320, .07, .1, "sine", .12); },
    // someone got bingo: longer fanfare and a cheer-like noise swell
    win() {
      const seq = [[523, 0], [659, .12], [784, .24], [1047, .36], [784, .5], [1047, .62]];
      seq.forEach(([f, t]) => { tone(f, t, .28, "square", .07); tone(f, t, .32, "triangle", .14); });
      [523, 659, 784, 1047].forEach(f => tone(f, .8, 1.2, "triangle", .1));
      hit(.8, 1.6, .2, 6000, "highpass", .7);
      for (let k = 0; k < 14; k++) hit(.9 + k * .09 + Math.random() * .05, .12, .05 + Math.random() * .05, 1200 + Math.random() * 1500, "bandpass", 2);
    },
    // the name is revealed: a quick rising "ta-da" with a shimmer
    unveil() {
      tone(392, 0, .12, "triangle", .14); tone(784, .1, .5, "triangle", .16); tone(1175, .1, .45, "sine", .06);
      for (let k = 0; k < 6; k++) tone(1568 + k * 260, .12 + k * .04, .12, "sine", .04);
      hit(.1, .6, .08, 7000, "highpass", .7);
    },
    // player page
    chime() { tone(988, 0, .18, "sine", .12); tone(1319, .09, .3, "sine", .12); tone(1976, .09, .2, "sine", .03); },   // a new picture was drawn
    coin() { tone(2093, 0, .09, "triangle", .12); tone(2637, .04, .16, "sine", .1); tone(3136, .07, .22, "sine", .05); hit(0, .05, .06, 6000, "highpass", 1); },   // coin dropped
    unmark() { tone(520, 0, .09, "sine", .1, 330); },   // coin taken off
    buzz() { tone(150, 0, .22, "square", .07); tone(110, .02, .26, "sawtooth", .05); },   // that picture is not drawn yet
    line() { [659, 784, 988, 1319].forEach((f, i) => tone(f, i * .07, .3, "triangle", .14)); hit(.28, .7, .12, 6000, "highpass", .7); },   // five in a row
    lose() { [523, 494, 440].forEach((f, i) => tone(f, i * .16, .3, "triangle", .1)); },   // someone else won
    click() { tone(660, 0, .06, "sine", .1); }
  };

  /* ---------- confetti ---------- */
  let cv, g, parts = [], raf = 0;
  const colors = () => { const s = getComputedStyle(document.documentElement); return [s.getPropertyValue("--red"), s.getPropertyValue("--navy"), "#ffc42e", "#22b864", "#ff7ab8", "#ffffff"].map(x => x.trim() || "#ffc42e"); };
  function canvas() {
    if (!cv) { cv = document.createElement("canvas"); cv.id = "fxCanvas"; cv.setAttribute("aria-hidden", "true"); cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40"; document.body.append(cv); g = cv.getContext("2d"); }
    const dpr = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); }
  }
  function add(x, y, vx, vy, size) {
    const c = colors();
    parts.push({ x, y, vx, vy, r: Math.random() * Math.PI, vr: (Math.random() - .5) * .4, s: size * (.6 + Math.random() * .8), c: c[Math.floor(Math.random() * c.length)], shape: Math.random() < .3 ? 1 : 0, life: 0, max: 140 + Math.random() * 60, wob: Math.random() * 6 });
  }
  function loop() {
    g.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life < p.max && p.y < innerHeight + 30);
    for (const p of parts) {
      p.life++; p.vy += .22; p.vx *= .985; p.vy *= .985; p.x += p.vx + Math.sin((p.life + p.wob * 10) / 9) * .6; p.y += p.vy; p.r += p.vr;
      g.save(); g.globalAlpha = Math.min(1, (p.max - p.life) / 30); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c;
      if (p.shape) { g.beginPath(); g.arc(0, 0, p.s / 2, 0, Math.PI * 2); g.fill(); } else g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      g.restore();
    }
    raf = parts.length ? requestAnimationFrame(loop) : 0;
    if (!raf) g.clearRect(0, 0, innerWidth, innerHeight);
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const fx = {
    // burst from the middle of an element
    burst(el, n = 90) {
      if (reduce()) return; canvas();
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, sp = Math.max(8, Math.min(16, r.width / 28));
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = sp * (.45 + Math.random() * .75); add(x + Math.cos(a) * r.width * .3, y + Math.sin(a) * r.height * .3, Math.cos(a) * v, Math.sin(a) * v - 4, Math.max(7, r.width / 34)); }
      start();
    },
    // confetti rain over the whole screen, for a win
    rain(n = 220) {
      if (reduce()) return; canvas();
      const size = Math.max(8, Math.min(14, innerWidth / 60));
      for (let i = 0; i < n; i++) add(Math.random() * innerWidth, -20 - Math.random() * innerHeight * .6, (Math.random() - .5) * 4, Math.random() * 3, size);
      for (const side of [0, 1]) for (let i = 0; i < 40; i++) add(side ? innerWidth : 0, innerHeight * .8, (side ? -1 : 1) * (6 + Math.random() * 9), -10 - Math.random() * 10, size);
      start();
    }
  };
  return { sfx, fx, reduce };
})();
