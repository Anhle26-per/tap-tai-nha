// Kiểm thử huấn luyện viên giọng nói bằng bộ đọc và đồng hồ giả: node tools/test_coach.js
const fs = require('fs'), path = require('path');
const C = require('../app/coach.js');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('LỖI:', m); } };

global.window = {};
eval(fs.readFileSync(path.join(__dirname, '../app/data.js'), 'utf8'));
const D = window.APP_DATA;
const INFO = {};
Object.entries(D.media).forEach(([k, m]) => { INFO[k] = { slug: m.slug, cue: m.cue, mistakes: m.mistakes, pattern: D.catalog[k].pattern, bodyweight: !(D.catalog[k].requires || []).some(x => /dumbbell|barbell/.test(x)) }; });
Object.entries(D.demos.items).forEach(([k, m]) => { INFO[k] = { slug: m.slug, cue: m.cue, mistakes: m.mistakes, bodyweight: true }; });

const VI = { name: 'Linh', lang: 'vi-VN', localService: true, voiceURI: 'linh' };
/* opts: voices, prefs, data, sick: 'noevents' (kiểu Safari cũ: không báo gì sau cancel) | 'dead' (không đọc được) | 'stuck' (không báo kết thúc) */
function lab(o = {}) {
  let t = 1e6, id = 0; const timers = new Map();
  const add = (f, ms, rep) => { timers.set(++id, { f, at: t + Math.max(ms, 1), rep }); return id; };
  const L = { log: [], overlaps: 0, ended: 0, cancels: 0, states: [], beeps: [] };
  let now = null, lastCancel = -1e9;
  const synth = {
    speaking: false, pending: false,
    getVoices: () => L.voices, addEventListener: (_, f) => { L.voicesChanged = f; },
    speak(u) {
      if (now) L.overlaps++;
      const dur = 220 + u.text.split(/\s+/).length * (o.perWord || 230) / u.rate, mute = o.sick === 'dead' || (o.sick === 'noevents' && t - lastCancel < 500);
      now = u; synth.speaking = o.sick !== 'dead'; synth.pending = o.sick === 'dead';
      const e = { t: t - 1e6, text: u.text, voice: u.voice, rate: u.rate, end: null, cut: false };
      L.log.push(e); u.e = e;
      if (o.sick === 'dead') return;
      if (!mute) add(() => { if (now === u && u.onstart) u.onstart(); }, 30);
      add(() => { if (now !== u) return; now = null; synth.speaking = o.sick === 'stuck'; e.end = t - 1e6; if (!mute && o.sick !== 'stuck' && u.onend) u.onend(); }, 30 + dur);
    },
    cancel() { L.cancels++; lastCancel = t; if (now) { now.e.cut = true; now.e.end = t - 1e6; const u = now; now = null; if (u.onerror) add(() => u.onerror({ error: 'interrupted' }), 5); } synth.speaking = synth.pending = false; },
  };
  L.voices = o.voices || [VI]; L.synth = synth;
  L.prefs = Object.assign({ on: true, level: 'mid', rate: 'normal', pace: 'mid' }, o.prefs);
  const mem = o.mem || {};
  L.c = C.create({ prefs: () => L.prefs, info: x => Object.assign({}, INFO[x], o.info), pose: x => D.yoga.poses[x], data: o.data, dataEn: o.dataEn, onChange() {} }, {
    synth: o.noSynth ? null : synth, Utterance: function (text) { this.text = text; }, now: () => t, random: o.random || (() => .3),
    setTimeout: (f, ms) => add(f, ms), clearTimeout: k => timers.delete(k), setInterval: (f, ms) => add(f, ms, ms), clearInterval: k => timers.delete(k),
    storage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = v; } },
  });
  L.run = ms => { const end = t + ms; for (;;) { let k = null; timers.forEach((x, i) => { if (x.at <= end && (k === null || x.at < timers.get(k).at)) k = i; }); if (k === null) break; const x = timers.get(k); t = Math.max(t, x.at); if (x.rep) x.at = t + x.rep; else timers.delete(k); x.f(); } t = end; };
  L.at = () => t - 1e6; L.said = () => L.log.map(x => x.text); L.full = () => L.log.filter(x => !x.cut).map(x => x.text);
  if (!o.locked) L.c.unlock();
  // Đếm giúp một hiệp
  L.guide = (g, ms = 200000) => { L.end = null; L.g = L.c.guide(Object.assign({ onState: s => L.states.push(s), onBeep: k => L.beeps.push(k), onEnd: w => { L.end = w; } }, g)); L.run(ms); return L; };
  // Đồng hồ chuỗi: gọi giống tickInterval trong app.js
  L.seq = (plan, so = {}, until = Infinity) => {
    L.c.seqStart(so);
    plan.forEach((ph, i) => { if (L.at() > until) return; ph.t0 = L.at(); L.c.seqStep(ph, plan[i + 1]); for (let e = 0; e < ph.secs * 1000; e += 100) { L.c.seqTick(ph.secs - e / 1000); L.run(100); } });
    if (until === Infinity) { L.c.seqDone(); L.c.seqStop(); L.run(9000); }
    return L;
  };
  L.rest = (r, extra = 3) => { L.c.restStart(r); for (let e = 0; e < (r.secs + extra) * 1000; e += 250) { L.c.restTick(r.secs - e / 1000); L.run(250); } return L; };
  return L;
}
const NUM = Array.from({ length: 60 }, (_, i) => C.num(i + 1));
const counts = list => list.filter(x => NUM.includes(x));
const upTo = k => NUM.slice(0, k);
const has = (list, re) => list.some(x => re.test(x));
const HYPE = /cố lên|cố thêm|nhanh|mạnh|quyết tâm|tuyệt vời|máu lửa|!/i;

// ---------- Số thành chữ ----------
ok(C.num(5) === 'năm' && C.num(15) === 'mười lăm' && C.num(21) === 'hai mươi mốt' && C.num(105) === 'một trăm lẻ năm' && C.num(30) === 'ba mươi', 'đọc số');
ok(C.clean('Giữ 30–40 giây (kéo gót) → 45° 35s 💪') === 'Giữ 30 đến 40 giây, kéo gót, 45 độ 35 giây', 'bỏ ký hiệu: ' + C.clean('Giữ 30–40 giây (kéo gót) → 45° 35s 💪'));

// ---------- Đếm giúp một hiệp, mọi mức nói và mọi nhịp ----------
for (const lv of ['low', 'mid', 'high']) for (const pace of ['slow', 'mid', 'fast']) for (const perWord of [170, 230, 300, 400]) {
  const L = lab({ prefs: { level: lv, pace }, perWord }).guide({ name: 'Goblet squat', reps: 12, set: 2, sets: 3, weighted: true });
  const tag = `${lv}/${pace}/${perWord}`, c = counts(L.full());
  ok(L.overlaps === 0, `chồng câu ${tag}`);
  ok(c.join() === ['ba', 'hai', 'một', ...upTo(12)].join(), `đếm sai ${tag}: ${c.join(' ')}`);
  ok(L.end === 'done' && L.states.some(s => s.phase === 'done' && s.n === 12), `kết thúc ${tag}`);
  const at = L.log.filter(x => NUM.includes(x.text)).slice(3).map(x => x.t), gap = at.slice(1).map((x, i) => x - at[i]), want = { slow: 5200, mid: 4000, fast: 3000 }[pace];
  ok(gap.every(g => Math.abs(g - want) <= 200), `lệch nhịp ${tag}: ${gap.join(' ')}`);
}
const talk = lv => lab({ prefs: { level: lv } }).guide({ name: 'Goblet squat', reps: 12, set: 1, sets: 3, weighted: true }).said().join(' ').length;
ok(talk('low') < talk('mid') && talk('mid') < talk('high'), 'mức Ít, Vừa, Nhiều phải khác nhau');
{
  const low = lab({ prefs: { level: 'low' } }).guide({ name: 'Hít đất', reps: 10 }).said();
  ok(!has(low, /^(Hạ|Đẩy)$/) && !has(low, /Còn ba|Lần cuối/), 'mức Ít chỉ đếm');
  const mid = lab().guide({ name: 'Hít đất', reps: 10 }).said();
  ok(has(mid, /^Hạ$/) && has(mid, /^Đẩy$/) && mid.indexOf('Hạ') < mid.indexOf('Đẩy'), 'hít đất: hạ rồi đẩy');
  ok(has(mid, /ba lần/i) && has(mid, /Lần cuối|Một lần nữa/), 'động viên ba lần cuối');
  ok(!has(mid, /(^| )tạ( |\.|$)/), 'bài tay không thì không nhắc hạ tạ');
  const cur = lab().guide({ name: 'Cuốn tạ đòn', reps: 8, weighted: true }).said();
  ok(cur.indexOf('Cuốn') >= 0 && cur.indexOf('Cuốn') < cur.indexOf('Hạ') && has(cur, /Hạ tạ/), 'cuốn tay: cuốn rồi hạ, cuối hiệp hạ tạ');
  const two = lab().guide({ name: 'Chèo tạ 1 tay', reps: 8, perSide: true, weighted: true }, 300000);
  ok(counts(two.full()).join() === ['ba', 'hai', 'một', ...upTo(8), 'ba', 'hai', 'một', ...upTo(8)].join() && two.said().filter(x => /đổi bên/i.test(x)).length === 1, 'bài một bên: đủ hai bên, nhắc đổi bên một lần');
  const alt = lab().guide({ name: 'Dead bug', reps: 8, perSide: true });
  ok(counts(alt.full()).length === 11 && has(alt.said(), /đủ hai bên/), 'bài xen kẽ trái phải: đếm một lượt');
  const open = lab().guide({ name: 'Hít đất', reps: 0 }, 60000);
  ok(open.end === null && counts(open.said()).length >= 12 && !has(open.said(), /ba lần|lần cuối/i), 'làm tới khi gần hết sức thì không báo ba lần cuối');
  const few = lab().guide({ name: 'Hít đất', reps: 1 }); ok(few.end === 'done' && counts(few.full()).length === 4, 'hiệp một lần');
  const sore = lab({ info: { gentle: true }, prefs: { level: 'high' } }).guide({ name: 'Goblet squat', reps: 12 }).said();
  ok(has(sore, /đau thì dừng/i) && !has(sore, /Còn ba lần|Ba lần nữa/), 'chạm chỗ đang đau thì nói nhẹ');
}

// ---------- Im khi dừng, ẩn, tắt ----------
for (const [what, act] of [['dừng', L => L.g.stop()], ['ẩn app', L => L.c.setHidden(true)], ['tắt giọng', L => { L.prefs.on = false; L.c.hush(); }]]) for (const at of [500, 9300, 15000, 21111, 33000]) {
  const L = lab({ prefs: { level: 'high' } }).guide({ name: 'Goblet squat', reps: 12 }, at);
  act(L); const k = L.log.length;
  ok(!L.synth.speaking, `${what}: phải im ngay`);
  L.run(60000);
  ok(L.log.length === k, `${what} ở ${at} ms mà còn nói: ${L.said().slice(k).join(' | ')}`);
  if (what === 'ẩn app') ok(L.end === 'hidden', 'ẩn app thì dừng đếm');
}
{
  const L = lab({ prefs: { on: false } }).guide({ name: 'Hít đất', reps: 10 });
  L.rest({ secs: 60, name: 'Hít đất', set: 2, sets: 3 }); L.seq([{ kind: 'prep', secs: 5, name: 'Plank' }, { kind: 'work', secs: 30, name: 'Plank' }]);
  L.c.toggleRead('Plank'); L.c.cheerDone(); L.c.tempoStart({ name: 'Hít đất', reps: 10 }); L.c.tempoTick(0); L.run(9000);
  ok(L.log.length === 0 && L.end === 'done' && L.beeps.filter(x => x === 'down').length === 10, 'tắt giọng: hoàn toàn im, vẫn đếm bằng bíp');
  const M = lab({ locked: true }); M.c.say('Xin chào'); M.run(5000); ok(!M.log.length, 'chưa chạm gì thì không tự nói');
}

// ---------- Giọng ----------
{
  const en = [{ name: 'Samantha', lang: 'en-US', localService: true, voiceURI: 'en' }];
  const L = lab({ voices: en }).guide({ name: 'Hít đất', reps: 5 });
  ok(!L.log.length && L.c.status() === 'novoice' && L.beeps.length > 5 && L.end === 'done', 'không có giọng Việt thì không đọc bằng giọng khác');
  L.voices = en.concat(VI); L.voicesChanged(); ok(L.c.status() === 'ok', 'giọng tới trễ qua voiceschanged');
  const late = lab({ voices: [] }); late.voices = [VI]; late.run(1500); ok(late.c.status() === 'ok', 'Safari không báo voiceschanged thì tự hỏi lại');
  const mem = {}, many = [{ name: 'Online', lang: 'vi-VN', localService: false, voiceURI: 'on' }, VI, { name: 'Linh (Enhanced)', lang: 'vi_VN', localService: true, voiceURI: 'enh' }];
  const V = lab({ voices: many, mem }); ok(V.c.voices()[0].id === 'enh' && V.c.voices()[0].on, 'ưu tiên giọng trên máy, bản nâng cao');
  V.c.setVoice('linh'); ok(mem[C.VOICE_KEY] === 'linh' && lab({ voices: many, mem }).c.voices().find(v => v.on).id === 'linh', 'nhớ giọng đã chọn theo máy');
  ok(lab({ noSynth: true }).guide({ name: 'Hít đất', reps: 3 }).end === 'done', 'máy không có bộ đọc vẫn chạy');
  ok(lab().guide({ name: 'Hít đất', reps: 3 }).log.every(x => x.voice === VI), 'luôn gắn giọng Việt');
}
// Máy trở chứng: không báo sự kiện, không báo kết thúc, không đọc được
{
  const a = lab({ sick: 'noevents', prefs: { level: 'high' } }).guide({ name: 'Goblet squat', reps: 12 });
  ok(a.overlaps === 0 && counts(a.said()).length === 15, 'Safari không báo sự kiện sau cancel vẫn đếm đủ');
  const b = lab({ sick: 'stuck' }).guide({ name: 'Goblet squat', reps: 8 });
  ok(counts(b.said()).length === 11, 'không báo kết thúc vẫn đếm đủ');
  const d = lab({ sick: 'dead' }).guide({ name: 'Goblet squat', reps: 12 });
  ok(d.end === 'done' && d.c.status() === 'fail' && d.beeps.filter(x => x === 'down').length >= 8, 'giọng hỏng thì quay về tiếng bíp');
}

// ---------- Nghỉ giữa hiệp ----------
for (const lv of ['low', 'mid', 'high']) for (const secs of [20, 45, 60, 90, 120]) {
  const L = lab({ prefs: { level: lv } }).rest({ secs, name: 'Goblet squat', set: 2, sets: 3 }), s = L.said(), f = L.full();
  ok(L.overlaps === 0 && has(s, /Nghỉ/) && has(s, /hiệp hai/i), `nghỉ ${lv}/${secs}: thời gian và hiệp kế`);
  ok(has(f, /mười giây/i), `nghỉ ${lv}/${secs}: báo còn 10 giây`);
  ok(f.slice(-4).join() === ['ba', 'hai', 'một', f[f.length - 1]].join() && /hiệp|Bắt đầu/i.test(f[f.length - 1]), `nghỉ ${lv}/${secs}: 3-2-1 vào hiệp: ${f.slice(-4)}`);
  const g = L.full().length && L.log.filter(x => x.text === 'ba').pop(); ok(Math.abs(g.t - (secs - 3) * 1000) <= 400, `nghỉ ${lv}/${secs}: đếm đúng giây`);
}
{
  const L = lab(); L.c.restStart({ secs: 30, name: 'Hít đất', set: 2, sets: 3 }); L.run(1000); L.c.restStop(); const k = L.log.length; ok(!L.synth.speaking, 'bỏ qua nghỉ thì im'); L.run(40000); ok(L.log.length === k, 'bỏ qua nghỉ rồi không nói nữa');
}

// ---------- Nhịp 3-2-1 ----------
{
  const go = (name, reps, lv) => { const L = lab({ prefs: { level: lv || 'mid' } }), w = L.c.tempoStart({ name, reps }); for (let s = -3; s < reps * 6 + 2; s++) { L.c.tempoTick(s); L.run(1000); } return Object.assign(L, { w }); };
  const a = go('Hít đất', 8), s = a.said();
  ok(a.overlaps === 0 && s.slice(0, 3).join() === 'ba,hai,một' && /^Hạ chậm/.test(s[3]), 'nhịp: đếm vào rồi hạ chậm');
  ok(upTo(8).every(x => s.some(t => t.toLowerCase().startsWith(x))) && has(s, /Đủ rồi/) && has(s, /thở ra/), 'nhịp: đếm số lần, nhắc thở, báo đủ');
  ok(has(s, /Lần cuối|Một lần nữa/), 'nhịp: động viên gần cuối');
  const b = go('Cuốn tạ đòn', 6); ok(b.w.low === 'Hạ' && b.w.high === 'Cuốn' && /^Cuốn/.test(b.said()[3]), 'nhịp cuốn tay: cuốn trước, hạ chậm sau');
  ok(!has(go('Hít đất', 6, 'low').said(), /Hạ|Giữ/), 'nhịp mức Ít chỉ đếm');
}

// ---------- Đồng hồ chuỗi ----------
const circuit = () => ['Bật nhảy', 'Squat nhảy', 'Leo núi', 'nâng cao đùi', 'Burpee'].flatMap((x, i, l) => [{ kind: i ? 'rest' : 'prep', secs: i ? 20 : 10, name: x }, { kind: 'work', secs: 40, name: x }]);
for (const lv of ['low', 'mid', 'high']) for (const perWord of [170, 230, 300, 400]) {
  const L = lab({ prefs: { level: lv }, perWord }).seq(circuit()), s = L.said();
  ok(L.overlaps === 0, `chuỗi chồng câu ${lv}`);
  ok(counts(L.full()).join() === Array(10).fill('ba,hai,một').join(), `chuỗi ${lv}/${perWord}: đếm ngược đủ 10 chặng: ${counts(L.full()).length}`);
  ok(s.filter(x => /nửa chặng|được nửa/i.test(x)).length === 5 && s.filter(x => /mười giây/i.test(x)).length === 5, `chuỗi ${lv}: nửa chặng và 10 giây cuối`);
  ok(['Bật nhảy', 'xì quát nhảy', 'Leo núi', 'bơ pi'].every(x => s.some(t => t.includes(x))), `chuỗi ${lv}: báo tên động tác`);
}
{
  const L = lab().seq([{ kind: 'prep', secs: 5, name: 'Plank nghiêng (bên trái)', meta: 'Lượt 1/2' }, { kind: 'work', secs: 30, name: 'Plank nghiêng · Bên trái' }, { kind: 'rest', secs: 5, name: 'Plank nghiêng (bên phải)', meta: 'Đổi bên' }, { kind: 'work', secs: 30, name: 'Plank nghiêng · Bên phải' }]);
  ok(L.said().filter(x => /đổi bên/i.test(x)).length === 1, 'giữ một bên: nhắc đổi bên');
  const G = lab().seq([{ kind: 'prep', secs: 5, name: 'Đùi trước (kéo gót về mông)' }, { kind: 'work', secs: 35, name: 'Đùi trước (kéo gót về mông)' }], { calm: true });
  ok(has(G.said(), /đổi bên/i) && has(G.said(), /giãn cơ/), 'giãn cơ: đổi chân giữa chừng');
  const Q = lab().seq(circuit(), {}, 12000); Q.c.seqStop(); const k = Q.log.length; Q.run(30000); ok(Q.log.length === k && !Q.synth.speaking, 'kết thúc sớm thì im');
}

// ---------- Yoga ----------
const flow = Object.entries(D.yoga.poses).slice(0, 14).flatMap(([k, p], i) => {
  const mk = (kind, secs, x = {}) => Object.assign({ kind, secs, name: k, pose: k, cue: p.cue }, x);
  const w = mk('work', i % 4 === 3 ? 8 : 40, { no: i + 1 });
  return [i ? mk('rest', 5) : mk('prep', 8), w].concat(p.per_side ? [mk('rest', 5, { swap: true }), mk('work', 40, { no: i + 2 })] : []);
});
for (const lv of ['low', 'mid', 'high']) {
  const L = lab({ prefs: { level: lv } }).seq(flow.map(x => Object.assign({}, x)), { yoga: true }), s = L.said();
  ok(L.overlaps === 0, `yoga chồng câu ${lv}`);
  ok(!counts(s).length && !s.some(x => HYPE.test(x)), `yoga ${lv}: không đếm dồn, không hô hào: ${s.filter(x => HYPE.test(x) || NUM.includes(x)).join(' | ')}`);
  ok(L.log.every(x => x.rate < .95), `yoga ${lv}: đọc chậm`);
  const talk2 = L.log.reduce((t, x) => t + (x.end - x.t), 0) / L.at();
  ok(talk2 < .5, `yoga ${lv}: phải có khoảng lặng (${Math.round(talk2 * 100)}% nói)`);
  if (lv !== 'low') ok(has(s, /thở ra|hít/i) && has(s, /rời tư thế/), `yoga ${lv}: nhắc thở, ra thế`);
}

// ---------- Nghe hướng dẫn ----------
{
  const L = lab(); ok(L.c.toggleRead('Hít đất') === true && L.c.reading() === 'Hít đất', 'bắt đầu đọc'); L.run(1500);
  ok(L.c.toggleRead('Hít đất') === false && !L.synth.speaking && L.c.reading() === null, 'bấm lại thì dừng'); const k = L.log.length; L.run(20000); ok(L.log.length === k, 'dừng rồi thì im');
  L.c.toggleRead('Hít đất'); L.run(60000); ok(L.c.reading() === null && has(L.said().slice(k), /võng/) && L.log.every(x => x.end - x.t < 14000), 'đọc hết cách làm và lỗi, từng câu ngắn');
  L.c.toggleRead('Chó úp mặt', true); L.run(3000); L.c.restStart({ secs: 30, name: 'Hít đất', set: 2, sets: 3 }); ok(L.c.reading() === null, 'đồng hồ chạy thì thôi đọc');
}

// ---------- Thiếu lời riêng và có lời riêng ----------
Object.keys(INFO).forEach(k => { const m = lab().c.move(k); if (!m.setup || !m.breath || /undefined/.test(JSON.stringify([m.setup, m.cues, m.fix]))) ok(false, 'thiếu lời dự phòng: ' + k); });
{
  const data = { moves: { 'hit-dat': { kind: 'reps', setup: 'Chống tay rộng hơn vai.', cues: ['Đẩy sàn ra xa', 'Người như tấm ván'], fix: 'Đừng để võng lưng.', breath: 'Hạ hít vào.', down: 'Xuống', up: 'Đẩy' } }, poses: {}, lines: { lastRep: ['Cái cuối, hạ tạ sau nhé.', 'Cái cuối đây.'], ready: ['Sẵn sàng {name}'], setDone: ['Đặt tạ xuống nhé.', 'Xong, nghỉ nào.'] } };
  const s = lab({ data }).guide({ name: 'Hít đất', reps: 10 }).said();
  ok(has(s, /Đẩy sàn ra xa/) && has(s, /^Xuống$/) && has(s, /Cái cuối đây/) && has(s, /Xong, nghỉ nào/) && !has(s, /\{|(^| )tạ( |\.|$)/), 'dùng lời riêng, bỏ câu không hợp: ' + s.join(' | '));
  const E = lab({ data: {} }); E.c.cheerDone(); E.run(6000); ok(E.log.length === 1, 'dữ liệu lời rỗng vẫn chạy');
}
// Lời thật nếu đã có
const cf = path.join(__dirname, '../app/coach_data.js');
if (fs.existsSync(cf)) eval(fs.readFileSync(cf, 'utf8'));
const real = window.COACH_DATA || {};
let checked = 0;
Object.keys(INFO).forEach(k => { for (const lv of ['mid', 'high']) { const L = lab({ data: real, prefs: { level: lv } }).guide({ name: k, reps: 12, perSide: !!(D.catalog[k] || {}).per_side, weighted: !INFO[k].bodyweight }, 400000); checked++; const want = counts(L.said()).length; if (L.overlaps || L.end !== 'done' || (want !== 15 && want !== 30) || has(L.said(), /undefined|\{|null/)) ok(false, `hiệp ${k} ${lv}: ${want} số`); } });
ok(checked > 300, 'chạy mọi động tác');
if (Object.keys(real.moves || {}).length) {
  const R = (k, x) => lab({ data: real, ...x });
  // Mọi đồng hồ với lời thật, thử nhiều cách bốc câu
  for (const lv of ['mid', 'high']) for (let q = 0; q < 9; q++) {
    const random = () => q / 9, prefs = { level: lv };
    const a = R(0, { prefs, random }).rest({ secs: 60, name: 'Bulgarian split squat (ôm tạ)', set: 2, sets: 3, reps: 12 }), b = R(0, { prefs, random }).rest({ secs: 90, next: 'Goblet squat', done: true });
    const c = R(0, { prefs, random }).seq(circuit()), d = R(0, { prefs, random }).seq([{ kind: 'prep', secs: 5, name: 'Plank' }, { kind: 'work', secs: 45, name: 'Plank' }]);
    const y = R(0, { prefs, random }).seq(flow.map(x => Object.assign({}, x)), { yoga: true });
    [a, b, c, d, y].forEach((L, i) => ok(!L.overlaps && !has(L.said(), /undefined|null|\{|\(|squat|plank|crunch|lunge|burpee/i), `lời thật ${lv}/${q}/${i}: ${L.said().filter(x => /undefined|null|\{|\(|squat|plank|crunch|lunge|burpee/i.test(x)).join(' | ')}`));
    ok(has(a.said(), /sáu mươi giây/) && has(a.said(), /hiệp hai/i) && counts(a.full()).length === 3 && has(a.full(), /mười giây|sắp hết giờ/i), `lời thật nghỉ ${lv}/${q}: ${a.said().join(' | ')}`);
    ok(has(b.said(), /xì quát ôm tạ/), 'lời thật: nói tên bài kế');
    ok(counts(c.full()).length === 30, `lời thật chuỗi ${lv}/${q} đếm đủ`);
    ok(!has(d.said().filter(x => !/nhịp thở/.test(x)), /nhịp/i), 'bài giữ yên không nói giữ nhịp: ' + d.said().join(' | '));
    ok(!counts(y.said()).length && !y.said().some(x => HYPE.test(x)), 'yoga lời thật không hô hào: ' + y.said().filter(x => HYPE.test(x)).join(' | '));
    ok(y.log.reduce((t, x) => t + (x.end - x.t), 0) / y.at() < .55, 'yoga lời thật vẫn có khoảng lặng');
  }
  // em bé, bồ câu, rắn hổ mang có ở cả hai bảng: giãn cơ tra moves, yoga tra poses
  const inf = Object.keys(INFO).find(k => INFO[k].slug === 'em-be'), yo = Object.keys(D.yoga.poses).find(k => D.yoga.poses[k].slug === 'em-be');
  ok(R().c.move(inf).setup === real.moves['em-be'].setup && R().c.pose(yo).setup === real.poses['em-be'].setup, 'tra đúng bảng theo ngữ cảnh');
  ok(R().c.pose(yo, 'Lời đã chỉnh cho người đau gối. Kê chăn.').setup === 'Lời đã chỉnh cho người đau gối.', 'tư thế đã chỉnh thì theo lời đã chỉnh');
  ['leo-nui', 'chay-nang-goi', 'buoc-nang-goi', 'buoc-chan-sang-ngang', 'dap-xe-tren-khong', 'da-chan-luan-phien', 'xach-ta-di-bo'].forEach(sl => {
    const k = Object.keys(INFO).find(x => INFO[x].slug === sl), L = R().guide({ name: k, reps: 20, perSide: !!(D.catalog[k] || {}).per_side });
    ok(counts(L.said()).length === 23 && L.states.every(x => !x.word) && !has(L.said(), /^(Hạ|Đẩy|Nâng|Kéo)$/), `${sl}: đếm đều, không hô nhịp`);
  });
  ['russian-twist', 'plank-cham-vai', 'dead-bug', 'bird-dog', 'renegade-row'].forEach(sl => { const k = Object.keys(INFO).find(x => INFO[x].slug === sl), L = R().guide({ name: k, reps: 10, perSide: true }); ok(counts(L.said()).length === 13 && !L.states.some(x => x.phase === 'swap'), `${sl}: đếm liền mạch`); });
  // Còn bên kia thì không báo sắp nghỉ
  for (let q = 0; q < 9; q++) { const L = R(0, { random: () => q / 9 }).guide({ name: 'Chèo tạ 1 tay', reps: 8, perSide: true, weighted: true }), at = L.states.findIndex(x => x.phase === 'swap'); ok(at > 0 && !has(L.said().slice(0, L.said().findIndex(x => real.lines.swap.includes(x))), /nghỉ|phào/i), 'bên đầu không báo nghỉ'); }
}

// ---------- Tiếng Anh ----------
const ef = path.join(__dirname, '../app/coach_data_en.js');
if (fs.existsSync(ef)) eval(fs.readFileSync(ef, 'utf8'));
{
  const en = window.COACH_DATA_EN || {}, US = { name: 'Samantha', lang: 'en-US', localService: true, voiceURI: 'sam' }, JOKE = { name: 'Zarvox', lang: 'en-US', localService: true, voiceURI: 'zar', default: true };
  const VIET = /[À-ỹĐđ]/, NUMEN = Array.from({ length: 60 }, (_, i) => C.numEn(i + 1)), cnt = l => l.filter(x => NUMEN.includes(x));
  const lab2 = (x = {}) => lab({ voices: [VI, JOKE, US], data: real, dataEn: en, ...x, prefs: { lang: 'en', ...x.prefs } });
  const pure = (L, tag) => ok(!L.overlaps && L.log.length && !L.said().some(t => VIET.test(t) || /undefined|null|\{|next move/.test(t)) && L.log.every(x => x.voice.voiceURI === 'sam'), `tiếng Anh ${tag}: ${L.said().filter(t => VIET.test(t) || /undefined|null|\{|next move/.test(t)).join(' | ') || L.log.length}`);
  Object.entries(D.demos.alias).forEach(([a, k]) => { INFO[a] = INFO[k]; });       // getInfo() trong app.js cũng tra tên tắt
  ok(C.numEn(21) === 'twenty one' && C.numEn(105) === 'one hundred five' && C.numEn(40) === 'forty', 'đọc số tiếng Anh');
  Object.keys(INFO).forEach(k => {
    const vi = lab({ data: real }).c.move(k), m = lab2().c.move(k);
    ok(m.kind === vi.kind && m.see.join() === vi.see.join() && (m.kind !== 'reps' || (m.down && m.up)) && !VIET.test([m.name, m.setup, m.fix, m.breath, m.down, m.up, ...m.cues].join(' ')), 'tiếng Anh đi cùng nhịp với bản Việt: ' + k);
    const o = { name: k, reps: 8, perSide: !!(D.catalog[k] || {}).per_side, weighted: !INFO[k].bodyweight, set: 2, sets: 3 };
    const L = lab2({ prefs: { level: 'high' } }).guide(o); pure(L, k); ok(L.end === 'done' && cnt(L.said()).length >= 11, 'tiếng Anh đếm đủ: ' + k);
    ok(L.states.every(x => !x.word || vi.see.includes(x.word)), 'chữ trên màn hình vẫn tiếng Việt: ' + k);
    const R1 = lab2(); R1.c.toggleRead(k); R1.run(90000); pure(R1, 'đọc hướng dẫn ' + k); ok(R1.c.reading() === null, 'đọc xong: ' + k);
  });
  Object.keys(D.yoga.poses).forEach(k => { const L = lab2(); L.c.toggleRead(k, true); L.run(120000); pure(L, 'yoga ' + k); if (D.yoga.poses[k].caution) ok(has(L.said(), /^Skip this if/), 'lưu ý sức khỏe tiếng Anh: ' + k); });
  for (const lv of ['low', 'mid', 'high']) for (let q = 0; q < 9; q++) {
    const x = { prefs: { level: lv }, random: () => q / 9 }, tag = `${lv}/${q}`;
    const a = lab2(x).rest({ secs: 60, name: 'Hít đất', set: 2, sets: 3, reps: 12 }); pure(a, 'nghỉ ' + tag); ok(cnt(a.full()).length === 3 && has(a.said(), /sixty seconds/), 'nghỉ tiếng Anh ' + a.said().join(' | '));
    const b = lab2(x).rest({ secs: 120, next: 'Goblet squat', done: true }); pure(b, 'bài kế ' + tag); ok(has(b.said(), /Goblet squat/) && has(b.said(), /two minutes/) && has(b.said(), /Exercise done/), 'bài kế: ' + b.said().join(' | '));
    pure(lab2(x).rest({ secs: 45, round: 2, rounds: 3 }), 'vòng kế ' + tag);
    const c = lab2(x).seq(circuit()); pure(c, 'chuỗi ' + tag); pure(lab2(x).seq([{ kind: 'prep', secs: 5, name: 'Plank' }, { kind: 'work', secs: 45, name: 'Plank' }]), 'plank ' + tag);
    const y = lab2(x).seq(flow.map(p => Object.assign({}, p)), { yoga: true }); pure(y, 'yoga ' + tag); ok(!y.said().some(t => /!/.test(t)), 'yoga tiếng Anh không hô hào ' + tag);
    const t = lab2(x), w = t.c.tempoStart({ name: 'Hít đất', reps: 6 }); for (let s = -3; s < 40; s++) { t.c.tempoTick(s); t.run(1000); } pure(t, 'nhịp 3-2-1 ' + tag); ok(w.low === 'Hạ' && w.high === 'Đẩy', 'chữ nhịp trên màn hình giữ tiếng Việt');
  }
  const only = lab2({ voices: [VI] }); ok(only.c.status() === 'novoice', 'không có giọng Anh thì không đọc bằng giọng Việt'); only.prefs.lang = 'vi'; only.c.setLang(); ok(only.c.status() === 'ok', 'đổi lại tiếng Việt là có giọng');
  const mem = {}, sw = lab2({ mem, voices: [VI, US, { name: 'Daniel', lang: 'en_GB', localService: true, voiceURI: 'dan' }] });
  ok(sw.c.voices().map(v => v.label).join() === 'Samantha (Mỹ),Daniel (Anh)', 'tên giọng Anh: ' + sw.c.voices().map(v => v.label).join());
  sw.c.setVoice('dan'); ok(sw.c.voices().find(v => v.on).id === 'dan' && Object.keys(mem).join() === C.VOICE_KEY_EN, 'giọng Anh lưu riêng');
  sw.prefs.lang = 'vi'; sw.c.setLang(); ok(sw.c.voices().find(v => v.on).id === 'linh', 'sang tiếng Việt về giọng Việt');
  ok(lab2({ data: real, dataEn: undefined }).guide({ name: 'Hít đất', reps: 5 }).said().every(t => !VIET.test(t)), 'thiếu tệp lời Anh vẫn không lẫn tiếng Việt');
}

console.log(`${n} kiểm tra, ${bad} lỗi${Object.keys(real.moves || {}).length ? '' : ' (chưa có lời riêng, dùng lời dự phòng)'}`);
process.exit(bad ? 1 : 0);
