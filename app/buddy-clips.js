// Dáng tập của linh thú vẽ sẵn thành chuỗi khung hình (img/buddy/moves/*.webp, nền trong).
// Mỗi tấm xếp 5 khung một hàng, đi từ tư thế đầu tới tư thế giữ. buddy.js gọi draw() khi động tác nằm trong CLIPS.
// Tấm nào cần mới tải; trong lúc chờ (hoặc tải hỏng) thì buddy.js dùng dáng thay thế ở `alt`.
window.BuddyClips = (() => {
  'use strict';
  // n: số khung, w/h: cỡ một khung, s: bề ngang khung so với bề ngang hình, mode:
  //   rep  = đi rồi về theo nhịp tập, hold = vào tư thế rồi giữ và thở, loop = chạy vòng
  const CLIPS = /*CLIPS*/{
    sideplank: { n: 20, w: 440, h: 289, s: 0.9, head: [0.27, 0.3], mode: 'hold', T: 3, alt: 'plank', fx: 'sweat' },
    hollow: { n: 20, w: 440, h: 216, s: 0.94, head: [0.2, 0.3], mode: 'hold', T: 3, alt: 'crunch', fx: 'sweat' },
    chop: { n: 40, w: 315, h: 380, s: 0.713, mode: 'rep', T: 2.6, alt: 'twist' },
    dip: { n: 24, w: 332, h: 420, s: 0.68, mode: 'rep', T: 2.6, alt: 'pushup' },
    burpee: { n: 48, w: 335, h: 360, s: 0.8, mode: 'loop', T: 3.2, alt: 'jumpsquat', still: 16, at: [0.0, 0.042, 0.056, 0.085, 0.113, 0.127, 0.155, 0.169, 0.197, 0.211, 0.239, 0.268, 0.282, 0.31, 0.338, 0.352, 0.38, 0.408, 0.423, 0.451, 0.465, 0.479, 0.493, 0.507, 0.521, 0.535, 0.549, 0.563, 0.577, 0.592, 0.606, 0.62, 0.648, 0.676, 0.704, 0.718, 0.732, 0.746, 0.761, 0.775, 0.789, 0.803, 0.817, 0.845, 0.873, 0.901, 0.944, 1.0] },
    stquad: { n: 20, w: 241, h: 440, s: 0.471, mode: 'hold' },
    stham: { n: 14, w: 417, h: 440, s: 0.815, mode: 'hold' },
    stpigeon: { n: 20, w: 440, h: 431, s: 0.878, mode: 'hold' },
    stchest: { n: 12, w: 387, h: 420, s: 0.792, mode: 'hold', give: 0.35 },
    stshoulder: { n: 16, w: 300, h: 440, s: 0.586, mode: 'hold', give: 0.2 },
    stchild: { n: 20, w: 440, h: 276, s: 0.98, mode: 'hold', give: 0.1 },
    stcobra: { n: 20, w: 440, h: 310, s: 0.98, mode: 'hold' },
  }/*END*/;
  const COLS = 5, KEEP = 4;
  const ez = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const sheets = new Map();
  let wake = () => {};
  function sheet(name) {
    const now = performance.now(); let s = sheets.get(name);
    if (s) { s.used = now; return s; }
    s = { im: new Image(), ok: false, used: now };
    s.im.onload = () => {
      const done = () => { s.ok = true; wake(); };
      if (s.im.decode) s.im.decode().then(done, done); else done();
    };
    s.im.onerror = () => { setTimeout(() => sheets.delete(name), 20000); };      // mất mạng: lát nữa thử lại
    s.im.src = `img/buddy/moves/${name}.webp`;
    sheets.set(name, s);
    if (sheets.size > KEEP) sheets.forEach((v, k) => { if (now - v.used > 4000) sheets.delete(k); });      // bỏ tấm lâu không dùng cho nhẹ máy
    return s;
  }
  const has = name => !!CLIPS[name];
  const ready = name => has(name) && sheet(name).ok;
  // Vị trí khung (0..n-1) theo nhịp w (0..1), pha p và thời gian t
  function frameAt(c, w, p, t) {
    if (c.mode === 'loop') { let i = 0; while (i < c.n - 2 && c.at[i + 1] <= p) i++; return i + (p - c.at[i]) / (c.at[i + 1] - c.at[i]); }      // at: khung thứ i nằm ở đâu trong vòng (0..1)
    if (c.mode === 'hold') { const T = c.enter || 1.6, b = t > T ? (.5 - .5 * Math.cos((t - T) * 1.5)) * (c.give || .12) : 0; return (ez(t / T) - b) * (c.n - 1); }      // thở ra lún sâu hơn, hít vào nới một chút
    return w * (c.n - 1);
  }
  function draw(g, name, w, p, t, px, sx, sy, still) {
    const c = CLIPS[name], im = sheet(name).im;
    const f = still ? (c.still || c.n - 1) : Math.max(0, Math.min(c.n - 1, frameAt(c, w, p, t))), i = Math.floor(f), k = ez((f - i - .25) * 2);      // chỉ hòa ở khúc giữa để đỡ nhòe
    const settled = c.mode === 'hold' ? ez((t - (c.enter || 1.6)) / .8) : 0, br = still ? 0 : Math.sin(t * 1.5) * (.004 + .006 * settled);      // nhịp thở
    const W = px * c.s * sx * (1 - br * .5), H = px * c.s * c.h / c.w * sy * (1 + br), x = px * .5 - W / 2, y = px * .935 - H;
    const cell = (j, a) => { g.globalAlpha = a; g.drawImage(im, (j % COLS) * c.w, Math.floor(j / COLS) * c.h, c.w, c.h, x, y, W, H); };
    g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (k < .02 || i >= c.n - 1) cell(i, 1);
    else if (k > .98) cell(i + 1, 1);
    else { cell(i, 1 - k); g.globalCompositeOperation = 'lighter'; cell(i + 1, k); }      // hòa hai khung liền nhau cho mượt
    g.restore();
    const hd = c.head || [.5, .25];
    return { x: 0, jump: 0, air: 0, wide: c.s, hx: .5 + (hd[0] - .5) * c.s, hy: (y + hd[1] * H) / px, fx: c.fx && (c.mode !== 'rep' || w > .5) ? c.fx : '' };
  }
  const PERIOD = {}, ALT = {};
  Object.keys(CLIPS).forEach(k => { PERIOD[k] = CLIPS[k].T || 3; ALT[k] = CLIPS[k].alt || 'idle'; });
  const urls = () => Object.keys(CLIPS).map(k => `img/buddy/moves/${k}.webp`);
  return { CLIPS, PERIOD, ALT, has, ready, draw, urls, onReady: f => { wake = f; } };
})();
