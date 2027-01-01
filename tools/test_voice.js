// Kiểm thử giọng thu sẵn: node tools/test_voice.js
// 1) dữ liệu và tệp âm thanh đủ, đúng; 2) mọi câu huấn luyện viên nói ra đều có tiếng thu; 3) nhịp hô khớp nhịp video.
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
global.window = globalThis;
['voice_data.js', 'coach_data.js', 'coach_data_en.js', 'data.js'].forEach(f => { (0, eval)(fs.readFileSync(path.join(ROOT, 'app', f), 'utf8').replace(/^const /gm, 'var ')); });
const VOICE = require('../app/voice.js'), COACH = require('../app/coach.js');
const D = window.VOICE_DATA, read = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));
let n = 0, bad = 0; const fails = {};
const ok = (c, m, g = m) => { n++; if (!c) { bad++; fails[g] = (fails[g] || 0) + 1; if (fails[g] <= 6) console.log('LỖI', m); } };

// ---------- 1. Dữ liệu ----------
const CO = { vi: read('coach.json'), en: read('coach_en.json') }, files = new Set();
for (const lang of ['vi', 'en']) {
  for (const s of Object.keys(CO.vi.moves)) ok(D.packs[lang][`m-${s}`], `${lang} thiếu gói m-${s}`, 'thiếu gói');
  for (const s of Object.keys(CO.vi.poses)) ok(D.packs[lang][`y-${s}`], `${lang} thiếu gói y-${s}`, 'thiếu gói');
  for (const [p, d] of Object.entries(D.packs[lang])) {
    ok(d.k.length === d.h.length && d.m.length === d.k.length * 2 && d.f.length === d.k.length * 2, `${lang}/${p}: lệch số câu`, 'lệch');
    for (const w of ['m', 'f']) {
      let end = 0;
      for (let i = 0; i < d.k.length; i++) { const [s, len] = [d[w][i * 2], d[w][i * 2 + 1]]; ok(s >= end + 100 && len > 150 && len < 16000, `${lang}/${w}/${p}/${d.k[i]}: mốc lạ ${s} ${len}`, 'mốc'); end = s + len; }
      const f = path.join(ROOT, 'app/audio', lang, w, `${p}.m4a`); files.add(f);
      ok(fs.existsSync(f) && fs.statSync(f).size > end / 1000 * 1500, `${lang}/${w}/${p}: thiếu hoặc hỏng tệp`, 'tệp');
    }
    if (p.startsWith('m-') && !D.kind[p]) ok(d.k.includes('a') && d.k.includes('b'), `${lang}/${p}: thiếu câu hô`, 'câu hô');
  }
}
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
walk(path.join(ROOT, 'app/audio')).filter(f => !f.startsWith(path.join(ROOT, 'app/audio/music'))).forEach(f => ok(files.has(f), `tệp thừa ${f}`, 'thừa'));
const vids = walk(path.join(ROOT, 'app/video')).map(f => path.relative(path.join(ROOT, 'app/video'), f).replace(/\\/g, '/'));
vids.forEach(f => { const b = D.beats[f]; ok(b && b.length % 2 === 1 && b.every((x, i) => !i || x - b[i - 1] > .35) && b[b.length - 1] < 12, `nhịp ${f}: ${b}`, 'nhịp'); });
D.flip.forEach(s => ok(vids.includes(`exercises/${s}.mp4`), `flip lạ ${s}`));
D.outFirst.forEach(s => ok(CO.vi.poses[s], `outFirst lạ ${s}`));

// ---------- 2. Câu nào cũng có tiếng ----------
const cat = window.APP_DATA || {}, PL = read('media.json'), DM = read('demos.json'), Y = read('yoga.json');
const items = Object.assign({}, PL.items || PL, DM.items || DM);
const S = { lang: 'vi', level: 'high', pace: 'mid', who: 'm' };
const vox = VOICE.create({ data: D, lang: () => S.lang, who: () => S.who, ctx: () => null });
let clock = 0, jobs = [], jid = 0, spoken = [], dropped = [];
const env = {
  now: () => clock, random: Math.random, storage: null,
  setTimeout: (f, ms) => { jobs.push({ id: ++jid, at: clock + ms, f }); return jid; }, clearTimeout: i => { jobs = jobs.filter(j => j.id !== i); },
  setInterval: (f, ms) => { jobs.push({ id: ++jid, at: clock + ms, f, ms }); return jid; }, clearInterval: i => { jobs = jobs.filter(j => j.id !== i); },
  Utterance: function (t) { this.text = t; },
};
const run = ms => { const end = clock + ms; for (;;) { const j = jobs.filter(x => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!j) break; clock = Math.max(clock, j.at); if (j.ms) j.at += j.ms; else jobs = jobs.filter(x => x !== j); j.f(); } clock = end; };
let turn = 0, tapEnd = 0, taps = [], beats = [];
const synth = { speaking: false, pending: false, getVoices: vox.synth.getVoices,
  speak(u) { const my = ++turn; synth.speaking = true; spoken.push([clock, u.text]); u.onstart({}); env.setTimeout(() => { if (my === turn) { synth.speaking = false; u.onend({}); } }, vox.ms(u.text) || 1); }, cancel() { turn++; synth.speaking = false; } };
const rec = Object.assign({}, vox, { usable: t => { const r = vox.resolve(t).cover === 1; if (!r) dropped.push(t); return r; },
  tap: r => { const ms = vox.ms(r); if (!ms) dropped.push(r); if (synth.speaking) return 0; taps.push([clock, r, ms]); if (clock < tapEnd) ok(false, `hô đè nhau: ${r}`, 'đè'); tapEnd = clock + ms; return ms; } });
const hlv = COACH.create({ data: window.COACH_DATA, dataEn: window.COACH_DATA_EN, prefs: () => ({ on: true, level: S.level, rate: 'normal', pace: S.pace, lang: S.lang }),
  info: name => items[name] && { slug: items[name].slug, cue: items[name].cue, mistakes: items[name].mistakes, pattern: '', bodyweight: false },
  pose: name => Y.poses[name], onBeat: b => beats.push([clock, b.which, b.ms]) }, Object.assign({ synth, rec }, env));
hlv.unlock();
const check = where => { [...new Set(dropped)].forEach(t => ok(false, `${S.lang} ${where}: chưa thu "${t}"`, `${S.lang} ${where}`)); ok(spoken.length > 0, `${S.lang} ${where}: im lặng`); n += spoken.length + taps.length; hlv.hush(); run(600); dropped = []; spoken = []; taps = []; beats = []; tapEnd = 0; };
const seconds = (secs, tick) => { const t0 = clock; while (clock - t0 < secs * 1000) { tick(secs - (clock - t0) / 1000); run(100); } };

for (const lang of ['vi', 'en']) {
  S.lang = lang; hlv.setLang();
  // Lời riêng từng động tác
  for (const [name, m] of Object.entries(items)) { const c = CO[lang].moves[m.slug]; [c.setup, ...c.cues, c.fix, c.breath, hlv.move(name).name].forEach(t => ok(vox.resolve(t).cover === 1, `${lang} ${name}: chưa thu "${t}"`, `${lang} lời động tác`)); }
  for (const [name, p] of Object.entries(Y.poses)) { const c = CO[lang].poses[p.slug]; [c.setup, ...c.cues, c.breath, c.exit].forEach(t => ok(vox.resolve(t).cover === 1, `${lang} ${name}: chưa thu "${t}"`, `${lang} lời tư thế`)); }
  Object.entries(CO[lang].lines).forEach(([k, l]) => l.filter(t => !t.includes('{')).forEach(t => ok(vox.resolve(t).cover === 1, `${lang} lines.${k}: chưa thu "${t}"`, `${lang} lines`)));
  const names = Object.keys(items), some = names.filter((_, i) => i % 9 === 0);
  for (const level of ['low', 'mid', 'high']) {
    S.level = level;
    // Đếm trọn hiệp
    some.forEach((name, i) => { S.pace = ['slow', 'mid', 'fast'][i % 3]; S.who = i % 2 ? 'f' : 'm';
      const halves = []; let done = '';
      hlv.guide({ name, reps: [12, 8, 0, 20][i % 4], perSide: i % 5 === 0, set: i % 4 + 1, sets: 4, weighted: i % 2 === 0, onHalf: (w, ms) => halves.push([clock, w, ms]), onEnd: w => { done = w; } });
      run(i % 4 === 2 ? 60000 : 260000);
      if (i % 4 === 2) { ok(!done, 'đếm mở thì không tự dừng'); hlv.guide({ name, reps: 1 }); run(30000); }
      else ok(done === 'done', `${name}: hiệp không kết thúc`);
      halves.forEach(([t, w, ms], k) => { const nx = halves[k + 1]; if (nx && nx[0] - t < ms + 3000) ok(Math.abs(nx[0] - t - ms) < 130, `${name}: nửa nhịp lệch ${nx[0] - t} / ${ms}`, 'nửa nhịp'); });
      check('đếm hiệp'); });
    // Nghỉ, nhịp 3-2-1
    for (const secs of [45, 60, 75, 90, 120]) for (const o of [{ name: some[3], set: 2, sets: 4, reps: 12 }, { done: true, next: some[5] }, { round: 2, rounds: 3 }]) { hlv.restStart(Object.assign({ secs }, o)); seconds(secs + 1, hlv.restTick); hlv.restStop(); check('nghỉ'); }
    for (const name of some.slice(0, 6)) { hlv.tempoStart({ name, reps: 8 }); for (let s = -3; s < 54; s++) { hlv.tempoTick(s); run(1000); } hlv.tempoStop(); check('nhịp 3-2-1'); }
    // Chuỗi: circuit, giữ bên trái phải, giãn cơ, yoga
    const seq = (o, steps, where) => { hlv.seqStart(o); steps.forEach((s, i) => { hlv.seqStep(s, steps[i + 1]); seconds(s.secs, hlv.seqTick); }); hlv.seqDone(); run(6000); check(where); };
    some.slice(0, 8).forEach(name => seq({}, [{ kind: 'prep', secs: 10, name }, { kind: 'work', secs: 45, name }, { kind: 'rest', secs: 15, name: some[1] }], 'circuit'));
    seq({}, [{ kind: 'prep', secs: 5, name: 'Plank (bên trái)' }, { kind: 'work', secs: 40, name: 'Plank · Bên trái' }, { kind: 'rest', secs: 5, name: 'Plank (bên phải)', meta: 'Đổi bên' }, { kind: 'work', secs: 40, name: 'Plank · Bên phải' }], 'giữ hai bên');
    seq({}, [{ kind: 'prep', secs: 10, name: 'Bài 1' }, { kind: 'work', secs: 30, name: 'Bài 1' }], 'bài không tên');
    Object.keys(Y.poses).filter((_, i) => i % 7 === 0).forEach((pose, i) => seq({ yoga: true }, [{ kind: 'prep', secs: 8, name: pose, pose }, { kind: 'work', secs: 40, name: pose, pose, no: 1, breath: { in: 4, out: i % 2 ? 6 : 4 } }, { kind: 'rest', secs: 5, name: pose, pose, swap: true }, { kind: 'work', secs: 30, name: `${pose} · Bên phải`, pose, no: 2 }], 'yoga'));
    hlv.toggleRead(some[2]); run(60000); check('đọc hướng dẫn');
    hlv.test(); run(12000); hlv.sayOn(); run(3000); hlv.saySuperset(some[4]); run(4000); hlv.cheerDone(); run(9000); check('câu lẻ');
  }
}

// ---------- 3. Chỉnh tốc độ video ----------
S.lang = 'vi';
for (const f of vids.filter((_, i) => i % 5 === 0)) {
  const b = D.beats[f], v = { src: `x/video/${f}`, readyState: 4, paused: false, duration: b[b.length - 1], currentTime: 0, playbackRate: 1 };
  // Chạy 12 nửa nhịp, vòng lặp bị khựng ngẫu nhiên: cuối mỗi nửa nhịp video phải đứng đúng mốc
  for (let k = 0; k < 12; k++) { const w = k % 2 ? 'b' : 'a', ms = 1600 + (k * 370) % 1500, r = vox.drive(v, w, ms), i = (w === 'a') === vox.flipOf(v.src) ? 1 : 0;
    ok(r >= .25 && r <= 2.2, `${f}: tốc độ ${r}`, 'tốc độ'); v.currentTime = (v.currentTime + r * ms / 1000) % v.duration;
    const ends = []; for (let j = i; j < b.length - 1; j += 2) ends.push(b[j + 1] % v.duration);
    const off = Math.min(...ends.map(e => Math.min(Math.abs(e - v.currentTime), v.duration - Math.abs(e - v.currentTime))));
    ok(off < .12 || r === .25 || r === 2.2, `${f}: cuối nhịp ${w} lệch ${off.toFixed(2)} giây`, 'lệch nhịp');
    v.currentTime = (v.currentTime + (k % 3 ? 0 : .15)) % v.duration; } }
console.log(`${n} kiểm tra, ${bad} lỗi`); process.exit(bad ? 1 : 0);
