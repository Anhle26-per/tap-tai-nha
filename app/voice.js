/* Giọng thu sẵn: phát các câu đã thu (tệp trong audio/), khớp với nhịp của video.
 * Mốc từng câu và nhịp từng video nằm ở voice_data.js (sinh bằng tools/voice/pack.py). Giọng tạo bằng VieNeu-TTS v3 Turbo, giấy phép Apache-2.0.
 *
 * Gồm 3 phần:
 *   - synth: đóng vai speechSynthesis cho coach.js. Nhận câu chữ, tìm tiếng đã thu rồi phát; câu ghép thì nối từ các đoạn đã thu.
 *   - drive: chỉnh tốc độ video để nửa nhịp dài đúng bằng câu hô. Video chạy theo giọng, giọng không bị méo.
 *   - follow: mở xem một động tác thì giới thiệu, hô nhịp, đếm và nhắc kỹ thuật theo đúng chuyển động trong video.
 */
(root => {
  'use strict';

  const words = t => String(t || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
  const STEP = (h, c) => Math.imul(h ^ c, 16777619) >>> 0, SEED = 2166136261;
  const feed = (h, s) => { for (let i = 0; i < s.length; i++) h = STEP(h, s.charCodeAt(i)); return h; };
  const voiceHash = t => feed(SEED, words(t).join(' ')).toString(36);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const fileOf = src => { const m = /video\/((?:exercises|yoga)\/(?:f\/)?[\w-]+\.mp4)/.exec(src || ''); return m ? m[1] : ''; };

  /* env: { data, lang() -> vi|en, who() -> m|f, ctx() -> AudioContext đã mở bằng thao tác chạm, base, fetch, busy() } */
  function create(env) {
    const DATA = env.data, base = env.base || 'audio/';
    const lang = () => (env.lang() === 'en' ? 'en' : 'vi'), who = () => (env.who() === 'f' ? 'f' : 'm');
    const packs = l => DATA.packs[l || lang()] || {};

    // ===================== Tìm tiếng cho một câu =====================
    const index = {};
    function indexOf(l) {
      if (index[l]) return index[l];
      const m = new Map(), set = (h, v) => { if (h && !m.has(h)) m.set(h, v); };
      // Câu dùng chung đứng trước để số đếm luôn lấy từ một tệp
      Object.entries(packs(l)).sort((a, b) => (b[0][0] === 'c') - (a[0][0] === 'c')).forEach(([p, d]) => {
        d.h.forEach((h, i) => set(h, [p, i]));
        const at = d.k.indexOf('name');
        (d.n || []).forEach(h => set(h, [p, at]));
      });
      return (index[l] = m);
    }
    const byKey = (pack, key, l) => { const d = packs(l)[pack], i = d ? d.k.indexOf(key) : -1; return i < 0 ? null : [pack, i]; };
    /* Trả { clips, cover }: cover là phần chữ tìm được (1 = đủ cả câu). '@gói/khóa' trỏ thẳng tới một tiếng. */
    const memo = new Map();
    function resolve(text) {
      const l = lang(), id = `${l}|${text}`;
      if (memo.has(id)) return memo.get(id);
      let out;
      if (text[0] === '@') { const c = byKey(...text.slice(1).split('/')); out = { clips: c ? [c] : [], cover: c ? 1 : 0 }; }
      else {
        const w = words(text), m = indexOf(l), clips = [];
        let i = 0, hit = 0;
        while (i < w.length) {
          let h = SEED, best = null, end = i;
          for (let j = i; j < w.length && j < i + 44; j++) { h = feed(h, (j > i ? ' ' : '') + w[j]); const c = m.get(h.toString(36)); if (c) { best = c; end = j + 1; } }
          if (best) { clips.push(best); hit += end - i; i = end; } else i++;
        }
        out = { clips, cover: w.length ? hit / w.length : 0 };
      }
      if (memo.size > 600) memo.clear();
      memo.set(id, out);
      return out;
    }
    const usable = r => r.clips.length > 0 && r.cover >= .7;
    const span = ([p, i]) => { const d = packs()[p][who()]; return [d[i * 2], d[i * 2 + 1]]; };
    const JOIN = 70;                                                   // nghỉ giữa hai đoạn ghép (ms)
    const msOf = clips => clips.reduce((s, c) => s + span(c)[1] + JOIN, -JOIN);
    const ms = text => { const r = resolve(text); return usable(r) ? msOf(r.clips) : 0; };

    // ===================== Tải và phát =====================
    const raw = new Map(), ready = new Map();                           // tệp đã tải; tệp đã giải mã (giữ ít cho nhẹ máy)
    const url = (p, l = lang(), s = who()) => `${base}${l}/${s}/${p}.m4a`;
    function fetchRaw(u) {
      if (!raw.has(u)) raw.set(u, (env.fetch || root.fetch.bind(root))(u).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(e => { raw.delete(u); throw e; }));
      return raw.get(u);
    }
    function load(p) {
      const u = url(p), ctx = env.ctx();
      if (!ctx) return Promise.reject(new Error('no-ctx'));
      if (ready.has(u)) { const x = ready.get(u); ready.delete(u); ready.set(u, x); return x; }
      const x = fetchRaw(u).then(b => new Promise((ok, no) => { const q = ctx.decodeAudioData(b.slice(0), ok, no); if (q && q.catch) q.catch(no); })).catch(e => { ready.delete(u); throw e; });
      ready.set(u, x);
      if (ready.size > 12) ready.delete(ready.keys().next().value);
      return x;
    }
    const preload = list => list.filter(Boolean).forEach(p => { fetchRaw(url(p)).catch(() => {}); });
    const within = (p, t) => new Promise((ok, no) => { const k = setTimeout(() => no(new Error('slow')), t); p.then(v => { clearTimeout(k); ok(v); }, e => { clearTimeout(k); no(e); }); });

    // iPhone gạt nút im lặng thì Web Audio câm; báo cho máy biết đây là tiếng cần nghe
    let calm = 0;
    function session(on) {
      const s = root.navigator && root.navigator.audioSession;
      if (!s) return;
      clearTimeout(calm);
      if (!on && env.keepSession && env.keepSession()) return;         // nhạc nền còn đang phát
      try { if (on) s.type = 'playback'; else calm = setTimeout(() => { if (env.keepSession && env.keepSession()) return; try { s.type = 'auto'; } catch (e) { /* bỏ qua */ } }, 8000); } catch (e) { /* bỏ qua */ }
    }
    /* Phát ngay các tiếng đã tải xong. Trả { stop(), ms } */
    async function play(clips, alive = () => true) {
      const ctx = env.ctx();
      const bufs = await within(Promise.all(clips.map(c => load(c[0]))), 3000);
      if (!alive()) return null;
      if (ctx.state !== 'running' && ctx.resume) { try { ctx.resume(); } catch (e) { /* bỏ qua */ } }
      session(true);
      const gain = ctx.createGain();
      gain.connect(ctx.destination);
      let t = ctx.currentTime + .02;
      const t0 = t, nodes = clips.map((c, i) => {
        const [s, d] = span(c), n = ctx.createBufferSource();
        n.buffer = bufs[i]; n.connect(gain);
        n.start(t, Math.max(0, s / 1000 - .03), d / 1000 + .07);
        t += (d + JOIN) / 1000;
        return n;
      });
      const total = (t - t0) * 1000 - JOIN;
      if (env.onVoice) env.onVoice(total);                              // nhạc nền nhỏ lại
      setTimeout(() => { gain.disconnect(); session(false); }, total + 300);
      return { ms: total, stop() {
        try { gain.gain.setValueAtTime(1, ctx.currentTime); gain.gain.linearRampToValueAtTime(0, ctx.currentTime + .05); nodes.forEach(n => n.stop(ctx.currentTime + .06)); } catch (e) { /* đã dứt */ }
      } };
    }

    // ===================== Đóng vai speechSynthesis cho coach.js =====================
    let turn = 0, now = null, tapped = null, tapNo = 0;
    const hushTap = () => { tapNo++; if (tapped) { tapped.stop(); tapped = null; } };
    const synth = {
      speaking: false, pending: false,
      getVoices: () => [{ voiceURI: 'thu-san', name: 'Giọng thu sẵn', lang: lang() === 'en' ? 'en-US' : 'vi-VN', localService: true, default: true }],
      speak(u) {
        const my = ++turn, r = resolve(u.text);
        const end = why => { if (my !== turn) return; synth.speaking = false; now = null; const f = why ? u.onerror : u.onend; if (f) f({}); };
        hushTap();
        synth.speaking = true;
        if (!usable(r)) { setTimeout(end, 0); return; }
        setTimeout(() => { if (my === turn && u.onstart) u.onstart({}); }, 0);
        play(r.clips, () => my === turn).then(h => { if (h) { now = h; setTimeout(end, h.ms + 30); } }, () => end());
      },
      cancel() { turn++; synth.speaking = false; if (now) { now.stop(); now = null; } },
    };
    // Tiếng hô theo nhịp: chỉ phát khi huấn luyện viên đang im. Trả độ dài (ms), 0 nếu bỏ qua.
    function tap(ref) {
      const list = [].concat(ref).map(resolve).filter(usable).flatMap(r => r.clips);
      if (!list.length || synth.speaking || (env.busy && env.busy())) return 0;
      hushTap();
      const my = tapNo;
      if (env.trace) env.trace(ref);                                   // để kiểm thử
      play(list, () => my === tapNo && !synth.speaking).then(h => { if (h) tapped = h; }, () => {});
      return msOf(list);
    }

    // ===================== Nhịp của video =====================
    const beatsOf = src => DATA.beats[fileOf(src)] || null;
    const flipOf = src => { const f = fileOf(src); return DATA.flip.includes(f.replace(/^\w+\//, '').replace('.mp4', '')); };
    // Độ dài tự nhiên (giây) của nửa nhịp 'a' (chiều đi), 'b' (chiều về) hoặc 'cycle' (cả nhịp)
    function natural(src, which) {
      const b = beatsOf(src);
      if (!b) return which === 'cycle' ? 3 : 1.5;
      if (which === 'cycle') return b[b.length - 1] / ((b.length - 1) / 2);
      const k = (which === 'a') === flipOf(src) ? 1 : 0;
      return b[k + 1] - b[k];
    }
    /* Chỉnh tốc độ để video đi hết nửa nhịp `which` đúng trong ms. Lệch pha thì nhảy về đầu nửa nhịp đó. */
    function drive(v, which, dur) {
      const src = v && (v.currentSrc || v.src), b = beatsOf(src);
      if (!b || v.readyState < 1 || v.paused) return 0;
      const D = v.duration > 0 && isFinite(v.duration) ? v.duration : b[b.length - 1], t = v.currentTime, seg = [];
      if (which === 'cycle') { v.playbackRate = clamp(natural(src, 'cycle') * 1000 / dur, .3, 2); return v.playbackRate; }
      for (let i = (which === 'a') === flipOf(src) ? 1 : 0; i < b.length - 1; i += 2) seg.push([b[i], b[i + 1]]);
      const all = seg.concat(seg.map(([s, e]) => [s + D, e + D]));
      const [s, e] = all.find(([s0, e0]) => e0 > t + .25 * (e0 - s0));
      let go = e - t;
      if (go > 1.6 * (e - s)) { v.currentTime = s % D; go = e - s; }
      v.playbackRate = clamp(go * 1000 / dur, .25, 2.2);
      return v.playbackRate;
    }
    // Động tác lặp nhanh (bật nhảy, leo núi): video quay chậm hơn người tập thật nên cho chạy nhanh lên
    const loopSecs = src => clamp(natural(src, 'cycle') / 1.7, 1.3, 2.4);
    const relax = v => { if (v) v.playbackRate = 1; };

    // ===================== Hô theo video khi mở xem một động tác =====================
    /* o: { video, slug, pose (yoga), level 0..2, onChange(on) }. Trả { stop() }. */
    let live = null;
    function follow(o) {
      if (live) live.stop();
      const pack = `${o.pose ? 'y' : 'm'}-${o.slug}`, P = packs()[pack];
      if (!P || !env.ctx()) return null;
      const v = o.video, src = v ? v.currentSrc || v.src : '', kind = o.pose ? 'yoga' : DATA.kind[pack] || 'reps', lv = o.level;
      const at = k => (P.k.includes(k) ? `@${pack}/${k}` : ''), len = k => (k ? ms(k) : 0), num = n => `@c-num/n${n}`;
      let on = true, wake = null, timer = 0;
      const STOP = {};
      const wait = t => new Promise((ok, no) => { if (!on) { no(STOP); return; } wake = no; timer = setTimeout(ok, Math.max(0, t)); });
      // Video bị bấm dừng thì giọng cũng chờ
      const hold = async () => { while (v && v.isConnected && v.paused && v.currentTime > 0) await wait(200); };
      const go = async (which, t) => { await hold(); if (v) drive(v, which, t); };
      const say = async k => { if (k) { const d = tap(k); await wait((d || 0) + 260); } };
      // Chờ video về đầu nhịp rồi mới hô; còn xa thì chạy nhanh cho khỏi im lâu
      async function align() {
        if (!v || v.paused || !v.duration || !beatsOf(src)) return;
        const rest = (v.duration - v.currentTime) % v.duration;
        v.playbackRate = rest > 1.2 ? 1.6 : 1;
        await wait(rest * 1000 / v.playbackRate - 60);
      }
      async function script() {
        await within(Promise.all([load(pack), load('c-num')]), 6000);
        if (v && v.readyState < 2) await Promise.race([new Promise(ok => v.addEventListener('playing', ok, { once: true })), wait(2500)]);
        await say(at('name'));
        if (lv) await say(at('setup'));
        await align();
        if (kind === 'reps') await reps(); else if (kind === 'loop') await loops(); else await breathe();
      }
      async function reps() {
        const two = flipOf(src) ? ['b', 'a'] : ['a', 'b'], total = 10;
        const cues = lv ? { 4: at('c0'), 7: at('c1'), 9: lv > 1 ? at('fix') : '' } : {};
        for (let n = 1; n <= total; n++) {
          const cue = cues[n], nn = len(num(n)) + 180, least = two.map(k => Math.max(900, natural(src, k) * 1000));
          if (cue) {
            const full = Math.max(least[0] + least[1], len(cue) + nn + 250), a = full * least[0] / (least[0] + least[1]);
            const t0 = Date.now(), d = (await go(two[0], a), tap(cue));
            await wait(a); await go(two[1], full - a);
            await wait(d + 160 - (Date.now() - t0)); tap(num(n));
            await wait(full - (Date.now() - t0));
          } else {
            const c = two.map(k => (lv ? at(k) : '')), A = Math.max(least[0], len(c[0]) + 140), B = Math.max(least[1], len(c[1]) + nn + 90);
            await go(two[0], A); tap(c[0]); await wait(A);
            await go(two[1], B); const d = tap(c[1]);
            await wait(Math.max(d + 90, d ? 0 : B * .4)); tap(num(n));
            await wait(B - Math.max(d + 90, d ? 0 : B * .4));
          }
        }
      }
      async function loops() {
        const T = loopSecs(src) * 1000;
        for (let n = 1; n <= 16; n++) {
          const cue = lv && (n === 5 ? at('c0') : (n === 11 ? at('c1') : ''));
          if (cue) await say(cue);
          await go('cycle', T); tap(num(n)); await wait(T);
        }
      }
      // Giữ tư thế: hít vào, thở ra và đếm từng giây. Yoga thì video đi theo hơi thở, dáng giữ yên thì video chạy tự nhiên.
      async function breathe() {
        const yoga = kind === 'yoga', outFirst = yoga && DATA.outFirst.includes(o.slug);
        if (!yoga) await say('@c-num/hold');
        const cues = lv ? { 2: at('c0'), 4: at('c1') } : {};
        for (let n = 1; n <= 6; n++) {
          for (const half of ['a', 'b']) {
            const inhale = (half === 'a') !== outFirst, k = yoga ? clamp(Math.round(natural(src, half) * 1.3), 4, 6) : 4;
            if (yoga) await go(half, k * 1000); else await hold();
            for (let i = 1; i <= k; i++) { tap(i === 1 ? `@c-num/${inhale ? 'in' : 'out'}` : num(i)); await wait(1000); }
          }
          if (cues[n]) { relax(v); await say(cues[n]); if (yoga) await align(); }
        }
        if (yoga && lv) await say(at('exit'));
      }
      const end = () => { if (!on) return; on = false; clearTimeout(timer); if (wake) wake(STOP); if (live === api) live = null; hushTap(); relax(v); if (o.onChange) o.onChange(false); };
      const api = { stop: end, slug: o.slug };
      live = api;
      script().then(end, e => { if (e !== STOP && o.onFail) o.onFail(e); end(); });
      if (o.onChange) o.onChange(true);
      return api;
    }

    return {
      synth, resolve, ms, knows: t => resolve(t).cover === 1, usable: t => usable(resolve(t)), tap, hushTap, preload, load, url,
      beatsOf, flipOf, natural, drive, relax, follow, following: () => live, stopFollow: () => { if (live) live.stop(); },
      // Độ dài tự nhiên (giây) của hai nửa nhịp, theo video đúng bản nam hoặc nữ
      sizes: slug => { const s = `video/exercises/${who() === 'f' ? 'f/' : ''}${slug}.mp4`; return ['a', 'b'].map(k => Math.max(.9, natural(s, k))); },
      urls: () => Object.keys(packs()).map(p => url(p)),
      loopSecs: slug => loopSecs(`video/exercises/${who() === 'f' ? 'f/' : ''}${slug}.mp4`),
      has: (pack, key) => !!byKey(pack, key), kindOf: slug => DATA.kind[`m-${slug}`] || 'reps', outFirst: slug => DATA.outFirst.includes(slug),
    };
  }

  const API = { create, voiceHash, fileOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.VOICE = API;
})(typeof window !== 'undefined' ? window : globalThis);
