/* Nhạc nền: êm cho yoga và giãn cơ, sôi động hoặc nhẹ nhàng cho lúc tập. Tệp ở audio/music/, tạo bằng tools/music/pack.py.
 * Nhạc của HoliznaCC0 (freemusicarchive.org), giấy phép CC0 1.0.
 *
 * Hai thẻ <audio> thay nhau phát để nối bài này sang bài kia cho êm, đi qua Web Audio để chỉnh được âm lượng trên iPhone
 * (iPhone không cho đổi audio.volume). Huấn luyện viên nói câu nào thì duck() hạ nhạc xuống đúng câu đó.
 */
(root => {
  'use strict';

  const LISTS = { calm: ['calm-1', 'calm-2', 'calm-3', 'calm-4'], drive: ['drive-1', 'drive-2', 'drive-3', 'drive-4'], soft: ['soft-1', 'soft-2', 'soft-3', 'soft-4'] };
  const VOL = { low: .13, mid: .25, high: .45 };                       // giọng thu sẵn khoảng -20 LUFS, nhạc -18 LUFS: mức vừa thì nhạc nhỏ hơn giọng chừng 10 dB
  const ALONE = 1.6;                                                   // tắt huấn luyện viên thì nhạc to hơn một chút
  const DUCK = .5, CROSS = { calm: 6, drive: 2.5, soft: 3 };

  /* env: { ctx() -> AudioContext, prefs() -> { calm, train, style, vol }, coach() -> huấn luyện viên đang bật?, base, fetch, audio() tạo thẻ <audio>, onChange() } */
  function create(env) {
    const base = env.base || 'audio/music/', later = (f, t) => setTimeout(f, t);
    let out = null, duckNode = null, decks = [], cur = -1;             // cur: thẻ đang phát chính
    let kind = '', list = '', order = [], at = 0, token = 0, held = false, hidden = false, trial = false, quiet = 0;
    const changed = () => { if (env.onChange) env.onChange(); };
    const allowed = k => trial || (k === 'calm' ? !!env.prefs().calm : !!env.prefs().train);
    const level = () => (VOL[env.prefs().vol] || VOL.mid) * (env.coach() ? 1 : ALONE);
    const ramp = (p, to, secs) => { const c = env.ctx(), t = c.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(to, t + Math.max(.02, secs)); };

    // ===================== Tải =====================
    const files = new Map();                                           // tên bản -> Promise<đường dẫn blob>; giữ 3 bản gần nhất
    function file(name) {
      if (files.has(name)) { const x = files.get(name); files.delete(name); files.set(name, x); return x; }
      // Tải trọn tệp rồi mới phát: thẻ <audio> tự tải thì xin từng đoạn (206), service worker không lưu được để nghe lúc mất mạng
      const x = (env.fetch || root.fetch.bind(root))(`${base}${name}.m4a`).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(b.type ? b : new Blob([b], { type: 'audio/mp4' })));
      files.set(name, x);
      x.catch(() => files.delete(name));
      if (files.size > 3) { const old = [...files.keys()].find(k => k !== name && !decks.some(d => d.name === k)); if (old) { files.get(old).then(u => URL.revokeObjectURL(u), () => {}); files.delete(old); } }
      return x;
    }

    // ===================== Hai thẻ phát =====================
    /* Gọi trong thao tác chạm: iPhone chỉ cho phát tiếng với thẻ đã từng play() lúc người dùng chạm màn hình */
    function unlock() {
      const c = env.ctx();
      if (!c || decks.length) return;
      out = c.createGain(); duckNode = c.createGain(); out.gain.value = 0;
      duckNode.connect(out); out.connect(c.destination);
      decks = [0, 1].map(i => {
        const el = env.audio ? env.audio() : new Audio(), g = c.createGain();
        el.preload = 'auto'; el.playsInline = true;
        g.gain.value = 0;
        c.createMediaElementSource(el).connect(g); g.connect(duckNode);
        el.addEventListener('timeupdate', () => near(i));
        el.addEventListener('ended', () => { if (i === cur && kind) go(1); });
        el.src = SILENT;
        const p = el.play(); if (p && p.catch) p.catch(() => {});
        return { el, g, name: '' };
      });
    }
    function near(i) {
      const d = decks[i];
      if (i !== cur || !kind || !d.name || d.leaving || !(d.el.duration > 20)) return;
      const left = d.el.duration - d.el.currentTime;
      if (left < 25) file(order[(at + 1) % order.length]).catch(() => {});
      if (left <= CROSS[list]) { d.leaving = true; go(1); }
    }
    function shuffle(names, last) {
      const a = names.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      if (a.length > 1 && a[0] === last) a.push(a.shift());
      return a;
    }
    async function go(step, fade = CROSS[list]) {
      const my = ++token, last = order[at];
      at += step;
      if (at >= order.length) { order = shuffle(LISTS[list], last); at = 0; }
      let url = null;
      for (let n = 0; n < order.length && !url; n++) {
        try { url = await file(order[at]); } catch (e) { at = (at + 1) % order.length; }
        if (my !== token) return;
      }
      if (!url) { const f = env.onFail; kind = ''; changed(); if (f) f(); return; }      // mất mạng và chưa lưu bản nào
      const old = cur, d = decks[cur = old === 0 ? 1 : 0];
      d.name = order[at]; d.leaving = false; clearTimeout(d.off);
      d.el.src = url;
      try { await d.el.play(); } catch (e) { if (my === token && e && e.name === 'NotAllowedError') { kind = ''; changed(); } return; }
      if (my !== token) return;
      if (held || hidden) { d.el.pause(); }
      ramp(d.g.gain, 1, old < 0 || !decks[old].name ? .05 : fade);
      if (old >= 0) leave(decks[old], fade);
      changed();
    }
    function leave(d, fade) {
      if (!d.name) return;
      ramp(d.g.gain, 0, fade);
      clearTimeout(d.off);
      d.off = later(() => { d.el.pause(); d.name = ''; }, fade * 1000 + 80);
    }

    // ===================== Điều khiển =====================
    const wantList = k => (k === 'calm' ? 'calm' : (LISTS[env.prefs().style] && env.prefs().style !== 'calm' ? env.prefs().style : 'drive'));
    /* k: 'calm' (yoga, giãn cơ) | 'train'. Đang phát đúng loại thì để yên. */
    function play(k, o = {}) {
      if (trial && !o.trial) { trial = false; }
      if (o.trial) trial = true;
      if (!env.ctx() || !allowed(k)) { if (kind && kind !== k) stop(1.5); return false; }
      unlock();
      clearTimeout(quiet);
      held = false;
      const l = wantList(k), same = kind && list === l;
      kind = k;
      session(true);
      ramp(out.gain, level(), same ? .6 : (kind === 'calm' ? 3 : 1.2));
      if (same) { if (cur >= 0 && decks[cur].name && !hidden) decks[cur].el.play().catch(() => {}); changed(); return true; }
      list = l; order = shuffle(LISTS[l], ''); at = 0;
      go(0);
      changed();
      return true;
    }
    function stop(fade = 2.5) {
      trial = false;
      if (!kind) return;
      kind = ''; list = ''; held = false; token++;
      decks.forEach(d => leave(d, fade));
      cur = -1;
      later(() => { if (!kind) session(false); }, fade * 1000 + 200);
      changed();
    }
    // Tạm dừng cùng đồng hồ tập hoặc khi rời app; bấm tiếp thì phát lại đúng chỗ
    function halt() { ramp(out.gain, 0, .4); clearTimeout(quiet); quiet = later(() => { if (held || hidden) decks.forEach(d => d.el.pause()); }, 450); }
    function wake() { clearTimeout(quiet); if (kind && !held && !hidden) { decks.forEach((d, i) => { if (i === cur && d.name) d.el.play().catch(() => {}); }); ramp(out.gain, level(), 1); } }
    const hold = on => { if (!kind || held === !!on) return; held = !!on; if (held) halt(); else wake(); changed(); };
    const setHidden = on => { if (hidden === !!on) return; hidden = !!on; if (!kind) return; if (hidden) halt(); else wake(); };
    const next = () => { if (kind) go(1, 1.2); };
    // Đổi cài đặt giữa chừng
    function apply() {
      if (!kind) return;
      if (!allowed(kind)) { stop(.8); return; }
      if (wantList(kind) !== list) { play(kind, { trial }); return; }
      if (!held && !hidden) ramp(out.gain, level(), .3);
    }
    // Huấn luyện viên nói trong ms: hạ nhạc nhanh, trả lại từ từ. Tiếng đếm ngắn thì không hạ, khỏi nhấp nhô.
    let until = 0, up = 0;
    function duck(ms) {
      if (!kind || ms < 700) return;
      const end = Date.now() + ms;
      if (end <= until) return;
      until = end;
      ramp(duckNode.gain, DUCK, .15);
      clearTimeout(up);
      up = later(() => ramp(duckNode.gain, 1, .9), ms + 120);
    }
    // iPhone gạt nút im lặng vẫn nghe được
    function session(on) { const s = root.navigator && root.navigator.audioSession; if (s) try { s.type = on ? 'playback' : 'auto'; } catch (e) { /* bỏ qua */ } }

    return {
      unlock, play, stop, hold, setHidden, next, apply, duck,
      playing: () => !!kind && !held, kind: () => kind, trial: () => trial, track: () => (kind && cur >= 0 ? decks[cur].name : ''),
      level: () => (out ? out.gain.value * duckNode.gain.value : 0), decks: () => decks,
    };
  }

  // 0,05 giây im lặng, chỉ để mở khóa thẻ phát
  const SILENT = (() => {
    const n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer), s = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); });
    s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true);
    b.fill(128, 44);
    return `data:audio/wav;base64,${btoa(String.fromCharCode(...b))}`;
  })();

  const API = { create, LISTS, VOL };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.MUSIC = API;
})(typeof window !== 'undefined' ? window : globalThis);
