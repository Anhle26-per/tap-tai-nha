// Bộ khớp của linh thú: tranh được cắt thành đầu, thân, tay, chân, đuôi, tạ (img/buddy/lan-goc.webp)
// rồi ghép lại theo từng dáng tập. buddy.js gọi draw() khi động tác nằm trong MOVES.
// Đơn vị: điểm ảnh của tranh gốc. Mặt đất y = 1800, giữa sân khấu x = 822, trục y hướng xuống.
window.BuddyRig = (() => {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, GY = 1800;
  const mix = (a, b, k) => a + (b - a) * k, cl = t => Math.max(0, Math.min(1, t)), ez = t => { t = cl(t); return t * t * (3 - 2 * t); };

  // ---------- Vị trí từng khớp trong tranh ghép: x, y, rộng, cao (điểm ảnh), lệch gốc (đơn vị tranh) ----------
  const AW = 2048, AH = 1792, K = .7, NW = 1664, NH = 896, DW = 816, DH = 448;     // cỡ tranh khớp, tranh hướng sáng, tranh độ sâu
  const ATLAS = {hQ: [4, 4, 496, 490, 0.0, 0.0], hF: [512, 4, 550, 485, 0.0, 0.0], rB: [4, 506, 326, 588, 8.6, 20.0], rQ: [4, 1106, 339, 593, 7.1, 18.6], hS: [512, 501, 393, 486, 0.0, 0.0], rS: [512, 999, 278, 593, 27.1, 15.7], side: [1074, 4, 535, 255, 0.0, 45.7], front: [917, 501, 521, 506, -108.6, -138.6], bar: [917, 1019, 621, 140, 7.1, 0.0], tail: [917, 1171, 264, 584, 10.0, 32.9], rF: [1193, 1171, 336, 588, 14.3, 21.4], fore: [1621, 4, 160, 302, 21.4, 18.6], ridge: [1550, 1019, 453, 86, 1.4, 0.0], arm: [355, 1106, 129, 385, 38.6, 0.0], sash: [1541, 1171, 476, 274, -77.1, -98.6], legs: [1793, 4, 168, 348, 30.0, 2.9], xa: [1550, 1117, 460, 40, 0.0, 1.4], leg: [342, 506, 152, 345, 30.0, 2.9], db: [512, 1604, 301, 132, 0.0, 5.7]};
  // ---------- Ba góc nhìn của đầu: thẳng, chếch, ngang (hai góc sau quay về bên trái, lật lại là bên phải) ----------
  // Không gian đầu: 2 đơn vị mỗi điểm ảnh tranh. box: khung trong tranh; yaw: góc quay sẵn có; neck: điểm cổ;
  // e1, e2: mắt (x, y, nghiêng, nửa dài); eh: cao trên và sâu dưới của từng mắt; mo: miệng (x, y, nghiêng, cỡ); ear: tâm và gốc tai; fc: vùng mặt không gợn lông; tuft: chỏm tóc
  const NO = -9999, HEADS = {
    F: { box: [21, 32, 669, 603], yaw: 0, neck: [690, 1130], e1: [500, 860, -.34, 90], e2: [890, 864, .34, 90], eh: [66, 36, 66, 36], mo: [690, 1046, 0, 1.15], ear1: [150, 620, 240, 760], ear2: [1230, 620, 1140, 760], fc: [690, 880, 330, 730], jaw: 1 },
    Q: { box: [40, 28, 624, 605], yaw: -.5, neck: [600, 1130], e1: [320, 860, -.42, 68], e2: [660, 862, .34, 90], eh: [64, 36, 64, 36], mo: [436, 1050, 0, 1.08], ear1: [150, 600, 190, 720], ear2: [1140, 620, 1000, 760], fc: [500, 880, 330, 650], jaw: 1 },
    S: { box: [40, 24, 503, 596], yaw: -1.3, neck: [510, 1110], e1: [NO, NO, 0, 1], e2: [284, 864, .1, 52], eh: [1, 1, 62, 48], mo: [NO, NO, 0, 1], ear1: [NO, NO, 0, 0], ear2: [740, 640, 620, 820], fc: [240, 880, 280, 460], jaw: 0 },
  };

  // ---------- WebGL ----------
  let gl = null, art = null, partP = null, headP = null, buf = null, tex = null;
  const VS = `#version 300 es
in vec2 aP,aU; in float aS; in vec4 aR; out vec4 vR; uniform vec4 uF; uniform vec2 uG; out vec2 vU; out float vS;
void main(){ vec2 p=vec2(822.+(aP.x-822.)*uF.x+uF.z, 1800.-(1800.-aP.y)*uF.y-uF.w); vec2 q=vec2((p.x-822.)/2000.+.5,.93-(1815.-p.y)/2000.); vU=aU; vS=aS; vR=aR; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0,1); }`;
  const PFS = ` in vec2 vU; in float vS; in vec4 vR;
void main(){ vec2 p=vU+vec2(sin(vU.y*60.-uTime*3.),cos(vU.x*70.-uTime*2.4))*.0006; vec4 c=texture(uT,p,-.6); vec2 n=textureLod(uN,(vU*vec2(${AW}.,${AH}.)*.5+vec2(640.,0.))/vec2(${NW}.,${NH}.),0.).xy*2.-1.; n=vec2(dot(vR.xy,n),dot(vR.zw,n)); c.rgb=lit(c,n,.03)*pow(vec3(vS),vec3(.88,1.,1.1)); o=c; }`;
  const HMAIN = `in vec2 vU; in float vS; uniform vec4 uBox,uE1,uE2,uEh,uEar1,uEar2,uFc; uniform float uFl,uAl;
void main(){ vec2 P=turn(vU,vec2(sin(uYaw),sin(uPitch)*.8),120.); vec2 rl=nor(P);
  P=mix(P,rot(P,uEar1.zw,uEar),ga(P,uEar1.xy,135.)); P=mix(P,rot(P,uEar2.zw,-uEar),ga(P,uEar2.xy,135.));
  P.x+=ss(330.,220.,P.y)*ga(vec2(P.x,0.),vec2(uFc.w,0.),120.)*9.*sin(uTime*2.3)*uWind;
  float fw=1.-ga(P,uFc.xy,uFc.z); P+=fw*1.7*uWind*vec2(sin(P.y*.045+P.x*.02-uTime*3.),cos(P.x*.05-uTime*2.4));
  vec4 mo; P=jaw(P,mo); vec2 G=gaze(gaze(P,uE1.xy,uE1.z,uE1.w,uEh.x),uE2.xy,uE2.z,uE2.w,uEh.z);
  vec2 u=uvOf(G); if(any(lessThan(u,uBox.xy))||any(greaterThan(u,uBox.zw))) discard;
  vec4 c=textureLod(uT,u,max(0.,uLod-.35)); c.rgb=mix(c.rgb,mo.rgb*c.a,mo.a);
  lid(c,P,uE1.xy,uE1.z,uE1.w,uEh.x,uEh.y,-1.); lid(c,P,uE2.xy,uE2.z,uE2.w,uEh.z,uEh.w,1.);
  rl.x=rl.x*uFl; c.rgb=lit(c,rl+vec2(sin(uYaw)*uFl*.8,0.),.05);
  if(uGlow>.5){ float an=ss(560.,470.,P.y)*ss(.45,.8,dot(c.rgb,vec3(.35,.45,.2))/max(c.a,.01)); c.rgb+=c.a*an*vec3(.32,.26,.1)*(.75+.25*sin(uTime*2.4)); }
  o=clamp(c,0.,1.)*uAl; }`;
  const FACE = ['Yaw', 'Pitch', 'Blink', 'Happy', 'Ear', 'Wind', 'Mouth', 'LookX', 'LookY', 'Wink'];
  function init(g, image, common) {
    gl = null; art = image;
    const make = (vs, fs) => {
      const p = g.createProgram(), add = (t, src) => { const x = g.createShader(t); g.shaderSource(x, src); g.compileShader(x); g.attachShader(p, x); return x; };
      add(g.VERTEX_SHADER, vs); const f = add(g.FRAGMENT_SHADER, fs);
      g.bindAttribLocation(p, 0, 'aP'); g.bindAttribLocation(p, 1, 'aU'); g.bindAttribLocation(p, 2, 'aS'); g.bindAttribLocation(p, 3, 'aR'); g.linkProgram(p);
      if (!g.getProgramParameter(p, g.LINK_STATUS)) { if (!g.isContextLost()) console.error('Khớp linh thú: ' + g.getShaderInfoLog(f)); return null; }
      const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const a = g.getActiveUniform(p, i).name; u[a] = g.getUniformLocation(p, a); }
      return { p, u };
    };
    partP = make(VS, common + PFS); headP = make(VS, common + HMAIN);
    if (!partP || !headP) return false;
    buf = g.createBuffer(); tex = g.createTexture();
    g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, tex);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, image); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    gl = g; return true;
  }

  // ---------- Dựng hình: mỗi khớp là một dải tam giác ----------
  let V = [], split = -1, headP0 = null, headAt = [822, 700];
  const tri = (a, b, c) => { V.push(...a, ...b, ...c); };
  const uv = (n, x, y) => { const a = ATLAS[n]; return [(a[0] + (x - a[4]) * K) / AW, (a[1] + (y - a[5]) * K) / AH]; };
  const box = n => { const a = ATLAS[n]; return [a[4], a[5], a[4] + a[2] / K, a[5] + a[3] / K]; };
  // Khớp cứng: điểm neo (ax, ay) trong khung khớp đặt vào (x, y), xoay r, co giãn sx, sy (âm là lật)
  function rigid(n, ax, ay, x, y, r = 0, sx = 1, sy = sx, shade = 1) {
    const [x0, y0, x1, y1] = box(n), c = cos(r), s = sin(r), fx = Math.sign(sx), fy = Math.sign(sy), R = [c * fx, -s * fy, s * fx, c * fy];
    const w = (px, py) => { const u = (px - ax) * sx, v = (py - ay) * sy; return [x + c * u - s * v, y + s * u + c * v]; };
    const p = (px, py) => [...w(px, py), ...uv(n, px, py), shade, ...R], A = p(x0, y0), B = p(x1, y0), C = p(x0, y1), D = p(x1, y1);
    tri(A, B, C); tri(B, D, C); return w;
  }
  // Khớp mềm: từng hàng ngang của khớp đặt theo một đường cong
  function strip(n, y0, y1, rows, at, shade = 1) {
    const [bx0, , bx1] = box(n); let prev = null;
    for (let i = 0; i <= rows; i++) {
      const y = mix(y0, y1, i / rows), q = at(y), c = cos(q.r), s = sin(q.r), sh = shade * (q.sh || 1);
      const p = x => [q.x + c * (x - q.ax) * q.w, q.y + s * (x - q.ax) * q.w, ...uv(n, x, y), sh, c * Math.sign(q.w), -s, s * Math.sign(q.w), c], L = p(bx0), R = p(bx1);
      if (prev) { tri(prev[0], prev[1], L); tri(prev[1], R, L); } prev = [L, R];
    }
  }
  // Hai xương nối hai điểm: trả về góc của từng xương (0 là hướng xuống)
  function ik(ax, ay, bx, by, l1, l2, bend) {
    const dx = bx - ax, dy = by - ay, d0 = Math.hypot(dx, dy) || 1, st = Math.max(1, d0 / (l1 + l2)), d = d0 / st;
    const base = Math.atan2(-dx, dy), a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), t1 = base + a * bend;
    const ex = ax - sin(t1) * l1 * st, ey = ay + cos(t1) * l1 * st; return { t1, t2: Math.atan2(-(bx - ex), by - ey), ex, ey, st };
  }
  // Chân: từ khớp háng hoặc vai xuống bàn chân chạm đất, gối cong mềm. foot: góc bàn chân. n: 'leg' nhìn thẳng, 'legs' nhìn nghiêng
  const LEG0 = 30, LEGK = 220, LEGA = 372, LEG1 = 490, FOOT = { leg: 146, legs: 176 };
  const wrap = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
  function leg(ax, ay, fx, fy, { bend = 1, foot = 0, sc = .8, shade = 1, flip = 1, w = 1, n = 'legs' } = {}) {
    // điểm mắt cá cách đáy bàn chân một đoạn
    const h = (LEG1 - LEGA) * sc, bx = fx + sin(foot) * h, by = fy - cos(foot) * h, l1 = (LEGK - LEG0) * sc, l2 = (LEGA - LEGK) * sc, q = ik(ax, ay, bx, by, l1, l2, bend);
    const N = 26, pts = []; let x = ax, y = ay; const dy = (LEG1 - LEG0) / N, d2 = wrap(q.t2 - q.t1), d3 = wrap(foot - q.t2);
    const ang = s => q.t1 + d2 * ez((s - LEGK + 70) / 140) + d3 * ez((s - LEGA + 45) / 70);
    for (let i = 0; i <= N; i++) { const s = LEG0 + dy * i; pts.push([x, y, ang(s)]); const a = ang(s + dy / 2), l = dy * sc * (s < LEGA ? q.st : 1); x -= sin(a) * l; y += cos(a) * l; }
    const ex = fx - pts[N][0], ey = fy - pts[N][1];
    strip(n, 4, LEG1 + 12, N + 2, s => { const f = Math.max(0, Math.min(N, (s - LEG0) / dy)), i = Math.min(N - 1, Math.floor(f)), k = f - i, a = pts[i], b = pts[i + 1], over = (Math.max(0, s - LEG1) + Math.min(0, s - LEG0)) * sc;
      const r = a[2] + wrap(b[2] - a[2]) * k, j = f / N; return { x: mix(a[0], b[0], k) + ex * j - sin(r) * over, y: mix(a[1], b[1], k) + ey * j + cos(r) * over, r, ax: mix(135, FOOT[n], ez((s - 210) / 240)), w: sc * flip * w }; }, shade);
  }
  // Tay: một dải liền từ vai tới móng, khuỷu cong mềm. part: 'up' chỉ bắp tay, 'fore' từ khuỷu trở xuống
  const ARM0 = 60, UL = 180, FL = 197, ARME = ARM0 + UL, ARMH = ARM0 + UL + FL;
  function limb(ax, ay, t1, t2, st1, st2, { sc, shade, flip, part }) {
    const d = wrap(t2 - t1), N = 22, end = ATLAS.arm[5] + ATLAS.arm[3] / K, dy = (end - ARM0) / N, pts = []; let x = ax, y = ay;
    const ang = s => t1 + d * ez((s - ARME + 55) / 110);
    for (let i = 0; i <= N; i++) { const s = ARM0 + dy * i; pts.push([x, y, ang(s)]); const a = ang(s + dy / 2), l = dy * sc * (s < ARME ? st1 : s < ARMH ? st2 : 1); x -= sin(a) * l; y += cos(a) * l; }
    const at = s => { const f = Math.max(0, Math.min(N, (s - ARM0) / dy)), i = Math.min(N - 1, Math.floor(f)), k = f - i, a = pts[i], b = pts[i + 1], over = Math.min(0, s - ARM0) * sc, r = mix(a[2], b[2], k); return { x: mix(a[0], b[0], k) - sin(r) * over, y: mix(a[1], b[1], k) + cos(r) * over, r, ax: 130, w: sc * flip }; };
    const a = part === 'fore' ? ARME - 6 : 2, b = part === 'up' ? ARME + 6 : end - .5; strip('arm', a, b, Math.ceil((b - a) / 20), at, shade);
  }
  function arm(ax, ay, hx, hy, { bend = 1, sc = .98, shade = 1, flip = 1, db = null, dbs = .62, part = 'all' } = {}) {
    const q = ik(ax, ay, hx, hy, UL * sc, FL * sc, bend);
    if (db != null && part !== 'up') rigid('db', 215, 100, hx, hy, db, dbs, dbs, shade);
    limb(ax, ay, q.t1, q.t2, q.st, q.st, { sc, shade, flip, part }); return q;
  }
  // Tay theo góc: a1 bắp tay, a2 cẳng tay, 0 là buông xuống, dương là đưa ra phía sd (1 phải, -1 trái)
  function armA(ax, ay, sd, a1, a2, { sc = .98, st = 1, fs = 1, shade = 1, flip = sd, db = null, dbs = .62, part = 'all' } = {}) {      // fs: cẳng tay ngắn lại khi chĩa về phía người xem
    const l1 = UL * sc * st, l2 = FL * sc * st * fs, ex = ax + sd * sin(a1) * l1, ey = ay + cos(a1) * l1, hx = ex + sd * sin(a2) * l2, hy = ey + cos(a2) * l2;
    if (part === 'where') return [hx, hy];
    if (db != null && part !== 'up') rigid('db', 215, 100, hx, hy, db, dbs, dbs, shade);
    limb(ax, ay, -sd * a1, -sd * a2, st, st * fs, { sc, shade, flip, part }); return [hx, hy];
  }
  function tail(x, y, r, t, sc = .8, shade = 1, flip = 1) {
    // gốc đuôi ở (300, 800) của khung; ngọn lửa đong đưa
    const c = cos(r), s = sin(r);
    strip('tail', 34, 865, 16, v => { const up = cl((760 - v) / 700), a = .16 * up * sin(t * 1.9 - up * 1.4) + .05 * sin(t * 3.3), px = (200 - 300) * sc * flip + sin(a) * up * 260 * sc, py = (v - 800) * sc;
      return { x: x + c * px - s * py, y: y + s * px + c * py, r: r + a * .8 * up, ax: 200, w: sc * flip }; }, shade);
  }
  // Đầu: chỉ ghi chỗ đặt, lúc vẽ mới chọn góc nhìn theo hướng quay
  const HK = .86;
  function head(x, y, r = 0, sc = .78) { headAt = [x + sin(r) * 430 * sc, y - cos(r) * 430 * sc]; split = V.length / 9; headP0 = { x, y, r, sc: sc * HK }; }
  function headQuad(h, fl) {
    const { x, y, r, sc } = headP0, B = h.box, x0 = B[0] * 2 - 60, y0 = B[1] * 2 - 40, x1 = B[2] * 2 + 60, y1 = B[3] * 2 + 20, c = cos(r) * sc, s = sin(r) * sc;
    const p = (px, py) => { const u = (px - h.neck[0]) * fl, v = py - h.neck[1]; return [x + c * u - s * v, y + s * u + c * v, px, py, 1, 1, 0, 0, 1]; }, A = p(x0, y0), Bq = p(x1, y0), C = p(x0, y1), D = p(x1, y1);
    return [...A, ...Bq, ...C, ...Bq, ...D, ...C];
  }

  // ---------- Các bộ dáng ----------
  // Đứng, nhìn thẳng: hy là độ cao hông, lean nghiêng, sq ép thân
  function stand(o, t) {
    const hx = 822 + (o.hx || 0), hy = o.hy || 1500, ln = o.lean || 0, sy = o.sy || 1, B = .98;
    const c = cos(ln), s = sin(ln), at = (x, y) => { const u = (x - 262) * B, v = (y - 470) * B * sy; return [hx + c * u - s * v, hy + s * u + c * v]; };
    tail(...at(150, 440), -.12 + ln, t, .8);
    const lg = o.legs || [[-122, GY], [122, GY]];
    lg.forEach((f, i) => { const sd = i ? 1 : -1, r = at(262 + sd * 122, 395); if (!f[3]) leg(r[0], r[1], hx + f[0], f[1], { bend: (o.knee || 1) * (i ? -1 : 1), foot: f[2] || 0, flip: i ? 1 : -1, n: 'leg', sc: o.lsc || .82, shade: f[4] || .95 }); });
    if (o.back) o.back(at);
    rigid('front', 262, 470, hx, hy, ln, B, B * sy);
    lg.forEach((f, i) => { const sd = i ? 1 : -1, r = at(262 + sd * 122, 405); if (f[3]) leg(r[0], r[1], hx + f[0], f[1], { bend: (o.knee || 1) * (i ? -1 : 1), foot: f[2] || 0, flip: i ? 1 : -1, n: 'leg', sc: o.lsc || .82, shade: f[4] || 1 }); });
    const n = at(262, -96);
    const sash = () => rigid('sash', 262, 470, hx, hy, ln, B, B * sy), sh = [at(64, 74), at(460, 74)], two = (p, x = {}) => [0, 1].map(i => armA(sh[i][0], sh[i][1], i ? 1 : -1, ...(Array.isArray(o.ang[0]) ? o.ang[i] : o.ang), { ...(o.armo || {}), ...x, part: p }));
    const arms = p => o.arms && o.arms.forEach((a, i) => { if (a) { const sd = i ? 1 : -1; arm(sh[i][0], sh[i][1], hx + a[0], a[1], { bend: (a[2] || 1) * (i ? -1 : 1), flip: i ? 1 : -1, db: a[3] == null ? null : a[3], ...(a[4] || {}), part: p }); } });
    if (o.xa) rigid('xa', 330, 30, 822, o.xa, 0, 2.35, 1.5);
    if (o.armsBack) { arms('all'); sash(); }
    if (o.mid) o.mid(at);
    head(n[0], n[1] + (o.ny || 0), (o.nod || 0) + ln * .5);
    if (o.ang) {
      const h = two('up'); sash();
      if (o.hold === 'bar') rigid('bar', 450, 100, hx, h[0][1], 0, 1.12, .85);
      if (o.hold === 'goblet') rigid('db', 215, 100, (h[0][0] + h[1][0]) / 2, h[0][1] + 22, PI / 2, .74);
      two('fore');
    }
    if (o.twist != null) { const x = hx + 270 * o.twist, y = 1560 + 50 * Math.abs(o.twist); sash(); [0, 1].forEach(i => arm(sh[i][0], sh[i][1], x + (i ? 75 : -75), y + 8, { bend: i ? -1 : 1, flip: i ? 1 : -1 })); rigid('db', 215, 100, x, y + 6, .4 * o.twist, .8); }
    if (o.arms && !o.armsBack) { arms('up'); sash(); arms('fore'); }
    if (o.front) o.front(at, sh);
  }
  // Thân ngang: mông tại (rx, ry), góc a (0 là nằm ngang, đầu bên phải, âm là ngực ngẩng lên)
  function level(rx, ry, a, o, t) {
    const B = .9, up = o.up ? -1 : 1, c = cos(a), s = sin(a), at = (x, y) => { const u = (x - 120) * B * (o.dir || 1), v = (y - 210) * B * up; return [rx + c * u - s * v, ry + s * u + c * v]; };
    if (o.tail !== false) { const q = at(80, up > 0 ? 170 : 250); tail(q[0], q[1], (o.tailR || 0) + a * .5, t, .72, 1, o.tailF || 1); }
    if (o.back) o.back(at);
    if (up > 0) rigid('ridge', 120, 210, rx, ry, a, B * (o.dir || 1), B);
    rigid('side', 120, 210, rx, ry, a, B * (o.dir || 1), B * up);
    if (o.mid) o.mid(at);
    const n = at(o.nx || 700, up > 0 ? (o.nyy || 110) : 190);
    head(n[0], n[1], o.nod || 0, o.hs || .74);
    if (o.front) o.front(at);
  }

  // m: nét mặt; k: độ gắng sức 0..1; p: vị trí trong nhịp 0..1; t: giây. Trả về khung (co giãn, dời, nhảy)
  const PRONE = (m, k, t, o = {}) => {        // chống đẩy: k = 1 là xuống sát đất
    const sh = mix(1395, 1610, k), ry = mix(1470, 1625, k), rx = 470, hand = o.hand || 1035, sx = 960, a = Math.atan2(sh - ry, 470);
    level(rx, ry, a, { nod: .05 + .04 * k, tailR: -.25, ...o,
      back: at => { const f = at(585, 230), r = at(130, 230); leg(f[0], f[1], hand + 95, o.farY || GY - 12, { bend: 1, shade: .74, flip: 1, foot: 0, ...(o.far || {}) }); const L = o.farLeg || [215, GY - 10, .5]; leg(r[0] + 30, r[1], L[0], L[1], { bend: L[3] || -1, foot: L[2], shade: .74, sc: .8 }); },
      mid: at => { const r = at(125, 225), L = o.nearLeg || [165, GY, .5]; leg(r[0], r[1], L[0], L[1], { bend: L[3] || -1, foot: L[2], sc: .84 }); },
      front: at => { const f = at(570, 215); if (o.near) o.near(at, f); else leg(f[0], f[1], hand - 30, GY, { bend: 1, sc: .86 }); } }, t);
  };
  const SUPINE = (m, t, o = {}) => {          // nằm ngửa, đầu bên trái: hip là độ nâng hông, chest là độ gập thân
    const rx = 1190, ry = 1675 - (o.hip || 0), ch = o.chest || 0, a = (o.hip || 0) / 480 * -1 + ch;
    level(rx, ry, a, { up: true, dir: -1, tail: false, nod: (o.nod == null ? -.62 : o.nod), nx: 625, ...o,
      back: at => { tail(1215, 1735, 1.36, t, .6, .95, -1); const r = at(140, 200), L = o.farLeg || [1500, GY - 12, 0]; leg(r[0], r[1], L[0], L[1], { bend: L[3] || -1, foot: L[2], shade: .74, sc: L[3] ? .84 : 1.05 }); if (o.armBack) o.armBack(at(515, 250)); },
      mid: at => { const r = at(130, 215), L = o.nearLeg || [1440, GY, 0]; leg(r[0], r[1], L[0], L[1], { bend: L[3] || -1, foot: L[2], sc: L[3] ? .86 : 1.08 }); },
      front: at => { const q = at(505, 225); if (o.arm) o.arm(q); } }, t);
  };
  const HINGE = (m, k, t, o = {}) => {        // gập hông: k = 1 là lưng gần ngang
    const a = mix(-1.32, -.2, k), rx = mix(660, 510, k), ry = mix(1470, 1445, k);
    level(rx, ry, a, { nod: .05 * k, tailR: .1, nx: mix(690, 650, k), nyy: mix(215, 110, k), ...o,
      back: at => { const r = at(140, 235), f = at(575, 250); leg(r[0] + 40, r[1], 735, GY - 12, { bend: -1, shade: .74 }); if (o.far) o.far(f); },
      mid: at => { const r = at(130, 230); leg(r[0], r[1], 635, GY, { bend: -1, sc: .88 }); },
      front: at => { const f = at(560, 240); if (o.near) o.near(f); } }, t);
  };
  const work = (m, k) => { m.Mouth = .35 * k; m.Ear = -.18 * k; m.fx = 'sweat'; };
  const DN = PI / 2;
  const squatBody = (k, x = {}) => { const hy = mix(1500, 1665, k); return { hy, ny: 8 * k, sy: 1 - .05 * k, legs: [[-125 - 55 * k, GY, .1 * k, k > .15 ? 1 : 0], [125 + 55 * k, GY, -.1 * k, k > .15 ? 1 : 0]], ...x }; };

  const MOVES = {
    // ----- đứng, tạ trên tay -----
    press(m, k, p, t) { work(m, k); m.LookY = -8 * k; stand({ ny: -6 * k, ang: [mix(.55, 2.62, k), mix(2.72, 3.0, k)], armo: { st: 1 + .32 * k, db: 0 } }, t); return { sy: 1 + .015 * k }; },
    raise(m, k, p, t) { work(m, k); const a = mix(.12, 1.62, k), d = 385; stand({ arms: [[-190 - d * sin(a), 1185 + d * cos(a), 1, -a], [190 + d * sin(a), 1185 + d * cos(a), 1, a]] }, t); return { z: .97 }; },
    frontraise(m, k, p, t) { work(m, k); const y = mix(1530, 1140, k), x = mix(230, 225, k); stand({ arms: [[-x, y, 1, 0], [x, y, 1, 0]] }, t); },
    curl(m, k, p, t) { work(m, k); m.LookY = 6 - 8 * k; stand({ nod: .02 * k, ang: [mix(.2, .28, k), mix(.22, 2.78, k)], armo: { db: 0 } }, t); },
    barcurl(m, k, p, t) { work(m, k); m.LookY = 6 - 8 * k; stand({ nod: .02 * k, ang: [mix(.12, .2, k), mix(.0, 2.95, k)], armo: { fs: 1 - .55 * sin(PI * k) }, hold: 'bar' }, t); },
    triceps(m, k, p, t) { work(m, k); const y = mix(520, 350, k); stand({ armsBack: true, back: () => rigid('db', 215, 100, 822, y, DN, .7), arms: [[-85, y + 30, 1, null, { sc: 1.12 }], [85, y + 30, 1, null, { sc: 1.12 }]] }, t); return { z: .96 }; },
    squat(m, k, p, t) { work(m, k); stand({ ...squatBody(k), ang: [.42, -2.25], hold: 'goblet' }, t); },
    thruster(m, k, p, t) { const s = ez(1 - k * 2), u = ez(k * 2 - 1); work(m, .4 + .4 * u); m.LookY = -8 * u; stand({ ...squatBody(s), ang: [mix(.55, 2.62, u), mix(2.72, 3.0, u)], armo: { st: 1 + .32 * u, db: 0 } }, t); },
    jumpsquat(m, k, p, t) { work(m, .7); const d = p < .45 ? sin(p / .45 * PI) : 0, j = p > .45 ? sin((p - .45) / .55 * PI) : 0, b = squatBody(d * .9); stand({ ...b, legs: j > 0 ? [[-95, GY + 25 * j, .4 * j, 0], [95, GY + 25 * j, -.4 * j, 0]] : b.legs, ang: j > 0 ? [mix(.5, 2.3, j), mix(.6, 2.6, j)] : [.5 + .2 * d, mix(.6, 2.2, d)] }, t); m.Ear = .3 * j; return { jump: 170 * j }; },
    lunge(m, k, p, t) { work(m, k); const hy = mix(1500, 1640, k); stand({ hy, sy: 1 - .03 * k, legs: [[-110 - 10 * k, GY, .06 * k, 1], [mix(110, 190, k), GY - 60 * k, -.9 * k, 0, mix(.95, .74, k)]], ang: [.34, .12 + .5 * k], armo: { db: 0 } }, t); },
    calf(m, k, p, t) { work(m, k); stand({ hy: 1500 - 62 * k, legs: [[-100, GY - 26 * k, .22 * k, 0], [100, GY - 26 * k, -.22 * k, 0]], ang: [.3, .14], armo: { db: 0 } }, t); },
    jack(m, k, p, t) { const a = .5 - .5 * cos(p * TAU), j = Math.abs(sin(p * TAU)), g = mix(.35, 2.55, a); m.Mouth = .45; m.Ear = .25 * j; stand({ legs: [[mix(-85, -260, a), GY], [mix(85, 260, a), GY]], hy: 1500 + 18 * a, ang: [g, g + .1], armo: { st: 1 + .1 * a } }, t); return { jump: 70 * j }; },
    knees(m, k, p, t) { const a = sin(p * TAU), l = Math.max(0, a), r = Math.max(0, -a), j = Math.abs(a); m.Mouth = .4; m.Ear = .12 * j; stand({ lean: .03 * a, legs: [[-105, GY - 250 * l, -.25 * l, l > .1 ? 1 : 0], [105, GY - 250 * r, .25 * r, r > .1 ? 1 : 0]], ang: [[.55 + .2 * r, 1.6 + 1.1 * r], [.55 + .2 * l, 1.6 + 1.1 * l]] }, t); return { jump: 34 * j }; },
    carry(m, k, p, t) { const a = sin(p * TAU), l = Math.max(0, a), r = Math.max(0, -a); m.fx = 'sweat'; stand({ lean: .045 * a, legs: [[-105, GY - 75 * l, 0, l > .1 ? 1 : 0], [105, GY - 75 * r, 0, r > .1 ? 1 : 0]], ang: [.34, .12], armo: { db: 0 } }, t); return { x: 26 * a }; },
    twist(m, k, p, t) { const a = sin(p * TAU); work(m, Math.abs(a)); m.LookX = 9 * a; m.Yaw = .42 * a; stand({ hy: 1690, lean: .1 * a, nod: .05 * a, legs: [[-215, 1735 + 12 * a, .35, 1], [215, 1735 - 12 * a, -.35, 1]], knee: 1, twist: a }, t); },
    fly(m, k, p, t) { work(m, k); m.LookY = 6; const a = mix(.05, 1.5, k), d = 370; stand({ hy: 1530, sy: .84, ny: 26, legs: [[-130, GY, .05, 0], [130, GY, -.05, 0]], arms: [[-150 - d * sin(a), 1290 + d * .85 * cos(a), 1, 0], [150 + d * sin(a), 1290 + d * .85 * cos(a), 1, 0]] }, t); },
    pullup(m, k, p, t) { work(m, k); const u = 250 * k; stand({ xa: 420, hy: 1500 - u, legs: [[-80, 1760 - u, .25, 0], [80, 1770 - u, -.25, 0]], arms: [[-405, 425, -1, null, { sc: 1.18 }], [405, 425, -1, null, { sc: 1.18 }]] }, t); return { z: .92, air: 1 }; },
    hangknee(m, k, p, t) { work(m, k); stand({ xa: 420, hy: 1480, legs: [[-120, mix(1750, 1530, k), .2, k > .2 ? 1 : 0], [120, mix(1750, 1530, k), -.2, k > .2 ? 1 : 0]], arms: [[-405, 425, -1, null, { sc: 1.18 }], [405, 425, -1, null, { sc: 1.18 }]] }, t); return { z: .92, air: 1 }; },
    // ----- gập hông, thân nghiêng -----
    hinge(m, k, p, t) { work(m, 1 - k); HINGE(m, k, t, { far: f => arm(f[0], f[1], f[0] + 34, f[1] + 330, { bend: 1, shade: .74, db: 0 }), near: f => arm(f[0], f[1], f[0], f[1] + 345, { bend: 1, db: 0 }) }); },
    swing(m, k, p, t) { m.Mouth = .4 * (1 - k); m.fx = 'sweat'; const q = 1 - k; HINGE(m, k * .95, t, { near: f => { const a = mix(.45, -1.5, ez(q)), hx = f[0] - 365 * sin(a), hy = f[1] + 365 * cos(a); arm(f[0] + 30, f[1], hx + 12, hy - 6, { bend: 1, shade: .74 }); arm(f[0], f[1], hx, hy, { bend: 1, db: a + DN, dbs: .7 }); } }); },
    row(m, k, p, t) { work(m, k); HINGE(m, .92, t, { far: f => arm(f[0], f[1], f[0] + 30 - 70 * k, f[1] + 330 - 190 * k, { bend: 1, shade: .74, db: 0 }), near: f => arm(f[0], f[1], f[0] - 100 * k, f[1] + 345 - 205 * k, { bend: 1, db: 0 }) }); return { sy: 1 - .008 * k }; },
    kickback(m, k, p, t) { work(m, k); HINGE(m, .92, t, { near: f => { const a = mix(.25, 1.75, k), ex = f[0] - 130, ey = f[1] + 40; arm(f[0], f[1], ex - 240 * sin(a), ey + 240 * cos(a), { bend: 1, db: a }); } }); },
    // ----- chống tay -----
    pushup(m, k, p, t) { work(m, k); m.LookY = 5; PRONE(m, k, t); },
    plank(m, k, p, t) { m.Mouth = .22; m.fx = 'sweat'; const q = .72 + .04 * sin(p * TAU) + .008 * sin(t * 40); PRONE(m, q, t, { nod: .02, near: (at, f) => armA(f[0], f[1], 1, -.05, 1.5, { sc: 1.05, flip: -1 }), farY: GY - 12 }); },
    climber(m, k, p, t) { m.Mouth = .4; m.fx = 'sweat'; const a = .5 + .5 * sin(p * TAU), L = q => [mix(165, 640, q), GY - 90 * sin(q * PI) - 30 * q, mix(.5, .1, q), -1]; PRONE(m, .04 + .05 * Math.abs(cos(p * TAU)), t, { nearLeg: L(a), farLeg: L(1 - a) }); },
    renegade(m, k, p, t) { work(m, k); PRONE(m, .03, t, { nod: .05 - .06 * k, near: (at, f) => { arm(f[0], f[1], mix(1010, 900, k), mix(GY - 60, 1500, k), { bend: 1, sc: 1.02, db: 0 }); } }); },
    planktap(m, k, p, t) { work(m, k); PRONE(m, .03, t, { near: (at, f) => { arm(f[0], f[1], mix(1010, 1150, k), mix(GY - 45, 1430, k), { bend: 1, sc: 1.02 }); } }); },
    pike(m, k, p, t) { work(m, k); const ry = 1330, sh = mix(1430, 1560, k), a = Math.atan2(sh - ry, 430); level(560, ry, a, { nod: .22 + .06 * k, tailR: -.15, back: at => { const f = at(585, 230), r = at(130, 230); leg(f[0], f[1], 1150, GY - 12, { shade: .74 }); leg(r[0] + 30, r[1], 505, GY - 10, { bend: -1, shade: .74, sc: .95 }); }, mid: at => { const r = at(125, 225); leg(r[0], r[1], 440, GY, { bend: -1, sc: .98 }); }, front: at => { const f = at(570, 215); leg(f[0], f[1], 1040, GY, { sc: .86 }); } }, t); },
    birddog(m, k, p, t) { work(m, k * .6); level(520, 1500, -.05, { nod: .02 - .04 * k, tailR: -.1,
      back: at => { const f = at(585, 230), r = at(140, 230); leg(f[0], f[1], 1080, GY - 12, { shade: .74 }); leg(r[0] + 30, r[1], mix(600, 60, k), mix(GY - 10, 1470, k), { bend: 1, foot: mix(.1, 1.35, k), shade: .78 }); },
      mid: at => { const r = at(130, 230); leg(r[0], r[1], 500, GY, { bend: 1, sc: .82 }); },
      front: at => { const f = at(570, 215); leg(f[0], f[1], mix(990, 1420, k), mix(GY, 1440, k), { bend: 1, foot: mix(0, -1.35, k), sc: .86 }); } }, t); return { z: .95 }; },
    kick(m, k, p, t) { work(m, k * .6); level(560, 1500, -.05 - .02 * k, { nod: .02, tailR: .05,
      back: at => { const f = at(585, 230), r = at(140, 230); leg(f[0], f[1], 1110, GY - 12, { shade: .74 }); leg(r[0] + 30, r[1], 640, GY - 10, { bend: 1, shade: .74 }); },
      mid: at => { const r = at(130, 230); leg(r[0], r[1], mix(540, 130, k), mix(GY, 1340, k), { bend: 1, foot: mix(0, 1.2, k), sc: .86 }); },
      front: at => { const f = at(570, 215); leg(f[0], f[1], 1010, GY, { sc: .86 }); } }, t); },
    superman(m, k, p, t) { work(m, k); level(560, 1690 - 14 * k, -.02 - .1 * k, { nod: -.02 - .05 * k, tailR: -.3, nyy: 130,
      back: at => { const f = at(590, 230), r = at(130, 230); leg(f[0], f[1], 1400, mix(1775, 1610, k), { foot: -1.35, shade: .74 }); leg(r[0], r[1], 160, mix(1770, 1640, k), { foot: 1.4, bend: 1, shade: .74 }); },
      mid: at => { const r = at(125, 235); leg(r[0], r[1], 130, mix(GY - 15, 1690, k), { foot: 1.4, bend: 1, sc: .84 }); },
      front: at => { const f = at(575, 240); leg(f[0], f[1], 1370, mix(GY - 5, 1670, k), { foot: -1.35, sc: .86 }); } }, t); return { z: .97 }; },
    // ----- nằm ngửa -----
    floorpress(m, k, p, t) { work(m, k); m.LookX = 8; const a = [mix(1.35, 2.9, k), mix(3.05, 3.12, k)]; SUPINE(m, t, { armBack: q => armA(q[0] + 45, q[1], 1, ...a, { shade: .74, db: 0, flip: -1 }), arm: q => armA(q[0], q[1], 1, ...a, { db: 0, flip: -1 }) }); },
    pullover(m, k, p, t) { work(m, k); SUPINE(m, t, { arm: q => { const a = mix(-1.0, .1, k), hx = q[0] + 370 * sin(a), hy = q[1] - 370 * cos(a); arm(q[0] + 30, q[1], hx + 14, hy, { bend: -1, shade: .78 }); arm(q[0], q[1], hx, hy, { bend: -1, db: a + DN, dbs: .68 }); } }); },
    crunch(m, k, p, t) { work(m, k); SUPINE(m, t, { chest: .42 * k, nod: mix(-.62, -.12, k), arm: q => armA(q[0], q[1], 1, mix(1.5, 1.5, k), mix(1.75, 1.45, k)) }); },
    bridge(m, k, p, t) { work(m, k); SUPINE(m, t, { hip: 190 * k, nod: -.62 - .05 * k, arm: q => arm(q[0], q[1] + 20, q[0] + 330, GY - 30, { bend: -1 }) }); },
    hipthrust(m, k, p, t) { work(m, k); SUPINE(m, t, { hip: 190 * k, nod: -.62 - .05 * k, arm: q => { const x = 1130, y = 1500 - 165 * k; rigid('db', 215, 100, x, y, 0, .8); arm(q[0], q[1], x - 40, y + 12, { bend: 1 }); } }); },
    legraise(m, k, p, t) { work(m, k); const L = (d, s) => { const a = mix(1.42, .12, k), r = 385; return [1170 + d + r * sin(a), 1650 - r * cos(a) + s, PI * .5 * (1 - k) * -1 + PI * -.02 - k * 2.9, 1]; }; SUPINE(m, t, { nearLeg: L(0, 0), farLeg: L(30, -10), arm: q => arm(q[0], q[1] + 20, q[0] + 330, GY - 30, { bend: -1 }) }); },
    bicycle(m, k, p, t) { m.Mouth = .3; m.fx = 'sweat'; const L = u => { const a = u * TAU; return [1430 + 130 * cos(a), 1470 + 90 * sin(a), -1.5, 1]; }; SUPINE(m, t, { chest: .22, nod: -.35 + .05 * sin(p * TAU), nearLeg: L(p), farLeg: L(p + .5), arm: q => armA(q[0], q[1], 1, 1.5, 1.9 + .3 * sin(p * TAU)) }); },
    sideleg(m, k, p, t) { work(m, k * .6); const a = mix(1.45, .55, k); SUPINE(m, t, { farLeg: [1580, GY - 20, -1.5, 1], nearLeg: [1180 + 400 * sin(a), 1690 - 400 * cos(a), -1.5 - .9 * k, 1], arm: q => arm(q[0], q[1], q[0] + 240, 1640, { bend: -1 }) }); },
  };
  // Xoay trọn vòng bằng bốn hình cả người: thẳng, chếch, ngang, sau lưng
  const ROUND = [[0, 'rF', 1, 345], [.6, 'rQ', 1, 290], [1.57, 'rS', 1, 240], [PI, 'rB', 1, 345], [TAU - 1.57, 'rS', -1, 240], [TAU - .6, 'rQ', -1, 290], [TAU, 'rF', 1, 345]];
  MOVES.spin = (m, k, p, t) => {
    const h = ez((p - .08) / .12) * (1 - ez((p - .72) / .1)), a = TAU * 2 * ez((p - .1) / .66); m.fx = p > .78 ? 'star' : '';
    if (p > .1 && p < .76) {
      const g = a % TAU, v = ROUND.reduce((b, q) => Math.abs(q[0] - g) < Math.abs(b[0] - g) ? q : b), sx = 1.876 * (1 - .22 * Math.min(1, Math.abs(v[0] - g)));
      rigid(v[1], v[3] * .5 / K, 1199 * .5 / K, 822, GY, 0, sx * v[2], 1.876); headAt = [822, 700];
    } else { const e = p > .5 ? ez((p - .76) / .08) : 0; m.Happy = e; m.Mouth = .5 * e; m.Ear = .2 * e; stand({ ang: [mix(.4, 2.2, e), mix(.3, 2.5 + .25 * sin(t * 12) * e, e)] }, t); }
    return { jump: 70 * h, sy: 1 - .1 * ez(p / .05) * (1 - ez((p - .05) / .05)) - .1 * ez((p - .76) / .04) * (1 - ez((p - .82) / .08)) };
  };
  const PERIOD = { press: 2.6, raise: 2.6, frontraise: 2.6, curl: 2.4, barcurl: 2.4, triceps: 2.4, squat: 2.8, thruster: 3, jumpsquat: 1.5, lunge: 2.8, calf: 1.8, jack: 1.1, knees: .8, carry: 1.3, twist: 1.7, fly: 2.4, pullup: 2.8, hangknee: 2.4,
    hinge: 3, swing: 1.8, row: 2.3, kickback: 2.2, pushup: 2.4, plank: 3, climber: .9, renegade: 2.2, planktap: 1.8, pike: 2.4, birddog: 2.8, kick: 2.2, superman: 2.6, floorpress: 2.5, pullover: 2.8, crunch: 2.4, bridge: 2.4, hipthrust: 2.4, legraise: 2.8, bicycle: 1.4, sideleg: 2.2 };
  const LOW_FIRST = { squat: 1, pushup: 1, lunge: 1, hinge: 1, swing: 1, pike: 1 };      // k = 1 là vị trí thấp nhất
  const CYCLE = { jumpsquat: 1, jack: 1, knees: 1, carry: 1, twist: 1, plank: 1, climber: 1, bicycle: 1 };   // chạy vòng tròn theo p

  // Hướng mặt của từng dáng: quay ngang, ngước (âm) hoặc cúi, ngước thêm khi gắng sức
  const DIR = { press: [.12, 0, -.2], thruster: [-.12, 0, -.16], triceps: [-.2, .06], raise: [-.22, 0], frontraise: [.22, .04], curl: [.3, .1, -.06], barcurl: [-.26, .12, -.08], squat: [.2, -.04], lunge: [-.24, 0], calf: [.2, 0], fly: [0, .18], pullup: [.16, -.1, -.14], hangknee: [-.18, .14], twist: [0, .06], carry: [.12, 0],
    hinge: [.42, .06], swing: [.42, 0], row: [.46, .1], kickback: [.42, .1], pushup: [.42, .04, .1], plank: [.44, .06], climber: [.42, 0], renegade: [.4, .06], planktap: [.4, .04], pike: [.4, .16], birddog: [.46, 0, -.08], kick: [.44, 0], superman: [.42, 0, -.16],
    floorpress: [.34, -.14], pullover: [.2, -.12], crunch: [.4, 0], bridge: [.3, -.12], hipthrust: [.34, -.04], legraise: [.4, 0], bicycle: [.42, 0], sideleg: [.3, 0] };

  // Chọn góc nhìn của đầu theo hướng quay; đổi góc thì hình mới hiện dần đè lên hình cũ, cả hai cùng xoay về một hướng nên không thấy giật
  const HS = .85; for (const k in HEADS) HEADS[k].id = k;
  function pick(m, t) {
    const y = m.Yaw, a = Math.abs(y), st = m.hd || {}, was = st.id ? st.id[0] : 'F', edge = (at, hi) => (was === hi ? at - .06 : at + .06);
    const k = a > edge(.92, 'S') ? 'S' : a > (was === 'F' ? .36 : .24) ? 'Q' : 'F', fl = k === 'F' || y <= 0 ? 1 : -1, id = k + (fl < 0 ? '-' : '');
    if (st.id !== id) { if (st.id && t - (st.t || 0) > .02) { st.old = st.id; st.t = t; } st.id = id; }
    const mk = (d, al) => { const h = HEADS[d[0]], f = d[1] ? -1 : 1; return { h, fl: f, yaw: Math.max(-.42, Math.min(.42, y * f - h.yaw)), al }; };
    const q = st.old ? ez((t - st.t) / .12) : 1; if (q >= 1 || q < 0) st.old = null;
    return st.old ? [mk(st.old, Math.min(1, 2.4 - 2.4 * q)), mk(id, Math.min(1, 2 * q))] : [mk(id, 1)];
  }
  // ---------- Vẽ một khung hình ----------
  function draw(name, m, k, p, t, px, frame, glow) {
    if (!gl || !MOVES[name]) return null;
    V = []; split = 0; headP0 = null;
    const f = MOVES[name](m, k, p, t) || {}; const d = DIR[name] || [0, 0]; m.Yaw += d[0] * 1.5; m.Pitch += d[1] + (d[2] || 0) * k; if (m.aim) m.aim();
    const z = (f.z || 1) * .93, F = [z * (frame.sx || 1), z * (f.sy || 1) * (frame.sy || 1), f.x || 0, (f.jump || 0) + (frame.jump || 0)];
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const n = V.length / 9, heads = headP0 ? pick(m, t) : [], HV = heads.flatMap(q => headQuad(q.h, q.fl)); if (!headP0) split = n;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V.concat(HV)), gl.STREAM_DRAW);
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 36, 8); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 36, 16); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 36, 20);
    const use = q => { gl.useProgram(q.p); gl.uniform1i(q.u.uT, 2); gl.uniform1i(q.u.uN, 3); if (q.u.uD) gl.uniform1i(q.u.uD, 4); gl.uniform4f(q.u.uF, ...F); gl.uniform1f(q.u.uTime, t); };
    use(partP); gl.drawArrays(gl.TRIANGLES, 0, split);
    if (heads.length) {
      use(headP); const u = headP.u; FACE.forEach(x => gl.uniform1f(u['u' + x], m[x])); gl.uniform1f(u.uGlow, glow); gl.uniform1f(u.uLod, Math.log2(Math.max(1, HS / 2 * 2000 / (headP0.sc * z * px))));
      heads.forEach(({ h, fl, yaw, al }, i) => {
        const A = ATLAS['h' + h.id], q = HS / 2, ox = A[0] - h.box[0] * HS, oy = A[1] - h.box[1] * HS;      // không gian đầu -> điểm ảnh trong tranh khớp
        gl.uniform4f(u.uUV, q / AW, q / AH, ox / AW, oy / AH); gl.uniform4f(u.uBox, (A[0] + 1) / AW, (A[1] + 1) / AH, (A[0] + A[2] - 1) / AW, (A[1] + A[3] - 1) / AH);
        gl.uniform4f(u.uNM, q / 2 / NW, q / 2 / NH, (ox / 2 + 640) / NW, oy / 2 / NH); gl.uniform4f(u.uDM, q / 4 / DW, q / 4 / DH, (ox / 4 + 304) / DW, oy / 4 / DH);
        gl.uniform4f(u.uDB, (A[0] / 4 + 305) / DW, (A[1] / 4 + 1) / DH, ((A[0] + A[2]) / 4 + 303) / DW, ((A[1] + A[3]) / 4 - 1) / DH);
        gl.uniform4f(u.uE1, ...h.e1); gl.uniform4f(u.uE2, ...h.e2); gl.uniform4f(u.uEh, ...h.eh); gl.uniform4f(u.uMo, ...h.mo); gl.uniform4f(u.uEar1, ...h.ear1); gl.uniform4f(u.uEar2, ...h.ear2); gl.uniform4f(u.uFc, ...h.fc);
        gl.uniform1f(u.uFl, fl); gl.uniform1f(u.uAl, al); gl.uniform1f(u.uYaw, yaw); gl.uniform1f(u.uLookX, m.LookX * fl); gl.uniform1f(u.uMouth, m.Mouth * h.jaw);
        gl.drawArrays(gl.TRIANGLES, n + i * 6, 6);
      });
    }
    if (n > split) { use(partP); gl.drawArrays(gl.TRIANGLES, split, n - split); }
    for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
    gl.disable(gl.BLEND);
    return { x: f.x || 0, jump: F[3], air: f.air, hx: ((headAt[0] - 822) * F[0] + F[2]) / 2000 + .5, hy: .93 - (15 + (GY - headAt[1]) * F[1] + F[3]) / 2000 };
  }
  return { init, draw, MOVES, PERIOD, LOW_FIRST, CYCLE, ATLAS, SIZE: { NW, NH, DW, DH } };
})();
