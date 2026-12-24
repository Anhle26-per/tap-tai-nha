// Cảnh cành mai chuyển động, vẽ hoàn toàn bằng canvas (không ảnh, không thư viện, chạy khi mất mạng).
// Mỗi buổi tập xong là một bông nở; trời chuyển từ đêm sang bình minh khi lịch tiến dần về đích.
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const calm = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join(',')})`; };
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const easeOutBack = t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

  // ---------- Hoa, nụ, lá ----------
  function petalPath(g, r, w) {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-w * .55, -r * .22, -w * 1.12, -r * .72, -w * .52, -r * .97);
    g.quadraticCurveTo(-w * .2, -r * 1.05, 0, -r * .955);
    g.quadraticCurveTo(w * .22, -r * 1.06, w * .54, -r * .96);
    g.bezierCurveTo(w * 1.12, -r * .7, w * .55, -r * .22, 0, 0);
    g.closePath();
  }
  // open: 0 = nụ khép, 1 = nở hết
  function drawFlower(g, r, open, seed) {
    const rand = rng(seed || 7);
    const o = clamp(open);
    const pr = r * lerp(.5, 1, o), pw = r * lerp(.2, .56, o);
    // đài hoa
    g.save();
    for (let i = 0; i < 5; i++) {
      g.save(); g.rotate(i * TAU / 5 + TAU / 10);
      g.fillStyle = '#7c8f2c'; petalPath(g, pr * .62, pw * .42); g.fill();
      g.restore();
    }
    g.restore();
    for (const i of [0, 2, 4, 1, 3]) {
      g.save();
      g.rotate(i * TAU / 5 * lerp(.4, 1, o) - (1 - o) * .9 + (rand() - .5) * .16);
      const l = pr * (0.95 + rand() * .1);
      g.shadowColor = 'rgba(140,62,0,.5)'; g.shadowBlur = r * .13; g.shadowOffsetY = r * .025;
      const f = g.createRadialGradient(0, -l * .08, l * .04, 0, -l * .42, l * .78);
      f.addColorStop(0, '#d9780a'); f.addColorStop(.3, '#f9a90f'); f.addColorStop(.68, '#ffca28'); f.addColorStop(1, '#ffe679');
      g.fillStyle = f; petalPath(g, l, pw); g.fill();
      g.shadowColor = 'transparent';
      g.save(); petalPath(g, l, pw); g.clip();
      g.strokeStyle = 'rgba(196,104,0,.2)'; g.lineWidth = r * .012;
      for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(k * pw * .22, -l * .5, k * pw * .3, -l * .93); g.stroke(); }
      const hi = g.createRadialGradient(-pw * .3, -l * .76, 0, -pw * .3, -l * .76, pw * .75);
      hi.addColorStop(0, 'rgba(255,255,235,.62)'); hi.addColorStop(1, 'rgba(255,255,235,0)');
      g.fillStyle = hi; g.fillRect(-r, -r * 1.1, r * 2, r * 1.2);
      g.restore(); g.restore();
    }
    if (o > .35) {
      const k = clamp((o - .35) / .65);
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, r * .34);
      glow.addColorStop(0, 'rgba(160,70,0,.5)'); glow.addColorStop(1, 'rgba(160,70,0,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(0, 0, r * .34, 0, TAU); g.fill();
      for (let i = 0; i < 22; i++) {
        const a = i / 22 * TAU + rand() * .25, l = r * (.2 + rand() * .17) * k;
        const x = Math.cos(a) * l, y = Math.sin(a) * l;
        g.strokeStyle = '#ffe9a0'; g.lineWidth = r * .018; g.beginPath(); g.moveTo(0, 0); g.lineTo(x, y); g.stroke();
        g.fillStyle = i % 3 ? '#e2541b' : '#ffb01f'; g.beginPath(); g.arc(x, y, r * .032, 0, TAU); g.fill();
      }
      g.fillStyle = '#b7c94a'; g.beginPath(); g.arc(0, 0, r * .07 * k, 0, TAU); g.fill();
    }
  }
  function drawBud(g, r) {
    g.save();
    const f = g.createLinearGradient(-r * .3, 0, r * .3, 0);
    f.addColorStop(0, '#ffe06a'); f.addColorStop(1, '#ef9f0b');
    g.fillStyle = f; g.beginPath(); g.ellipse(0, -r * .5, r * .32, r * .5, 0, 0, TAU); g.fill();
    g.fillStyle = '#8aa03a'; g.beginPath(); g.moveTo(-r * .33, -r * .5); g.quadraticCurveTo(0, r * .24, r * .33, -r * .5);
    g.quadraticCurveTo(r * .16, -r * .38, 0, -r * .72); g.quadraticCurveTo(-r * .16, -r * .38, -r * .33, -r * .5); g.fill();
    g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-r * .12, -r * .68, r * .06, r * .16, .2, 0, TAU); g.fill();
    g.restore();
  }
  function drawLeaf(g, r) {
    const f = g.createLinearGradient(0, 0, 0, -r);
    f.addColorStop(0, '#6c9434'); f.addColorStop(1, '#c8623a');
    g.fillStyle = f; g.beginPath(); g.moveTo(0, 0);
    g.quadraticCurveTo(-r * .34, -r * .5, 0, -r); g.quadraticCurveTo(r * .34, -r * .5, 0, 0); g.fill();
    g.strokeStyle = 'rgba(255,236,190,.45)'; g.lineWidth = r * .035; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * .88); g.stroke();
  }
  let sp = null;
  function sprites() {
    if (sp) return sp;
    const make = (size, cy, fn) => { const c = layer(size, size), g = c.getContext('2d'); g.translate(size / 2, size * cy); fn(g, size); return c; };
    const views = [[0, 1, 1], [.6, 1, .97], [.3, 1, .7], [-.5, .74, 1], [1.1, 1, .8]];
    sp = {
      flowers: views.map((v, i) => make(200, .5, (g, s) => { g.rotate(v[0]); g.scale(v[1], v[2]); drawFlower(g, s * .43, 1, 11 + i * 5); })),
      half: make(160, .56, (g, s) => drawFlower(g, s * .46, .32, 3)),
      bud: make(80, .8, (g, s) => drawBud(g, s * .72)),
      leaf: make(80, .95, (g, s) => drawLeaf(g, s * .88)),
      petal: make(80, .92, (g, s) => {
        const f = g.createLinearGradient(0, 0, 0, -s * .8); f.addColorStop(0, '#f4a00e'); f.addColorStop(1, '#ffe27a');
        g.fillStyle = f; petalPath(g, s * .8, s * .36); g.fill();
      }),
    };
    // Bản mờ cho tiền cảnh: thu nhỏ rồi phóng lại (ctx.filter chưa có trên Safari cũ)
    let b = sp.flowers[0];
    for (const z of [100, 50, 26, 14, 26, 50, 100, 200]) { const c = layer(z, z), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b, z * .06, z * .06, z * .88, z * .88); b = c; }
    sp.blur = b;
    return sp;
  }

  // ---------- Cành ----------
  function buildTree(W, H, count) {
    const rand = rng(2027);
    const paths = [], spots = [];
    const curve = (p0, p1, p2, p3, w0, w1, n) => {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, u = 1 - t;
        const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
        const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
        pts.push([x + (rand() - .5) * w0 * .5, y + (rand() - .5) * w0 * .5, lerp(w0, w1, Math.pow(t, .8))]);
      }
      paths.push(pts); return pts;
    };
    const k = Math.min(W, 640);
    const twig = (pt, ang, len, w, depth) => {
      const bend = (rand() - .5) * .9;
      const end = [pt[0] + Math.cos(ang + bend * .5) * len, pt[1] + Math.sin(ang + bend * .5) * len];
      const m1 = [pt[0] + Math.cos(ang - bend * .4) * len * .35, pt[1] + Math.sin(ang - bend * .4) * len * .35];
      const m2 = [pt[0] + Math.cos(ang) * len * .7, pt[1] + Math.sin(ang) * len * .7];
      const pts = curve(pt, m1, m2, end, w, .9, 7);
      for (const i of depth ? [3, 5, 7] : [2, 4, 5, 7]) {
        const q = pts[i]; const side = rand() < .5 ? -1 : 1, off = i === 7 ? 0 : 4 + rand() * 6;
        spots.push({ x: q[0] - Math.sin(ang) * off * side, y: q[1] + Math.cos(ang) * off * side, ax: q[0], ay: q[1], a: ang + side * .7 + Math.PI / 2, tip: i === 7 });
      }
      if (!depth) for (const [i, s] of [[2, -1], [4, 1], [6, -1]]) twig(pts[i], ang + s * (.55 + rand() * .5), len * (.38 + rand() * .22), w * .55, 1);
    };
    const main = curve([W + 24, H * .49], [W - k * .2, H * .42], [W - k * .42, H * .23], [W - k * .84, H * .255], k * .036, 2.4, 22);
    const spec = [[4, -1.9, .26], [6, 2.75, .27], [9, -2.0, .3], [12, 2.5, .24], [14, -1.75, .25], [17, 2.45, .22], [19, -2.2, .2], [22, 3.0, .15]];
    spec.forEach(([i, a, l]) => twig(main[i], a, k * l, main[i][2] * .52, 0));
    // Rải đều: mỗi lần chọn chỗ xa nhất so với các bông đã chọn
    const pool = spots.filter(s => s.x > 16 && s.x < W - 14 && s.y > 96 && s.y < H * .53);
    const cx = W - k * .45, cy = H * .3;
    const chosen = [pool.reduce((a, b) => Math.hypot(a.x - cx, a.y - cy) < Math.hypot(b.x - cx, b.y - cy) ? a : b)];
    const n = Math.min(count, 60, pool.length);
    while (chosen.length < n) {
      let best = null, bd = -1;
      for (const s of pool) {
        if (chosen.includes(s)) continue;
        const d = Math.min(...chosen.map(c => Math.hypot(c.x - s.x, c.y - s.y))) - Math.hypot(s.x - cx, s.y - cy) * .12;
        if (d > bd) { bd = d; best = s; }
      }
      chosen.push(best);
    }
    chosen.forEach((s, i) => { s.r = (i < 14 ? 27 - i * .35 : 21 - Math.min(7, (i - 14) * .2)) * (k / 390) ** .6 * (.92 + rand() * .16); s.v = Math.floor(rand() * 5); s.rot = rand() * TAU; s.ph = rand() * TAU; });
    const leaves = pool.filter(s => !chosen.includes(s)).slice(0, 26).map(s => ({ ...s, r: 9 + rand() * 7 }));
    return { paths, spots: chosen, leaves };
  }

  // ---------- Trời và núi ----------
  const NIGHT = ['#080f3a', '#16268a', '#5a4bc0', '#e8788f'], DAWN = ['#2465d6', '#6fb0f5', '#ffd0a1', '#ff9a62'];
  function paintBackdrop(W, H, p, dpr) {
    const c = layer(W * dpr, H * dpr), g = c.getContext('2d'); g.scale(dpr, dpr);
    const rand = rng(88), hz = H * .56;
    const sky = g.createLinearGradient(0, 0, 0, hz);
    [0, .38, .74, 1].forEach((s, i) => sky.addColorStop(s, mix(NIGHT[i], DAWN[i], p)));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${(rand() * .8 * clamp(1 - p * 1.5)).toFixed(2)})`; const s = rand() * 1.3 + .3; g.fillRect(rand() * W, rand() * hz * .7, s, s); }
    const sx = W * .24, sy = hz - H * .05 - p * H * .1;
    const sun = g.createRadialGradient(sx, sy, 0, sx, sy, W * .75);
    sun.addColorStop(0, 'rgba(255,226,160,.95)'); sun.addColorStop(.09, 'rgba(255,205,130,.75)'); sun.addColorStop(.35, 'rgba(255,150,120,.3)'); sun.addColorStop(1, 'rgba(255,150,120,0)');
    g.fillStyle = sun; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,246,214,.96)'; g.beginPath(); g.arc(sx, sy, 19 + p * 8, 0, TAU); g.fill();
    // núi xa dần trong sương
    const hills = [['#b8679f', '#f0b28e', .505, 32], ['#5f4bb0', '#b08fb4', .555, 36], ['#2b338f', '#5d73b8', .605, 30], ['#0d1650', '#1b3a86', .66, 24]];
    hills.forEach(([n, d, y, amp], i) => {
      const a = rand() * 9, b = rand() * 9;
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W + 6; x += 6) {
        const u = x / 390;
        g.lineTo(x, H * y - amp * (Math.abs(Math.sin(u * 3.1 + a)) * .8 + Math.sin(u * 7 + b) * .22 + Math.sin(u * 17 + a) * .06));
      }
      g.lineTo(W, H); g.closePath();
      const f = g.createLinearGradient(0, H * y - amp, 0, H * y + H * .13);
      f.addColorStop(0, mix(n, d, p)); f.addColorStop(1, i < 3 ? mix(hills[i + 1][0], hills[i][1], .35 + p * .3) : '#0a1140');
      g.fillStyle = f; g.fill();
    });
    const foot = g.createLinearGradient(0, H * .54, 0, H * .8);
    foot.addColorStop(0, 'rgba(9,15,58,0)'); foot.addColorStop(.6, 'rgba(9,15,58,.8)'); foot.addColorStop(1, 'rgba(9,15,58,.96)');
    g.fillStyle = foot; g.fillRect(0, H * .54, W, H * .46);
    return c;
  }

  // ---------- Vòng vẽ ----------
  let cur = null, raf = 0, last = 0;
  const wind = { v: 0, x: 0 };
  let falling = [];
  function newPetal(W, H, x, y, burst) {
    return { x: x ?? Math.random() * W * 1.1, y: y ?? -20 - Math.random() * H * .4, vx: burst ? (Math.random() - .5) * 150 : -8 - Math.random() * 14, vy: burst ? -40 - Math.random() * 90 : 16 + Math.random() * 18, r: 7 + Math.random() * 7, a: Math.random() * TAU, va: (Math.random() - .5) * 2.4, f: Math.random() * TAU, vf: 1.5 + Math.random() * 2.5, burst };
  }
  function sway(s, x, y, t) {
    const d = Math.pow(clamp((s.W + 24 - x) / s.W), 1.5);
    return [(wind.x * 24 + Math.sin(t * .8 + x * .008) * 2.6) * d, (Math.sin(t * 1.05 + x * .012) * 3.4 - Math.abs(wind.x) * 8 + Math.sin(t * 5 + x * .03) * wind.x * 3) * d];
  }
  function branchShape(g, s, pts, t, grow, dx, dy) {
    const L = [], R = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const an = Math.atan2(b[1] - a[1], b[0] - a[0]), w = p[2] * grow / 2, o = sway(s, p[0], p[1], t);
      L.push([p[0] + o[0] + dx - Math.sin(an) * w, p[1] + o[1] + dy + Math.cos(an) * w]);
      R.unshift([p[0] + o[0] + dx + Math.sin(an) * w, p[1] + o[1] + dy - Math.cos(an) * w]);
    });
    g.beginPath();
    L.concat(R).forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]));
    g.closePath(); g.fill();
  }
  function stamp(g, img, x, y, r, rot, sy = 1) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, sy); g.drawImage(img, -r, -r, r * 2, r * 2); g.restore(); }

  function frame(s, t, dt) {
    const { g, W, H, dpr, tree } = s, S = sprites();
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(s.back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    wind.v += (-wind.x * 9 - wind.v * 1.7) * dt; wind.x += wind.v * dt;
    g.fillStyle = '#2a1530'; tree.paths.forEach(p => branchShape(g, s, p, t, 1, 0, 0));
    g.fillStyle = 'rgba(255,176,150,.42)'; tree.paths.forEach(p => branchShape(g, s, p, t, .34, -p[0][2] * .16, -p[0][2] * .2));
    tree.leaves.forEach(l => { const o = sway(s, l.x, l.y, t); g.save(); g.translate(l.ax + o[0], l.ay + o[1]); g.rotate(l.a + Math.sin(t * 1.3 + l.ph) * .08 + wind.x * .3); g.drawImage(S.leaf, -l.r, -l.r * 1.9, l.r * 2, l.r * 2); g.restore(); });
    const n = tree.spots.length;
    // nụ trước, hoa sau để hoa nổi lên trên
    for (let i = n - 1; i >= 0; i--) {
      const q = tree.spots[i], o = sway(s, q.x, q.y, t), x = q.x + o[0], y = q.y + o[1];
      const wob = Math.sin(t * 1.1 + q.ph) * .05 + wind.x * .35;
      if (i > s.bloomed || (i === s.bloomed && !s.next)) { stamp(g, S.bud, x, y, q.r * .52, q.a * .4 + wob); continue; }
      if (i === s.bloomed) {
        const pulse = .5 + .5 * Math.sin(t * 2.2);
        const h = g.createRadialGradient(x, y, 0, x, y, 34 + pulse * 10);
        h.addColorStop(0, `rgba(255,224,120,${.55 + pulse * .25})`); h.addColorStop(1, 'rgba(255,210,90,0)');
        g.fillStyle = h; g.beginPath(); g.arc(x, y, 46, 0, TAU); g.fill();
        if (s.opening > .02) stamp(g, s.opening > .7 ? S.flowers[2] : S.half, x, y, q.r * (.6 + s.opening * .5), wob); else stamp(g, S.bud, x, y, q.r * .8, wob);
        continue;
      }
      let k = 1;
      if (i === s.popAt) { const e = clamp((t - s.popT) / 1.3); k = e <= 0 ? 0 : easeOutBack(e); }
      else if (s.intro) { const e = clamp((t - s.t0 - i * .045) / .7); k = e <= 0 ? 0 : easeOutBack(e); }
      if (k > 0) stamp(g, S.flowers[q.v], x, y, q.r * 1.12 * k, q.rot + wob + (1 - k) * 1.5);
    }
    if (falling.length < 8) falling.push(newPetal(W, H));
    falling = falling.filter(p => {
      p.vx += (-10 + wind.x * 240 - p.vx) * dt * .7; p.vy += (26 - p.vy) * dt * .8;
      p.x += (p.vx + Math.sin(t * 1.4 + p.f) * 12) * dt; p.y += p.vy * dt; p.a += p.va * dt; p.f += p.vf * dt;
      g.globalAlpha = clamp((H * .97 - p.y) / 70); stamp(g, S.petal, p.x, p.y, p.r, p.a, .35 + .65 * Math.abs(Math.cos(p.f))); g.globalAlpha = 1;
      return p.y < H && p.x > -60 && p.x < W + 80;
    });
    // hạt sáng và hoa mờ tiền cảnh tạo chiều sâu
    for (let i = 0; i < 14; i++) {
      const u = (i * .618 + t * .012 * (1 + i % 3)) % 1, x = ((i * 97) % 100) / 100 * W + Math.sin(t * .5 + i) * 14, y = H * (.62 - u * .5);
      g.fillStyle = `rgba(255,226,140,${(.55 * Math.sin(u * Math.PI) * (.6 + .4 * Math.sin(t * 2 + i))).toFixed(3)})`; g.beginPath(); g.arc(x, y, 1 + i % 3 * .6, 0, TAU); g.fill();
    }
    const ox = wind.x * 40;
    g.globalAlpha = .9; stamp(g, S.blur, W + 8 + ox, H * .13 + Math.sin(t * .6) * 5, 62, t * .02); stamp(g, S.blur, -14 + ox, H * .5 + Math.cos(t * .5) * 5, 46, 1 + t * .015); g.globalAlpha = 1;
  }

  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function loop(ts) {
    raf = 0;
    const s = cur;
    if (!s || !s.cv.isConnected) { cur = null; return; }
    if (!s.seen || document.hidden) return;
    raf = requestAnimationFrame(loop);
    if (ts - last < 30) return; // ~30 hình/giây cho mát máy
    const dt = Math.min(.05, (ts - last) / 1000); last = ts;
    frame(s, ts / 1000, dt);
  }
  const wake = () => { if (cur && !raf && !calm()) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  let introDone = false;
  function mount(cv) {
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    const d = cv.dataset, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const total = Math.max(1, +d.total || 1), done = Math.max(0, +d.done || 0), p = clamp(+d.dawn || 0);
    const key = [W, H, total, p, dpr].join();
    const same = cur && cur.key === key;
    const tree = same ? cur.tree : buildTree(W, H, total);
    const n = tree.spots.length;
    const bloomed = Math.min(n, total <= n ? done : Math.round(done / total * n));
    const s = { key, cv, g: cv.getContext('2d'), W, H, dpr, tree, bloomed, back: same ? cur.back : paintBackdrop(W, H, p, dpr), next: d.next === '1' && bloomed < n, opening: clamp(+d.opening || 0), t0: performance.now() / 1000 + .15, intro: !introDone, popAt: -1, seen: true };
    if (same) { s.popAt = cur.popAt; s.popT = cur.popT; s.intro = cur.intro; s.t0 = cur.t0; }
    if (cur && cur.io) cur.io.disconnect();
    introDone = true; cur = s; stop();
    if (calm()) { s.intro = false; s.popAt = -1; frame(s, 1, 0); return; }
    if (window.IntersectionObserver) {
      s.io = new IntersectionObserver(es => { s.seen = es[es.length - 1].isIntersecting; if (s.seen) wake(); });
      s.io.observe(cv);
    }
    frame(s, performance.now() / 1000, 0);
    cv.parentNode.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      wind.v += (x < W / 2 ? 1 : -1) * 1.6;
      for (let i = 0; i < 9; i++) falling.push(newPetal(W, H, x, y, true));
    });
    wake();
  }

  // ---------- Hoa đơn: thanh tiến độ và màn chúc mừng ----------
  function paintSingle(cv, open) {
    const s = cv.clientWidth || 44, dpr = Math.min(3, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(s * dpr)) { cv.width = cv.height = Math.round(s * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, s, s);
    g.translate(s / 2, s / 2); g.rotate((open - 1) * .8); drawFlower(g, s * .46, .12 + open * .88, 11);
  }
  let budWas = null;
  function openTo(cv, from, to, ms) {
    if (calm() || from === to) { paintSingle(cv, to); return; }
    const t0 = performance.now();
    const step = ts => { if (!cv.isConnected) return; const e = clamp((ts - t0) / ms), k = 1 - Math.pow(1 - e, 3); paintSingle(cv, lerp(from, to, k)); if (e < 1) requestAnimationFrame(step); };
    paintSingle(cv, from); requestAnimationFrame(step);
  }

  // Mưa cánh mai toàn màn hình khi xong buổi
  function storm() {
    if (calm()) return;
    const cv = document.createElement('canvas'), W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    cv.className = 'petal-storm'; cv.width = W * dpr; cv.height = H * dpr; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    const g = cv.getContext('2d'), S = sprites(), t0 = performance.now(); let prev = t0;
    const ps = Array.from({ length: 80 }, (_, i) => ({ ...newPetal(W, H, Math.random() * W * 1.3, -30 - Math.random() * H * .9), r: 8 + Math.random() * 16, whole: i % 9 === 0 }));
    const step = ts => {
      const t = (ts - t0) / 1000, dt = Math.min(.05, (ts - prev) / 1000); prev = ts;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.globalAlpha = clamp((4.2 - t) / .9);
      ps.forEach(p => { p.y += (150 + p.r * 9) * dt; p.x += (-34 + Math.sin(t * 2 + p.f) * 46) * dt; p.a += p.va * dt; p.f += p.vf * dt; stamp(g, p.whole ? S.flowers[0] : S.petal, p.x, p.y, p.whole ? p.r * 1.2 : p.r, p.a, p.whole ? 1 : .3 + .7 * Math.abs(Math.cos(p.f))); });
      if (t < 4.2) requestAnimationFrame(step); else cv.remove();
    };
    requestAnimationFrame(step);
  }

  function sync(root) {
    const el = root || document;
    const cv = el.querySelector('canvas[data-scene]');
    if (cv) mount(cv); else { stop(); if (cur && cur.io) cur.io.disconnect(); cur = null; }
    syncBud();
  }
  function syncBud() {
    const cv = document.querySelector('canvas[data-bud]');
    if (!cv) { budWas = null; return; }
    const to = clamp(+cv.dataset.bud || 0), key = cv.dataset.key;
    openTo(cv, budWas && budWas.key === key ? budWas.v : to, to, 500); budWas = { key, v: to };
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  let rz = 0;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (cur && cur.cv.isConnected && cur.cv.clientWidth !== cur.W) mount(cur.cv); }, 180); });

  window.Scene = {
    sync, syncBud, storm,
    setOpening(v) { if (cur) { cur.opening = clamp(v); if (calm()) frame(cur, 1, 0); } },
    gust(dir) { wind.v += -dir * 2.6; wake(); },
    // Bông mới nhất bung nở trên cành
    pop() { if (cur && cur.bloomed && !calm()) { cur.popAt = cur.bloomed - 1; cur.popT = performance.now() / 1000 + .25; wake(); } },
    bigBloom() { const cv = document.querySelector('canvas[data-bigbloom]'); if (cv) openTo(cv, 0, 1, 1900); },
    flowerURL() { const c = layer(96, 96); c.getContext('2d').drawImage(sprites().flowers[0], 0, 0, 96, 96); return c.toDataURL(); },
  };
})();
