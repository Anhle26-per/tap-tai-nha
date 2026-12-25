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
  // Hoạt hình ở màn chơi: khung đầu trùng đúng dáng ngồi của lan.webp nên buddy.js chỉ cần hòa hình khi chuyển.
  //   box: chỗ của khung trong ô vuông canvas (x, y, rộng, cao, theo 0..1), at: khung thứ i nằm ở đâu trong đoạn (0..1)
  //   once = chiếu một lượt, sway = đi tới đi lui, settle = chiếu một lượt rồi giữ khung cuối và thở; back: chiếu ngược; src: dùng chung tấm
  const PLAYS = {
    tickle: { n: 30, w: 535, h: 458, box: [0.0074, 0.0926, 0.9907, 0.8481], mode: 'once', T: 3.5, still: 0.5, at: [0.0, 0.084, 0.105, 0.126, 0.147, 0.168, 0.189, 0.2, 0.221, 0.242, 0.263, 0.284, 0.326, 0.368, 0.421, 0.474, 0.526, 0.579, 0.632, 0.653, 0.674, 0.695, 0.716, 0.726, 0.747, 0.779, 0.811, 0.863, 0.926, 1.0] },
    sneeze: { n: 32, w: 528, h: 456, box: [0.0222, 0.0926, 0.9778, 0.8444], mode: 'once', T: 3.2, still: 0.55, at: [0.0, 0.084, 0.147, 0.211, 0.242, 0.274, 0.305, 0.368, 0.432, 0.453, 0.474, 0.484, 0.505, 0.516, 0.526, 0.537, 0.547, 0.558, 0.579, 0.6, 0.621, 0.642, 0.653, 0.674, 0.695, 0.726, 0.768, 0.811, 0.842, 0.895, 0.947, 1.0] },
    startle: { n: 32, w: 539, h: 481, box: [0.0019, 0.0519, 0.9981, 0.8907], mode: 'once', T: 3.6, still: 0.7, at: [0.0, 0.084, 0.137, 0.2, 0.211, 0.221, 0.232, 0.253, 0.274, 0.284, 0.305, 0.316, 0.337, 0.358, 0.368, 0.379, 0.389, 0.411, 0.421, 0.442, 0.463, 0.495, 0.547, 0.6, 0.642, 0.726, 0.779, 0.811, 0.842, 0.874, 0.926, 1.0] },
    shy: { n: 26, w: 468, h: 472, box: [0.0, 0.063, 0.8667, 0.8741], mode: 'once', T: 3.4, still: 0.45, at: [0.0, 0.084, 0.105, 0.126, 0.147, 0.168, 0.2, 0.221, 0.263, 0.316, 0.337, 0.368, 0.411, 0.453, 0.505, 0.558, 0.621, 0.674, 0.726, 0.758, 0.789, 0.821, 0.853, 0.884, 0.926, 1.0] },
    eat: { n: 30, w: 419, h: 465, box: [0.1037, 0.0759, 0.7759, 0.8611], mode: 'once', T: 3.4, still: 0.45, at: [0.0, 0.053, 0.074, 0.095, 0.116, 0.147, 0.189, 0.221, 0.274, 0.305, 0.337, 0.379, 0.411, 0.442, 0.474, 0.516, 0.568, 0.6, 0.621, 0.642, 0.684, 0.705, 0.747, 0.779, 0.821, 0.853, 0.874, 0.905, 0.937, 1.0] },
    full: { n: 28, w: 442, h: 480, box: [0.0778, 0.0481, 0.8185, 0.8889], mode: 'once', T: 3.8, still: 0.4, at: [0.0, 0.074, 0.105, 0.126, 0.147, 0.168, 0.179, 0.211, 0.232, 0.284, 0.337, 0.379, 0.432, 0.453, 0.484, 0.516, 0.568, 0.632, 0.663, 0.684, 0.737, 0.8, 0.821, 0.853, 0.874, 0.895, 0.926, 1.0] },
    spicy: { n: 30, w: 506, h: 506, box: [0.0611, 0.0, 0.937, 0.937], mode: 'once', T: 3.8, still: 0.27, at: [0.0, 0.053, 0.084, 0.126, 0.137, 0.158, 0.179, 0.2, 0.221, 0.253, 0.274, 0.295, 0.316, 0.337, 0.347, 0.368, 0.4, 0.432, 0.484, 0.537, 0.568, 0.6, 0.632, 0.663, 0.705, 0.747, 0.789, 0.842, 0.916, 1.0] },
    dizzy: { n: 32, w: 538, h: 487, box: [0.0, 0.0352, 0.9963, 0.9019], mode: 'once', T: 3.8, still: 0.55, at: [0.0, 0.084, 0.137, 0.179, 0.211, 0.242, 0.274, 0.295, 0.326, 0.347, 0.368, 0.379, 0.4, 0.421, 0.442, 0.463, 0.505, 0.537, 0.558, 0.579, 0.6, 0.632, 0.653, 0.674, 0.695, 0.716, 0.747, 0.779, 0.811, 0.853, 0.916, 1.0] },
    dance: { n: 32, w: 465, h: 505, box: [0.0852, 0.0019, 0.8611, 0.9352], mode: 'once', T: 4, still: 0.25, at: [0.0, 0.063, 0.084, 0.105, 0.126, 0.158, 0.2, 0.221, 0.242, 0.284, 0.316, 0.358, 0.4, 0.432, 0.463, 0.484, 0.505, 0.526, 0.558, 0.589, 0.611, 0.632, 0.663, 0.695, 0.737, 0.768, 0.8, 0.821, 0.842, 0.874, 0.926, 1.0] },
    petted: { n: 16, w: 452, h: 456, box: [0.0593, 0.0926, 0.837, 0.8444], mode: 'sway', T: 3, still: 0.5, fx: 'heart', at: [0.0, 0.065, 0.129, 0.194, 0.226, 0.29, 0.355, 0.452, 0.516, 0.581, 0.677, 0.742, 0.806, 0.871, 0.935, 1.0] },
    sleep: { n: 26, w: 524, h: 456, box: [0.0278, 0.0926, 0.9704, 0.8444], mode: 'settle', T: 3.6, still: 1, fx: 'zzz', at: [0.0, 0.084, 0.147, 0.221, 0.274, 0.305, 0.337, 0.368, 0.421, 0.484, 0.526, 0.547, 0.568, 0.589, 0.611, 0.642, 0.663, 0.684, 0.705, 0.726, 0.747, 0.768, 0.8, 0.842, 0.916, 1.0] },
    wake: { src: 'sleep', back: 1, mode: 'once', T: 3, still: .1 },
  };
  Object.values(PLAYS).forEach(c => { if (c.src) Object.assign(c, { ...PLAYS[c.src], ...c, fx: '' }); });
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
  const has = name => !!CLIPS[name], soft = name => !!PLAYS[name];
  const ready = name => (has(name) || soft(name)) && sheet((PLAYS[name] || {}).src || name).ok;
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
  // Hoạt hình màn chơi; t là giây tính từ lúc bắt đầu
  function drawPlay(g, name, t, px, sx, sy, still) {
    const c = PLAYS[name], im = sheet(c.src || name).im, n = c.n;
    let p = still ? c.still : c.mode === 'sway' ? .5 - .5 * Math.cos(t / c.T * Math.PI * 2) : Math.min(1, t / c.T); if (c.back) p = 1 - p;
    let i = 0; while (i < n - 2 && c.at[i + 1] <= p) i++;
    const gap = c.at[i + 1] - c.at[i], f = (p - c.at[i]) / gap, k = still ? 0 : gap * c.T > .1 ? ez((f - .25) * 2) : f < .5 ? 0 : 1;      // đoạn nhanh khung đã sát nhau: đổi thẳng, hòa hình sẽ bị bóng đôi
    const br = !still && c.mode === 'settle' && t > c.T ? Math.sin((t - c.T) * 1.5) * .012 : 0;      // ngủ say: thở phập phồng
    const [bx, by, bw, bh] = c.box, foot = .9165, X = v => (.5 + (v - .5) * sx) * px, Y = v => (foot + (v - foot) * sy * (1 + br)) * px;
    const cell = (j, a) => { g.globalAlpha = a; g.drawImage(im, (j % COLS) * c.w, Math.floor(j / COLS) * c.h, c.w, c.h, X(bx), Y(by), X(bx + bw) - X(bx), Y(by + bh) - Y(by)); };
    g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (k < .02) cell(i, 1); else if (k > .98) cell(i + 1, 1); else { cell(i, 1 - k); g.globalCompositeOperation = 'lighter'; cell(i + 1, k); }
    g.restore();
    return { x: -60, jump: 0, air: 0, wide: .62, hx: .5, hy: .4, fx: c.fx && (c.mode !== 'settle' || t > c.T * .9) ? c.fx : '' };
  }
  // Tải sẵn lần lượt vào bộ nhớ đệm để lần chạm đầu tiên đã có hình
  let warming = false;
  async function warm(names) {
    if (warming || (navigator.connection && navigator.connection.saveData)) return; warming = true;
    for (const k of names || Object.keys(PLAYS)) { if (PLAYS[k] && !PLAYS[k].src) { try { await (await fetch(`img/buddy/moves/${k}.webp`)).blob(); } catch (e) { break; } } }
    warming = false;
  }
  const PERIOD = {}, ALT = {};
  Object.keys(CLIPS).forEach(k => { PERIOD[k] = CLIPS[k].T || 3; ALT[k] = CLIPS[k].alt || 'idle'; });
  const urls = () => [...Object.keys(CLIPS), ...Object.keys(PLAYS).filter(k => !PLAYS[k].src)].map(k => `img/buddy/moves/${k}.webp`);
  return { CLIPS, PLAYS, PERIOD, ALT, has, soft, ready, draw, drawPlay, warm, urls, onReady: f => { wake = f; } };
})();
