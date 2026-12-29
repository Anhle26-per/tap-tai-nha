/* Kiểm thử bộ tạo lịch Yoga (app/yoga.js) và nội dung data/yoga.json.
 * Chạy: node tools/test_yoga.js   (không cần gói npm, đọc thẳng data/yoga.json nên không cần build trước)
 * Chia việc cho vài luồng chạy song song để xong nhanh.
 * Xem thử một buổi: node tools/test_yoga.js --show '{"goal":"strength","minutes":30}'
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const ROOT = path.join(__dirname, '..');
const win = {};
new Function('window', fs.readFileSync(path.join(ROOT, 'app', 'yoga.js'), 'utf8'))(win);
const Y = win.Yoga;
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'yoga.json'), 'utf8'));
const P = D.poses;

if (process.argv[2] === '--show') {
  const raw = JSON.parse(process.argv[3] || '{}'), d = Y.quickSession(raw, D);
  console.log(`${d.title} · ${d.minutes} phút · tư thế chính: ${d.peak}`);
  d.blocks.forEach(b => { console.log(`\n${b.title} (${b.minutes} phút) · ${b.text}`); b.steps.forEach(s => console.log(`  ${s.kind === 'rest' ? '…' : '•'} ${String(s.secs).padStart(3)}s ${s.kind === 'rest' ? s.meta : s.name}`)); });
  process.exit(0);
}

// Luồng chính chỉ chia việc và gom kết quả; mỗi luồng con chạy một nhóm phần kiểm, không phần nào bị bỏ
const JOBS = 5;                                                          // 0..3: quét tổ hợp, 4: các phần còn lại
if (isMainThread) {
  const t0 = Date.now(), total = { checks: 0, fails: 0, days: 0, done: 0 }, queue = Array.from({ length: JOBS }, (_, i) => i);
  const next = () => {
    if (!queue.length) return;
    const w = new Worker(__filename, { workerData: queue.shift() });
    w.on('message', r => { ['checks', 'fails', 'days'].forEach(k => { total[k] += r[k]; }); total.done++; r.lines.forEach(l => console.log(l)); });
    w.on('error', e => { total.fails++; console.log('LỖI luồng kiểm:', e); });
    w.on('exit', () => { next(); if (--running === 0) finish(); });
    running++;
  };
  let running = 0;
  const finish = () => {
    if (total.done !== JOBS) { total.fails++; console.log(`LỖI: chỉ ${total.done}/${JOBS} phần chạy xong`); }
    console.log(`${total.checks} kiểm tra trên ${total.days} buổi tập, ${total.fails} lỗi (${((Date.now() - t0) / 1000).toFixed(1)} giây)`);
    process.exitCode = total.fails ? 1 : 0;
  };
  for (let i = 0; i < Math.max(1, Math.min(JOBS, Math.floor(os.cpus().length / 2))); i++) next();
  return;
}
const JOB = workerData, lines = [];
const report = () => { seen.forEach((n, g) => lines.push(`  ${g}: ${n} lỗi`)); parentPort.postMessage({ checks, fails, days, lines }); };
let checks = 0, fails = 0, days = 0;
const seen = new Map();
const ok = (cond, group, msg) => {
  checks++;
  if (cond) return;
  fails++;
  const n = (seen.get(group) || 0) + 1; seen.set(group, n);
  if (n <= 3) lines.push(`LỖI [${group}] ${typeof msg === 'function' ? msg() : msg}`);
};
const LIMITS = ['knee', 'lower_back', 'shoulder', 'wrist', 'neck'], PROPS = ['mat', 'block', 'strap', 'bolster', 'chair'];
const LEVELS = ['beginner', 'novice', 'intermediate', 'advanced'], GOALS = ['flexibility', 'strength', 'relax', 'back_care'], MINS = [15, 20, 30, 45, 60];
const POS = ['stand', 'prone', 'kneel', 'seated', 'supine'];
const PARTS = ['breath', 'warmup', 'flow', 'peak', 'cooldown'];
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };

// ===================== 1. Nội dung 72 tư thế =====================
const names = Object.keys(P);
ok(names.length === 72, 'data', `có ${names.length} tư thế`);
ok(new Set(names.map(n => P[n].slug)).size === 72, 'data', 'slug trùng');
if (JOB === 4) for (const n of names) {
  const x = P[n], bad = m => `${n}: ${m}`;
  ['cue', 'breath_cue', 'mistakes'].forEach(k => ok(typeof x[k] === 'string' && x[k].length >= 20 && /[.]$/.test(x[k]), 'data', bad(`thiếu ${k}`)));
  ok(x.cue.length <= 200 && x.breath_cue.length <= 70 && x.mistakes.length <= 110, 'data', bad('chữ quá dài'));
  ok(x.mistakes.startsWith('Tránh '), 'data', bad('mistakes phải bắt đầu bằng Tránh'));
  ok(!/[—–;]|undefined/.test(x.cue + x.breath_cue + x.mistakes + x.prop_cue), 'data', bad('dấu lạ'));
  ok(Array.isArray(x.muscles) && x.muscles.length >= 1, 'data', bad('thiếu muscles'));
  ok(x.props.length ? x.prop_cue.length > 20 : x.prop_cue === '', 'data', bad('prop_cue'));
  x.props.slice(1).forEach(p => ok(x.prop_alt && x.prop_alt[p], 'data', bad(`thiếu prop_alt.${p}`)));
  (x.needs || []).forEach(p => ok(x.props.includes(p) && D.propSwaps[p], 'data', bad('needs')));
  ok([1, 2, 3, 4].includes(x.level) && x.secs >= 10 && x.secs <= 180 && POS.includes(x.position), 'data', bad('level/secs/position'));
  ok(x.stress.every(s => LIMITS.includes(s)) && x.props.every(p => PROPS.includes(p)), 'data', bad('mã lạ'));
  ok(['active', 'passive', 'dynamic', 'move', 'rest'].includes(x.hold) && x.areas.length, 'data', bad('hold/areas'));
  [...(x.prep || []), ...(x.counter || [])].forEach(k => ok(P[k], 'data', bad(`${k} không có thật`)));
  if (x.peak || x.peak_soft) ok(x.counter && x.counter.length, 'data', bad('thiếu counter'));
  if (x.inversion && x.level > 1) ok(x.strict_level && /huyết áp/.test(x.caution || '') && x.stress.includes('neck') && x.stress.includes('shoulder'), 'data', bad('lộn ngược phải có strict_level, caution, stress cổ và vai'));
  if (x.pos_text === 'Chống tay' && x.level >= 3) ok(x.stress.includes('wrist') && x.stress.includes('shoulder'), 'data', bad('chống tay phải khai cổ tay và vai'));
  if (x.level >= 3) ok(x.easier && P[x.easier].level < x.level, 'data', bad('tư thế khó phải có bản dễ hơn'));
  if (x.level === 4) ok(x.peak && x.prep.length, 'data', bad('mức 4 phải có bước chuẩn bị'));
  let cur = x.easier, hop = 0;                                           // gợi ý dễ hơn không được khó hơn, không đi vòng
  ok(cur === null || (P[cur] && P[cur].level <= x.level), 'data', bad('easier'));
  while (cur && hop < 9) { cur = P[cur].easier; hop++; }
  ok(hop < 9, 'data', bad('easier đi vòng'));
}
GOALS.forEach(g => { ok(D.themes[g].length === 6, 'data', `${g}: chủ đề`); D.themes[g].forEach(t => ok(t.peaks.every(p => P[p]), 'data', `${g}/${t.id}: peaks`)); });
[...D.themes.relax, D.lightTheme, D.easyTheme].forEach(t => ok(t.peaks.every(p => P[p]), 'data', t.id));

// ===================== 2. Kiểm một ngày tập =====================
function workOf(day) { return day.blocks.flatMap(b => b.steps.filter(s => s.kind === 'work')); }
function checkDay(day, params, minutes, light, tag) {
  const T = () => `${tag()} ${JSON.stringify({ lv: params.level, g: params.goal, m: minutes, lim: params.limitations, light, date: day.date, peak: day.peak })}`;
  ok(day.kind === 'yoga' && day.session === 'Yoga' && day.title.startsWith('Yoga: ') && Number.isInteger(day.week) && day.phase, 'khuôn ngày', T);
  ok(day.blocks.map(b => b.part).join() === PARTS.join(), 'đủ 5 phần', () => T() + day.blocks.map(b => b.part));
  let total = 0;
  for (const b of day.blocks) {
    ok(b.type === 'yoga_flow' && b.title && b.text && Number.isInteger(b.minutes) && b.minutes >= 1 && b.steps.length, 'khuôn block', T);
    ok(b.steps[b.steps.length - 1].kind === 'work', 'block kết thúc bằng tư thế', T);
    b.steps.forEach((s, i) => {
      total += s.secs;
      const x = P[s.pose];
      ok(x && ['work', 'rest'].includes(s.kind) && [null, 'left', 'right'].includes(s.side), 'khuôn step', () => T() + JSON.stringify(s));
      ok(Number.isInteger(s.secs) && s.secs >= (s.kind === 'rest' ? 3 : 10) && s.secs <= (s.kind === 'rest' ? 20 : 720), 'số giây', () => T() + s.name + s.secs);
      ok(s.name && s.meta && s.cue && !/undefined|NaN|null/.test(s.name + s.meta), 'chữ', () => T() + JSON.stringify(s));
      ok(s.breath && s.breath.in >= 2 && s.breath.out >= s.breath.in, 'nhịp thở', () => T() + JSON.stringify(s));
      ok(s.name === s.pose + (s.side ? ` · Bên ${s.side === 'left' ? 'trái' : 'phải'}` : ''), 'tên', () => T() + s.name);
      ok(x.per_side === (s.side !== null), 'bên', () => T() + s.name);
      if (s.kind === 'rest') { const nx = b.steps[i + 1]; ok(nx && nx.kind === 'work' && nx.name === s.name, 'rest báo trước tư thế kế', () => T() + s.name); }
      // chỗ đau, trình độ, dụng cụ
      ok(!x.stress.some(k => params.limitations.includes(k)), 'dính chỗ đau', () => T() + s.pose);
      ok(x.level <= Y.maxLevel(params, day.week), 'quá trình độ', () => T() + s.pose);
      if (s.prop) ok(params.props.includes(s.prop.id) ? !s.prop.swap && s.prop.text.length > 15 : s.prop.swap === true && /^Không có/.test(s.prop.text), 'dụng cụ', () => T() + JSON.stringify(s.prop));
      else ok(!x.props.some(p => params.props.includes(p)) && !(x.needs || []).length, 'thiếu cách dùng dụng cụ', () => T() + s.pose);
      if (light) ok(x.gentle && !x.inversion && !x.deep_twist, 'buổi nhẹ', () => T() + s.pose);
      if (x.strict_level) ok(['intermediate', 'advanced'].includes(params.level) && !(params.age >= 55) && !(params.age !== null && params.age < 16) && !(params.weightKg / (params.heightCm / 100) ** 2 >= 30), 'lộn ngược', T);
      if (x.level === 4) ok(params.level === 'advanced' && !(params.age >= 55) && !(params.age !== null && params.age < 16) && s.pose === day.peak, 'mức 4 chỉ cho mức Chuyên nghiệp, chỉ làm tư thế chính', () => T() + s.pose);
      if (x.level === 4) ok(s.kind === 'rest' || s.secs <= Math.max(20, x.secs * 1.5 + 2.5), 'mức 4 giữ ngắn', () => T() + s.pose + s.secs);
    });
  }
  ok(Math.abs(total - minutes * 60) <= minutes * 6, 'thời lượng ±10%', () => `${T()} ${total}s`);
  ok(Math.abs(day.minutes - total / 60) <= 0.5, 'day.minutes', T);
  const all = day.blocks.flatMap(b => b.steps), w = workOf(day);
  const pk = P[day.peak];
  if (pk && pk.level >= 3 && pk.peak) {                                  // tư thế chính khó thì phải được chuẩn bị trước đó
    const can = pk.prep.filter(n => P[n].level <= Y.maxLevel(params, day.week) && !P[n].stress.some(k => params.limitations.includes(k)));
    const before = w.slice(0, w.findIndex(s => s.pose === day.peak)).map(s => s.pose);
    ok(!can.length || can.some(n => before.includes(n)), 'có bước chuẩn bị', () => `${T()} ${before.join(' > ')}`);
    if (pk.caution) ok(day.blocks[3].text.includes(pk.caution), 'có lời cảnh báo', T);
  }
  ok(all[0].kind === 'work' && all[0].pose === 'Ngồi thở', 'mở đầu bằng thở', T);
  const last = w[w.length - 1];
  ok(last.pose === 'Thư giãn nằm ngửa' && last.secs >= 60 && last.secs <= minutes * 60 * 0.25 + 60, 'thư giãn cuối', () => T() + last.name + last.secs);
  all.forEach((s, i) => { if (i) ok(s.kind === 'rest' || all[i - 1].kind === 'rest', 'có bước chuyển giữa hai tư thế', () => T() + s.name); });
  // Đủ hai bên, cùng số lần, cùng thời gian
  const sides = {};
  w.forEach(s => { if (s.side) { const k = sides[s.pose] = sides[s.pose] || { left: [], right: [] }; k[s.side].push(s.secs); } });
  Object.entries(sides).forEach(([n, k]) => ok(k.left.join() === k.right.join(), 'hai bên bằng nhau', () => T() + n + JSON.stringify(k)));
  // Chuyển tiếp: đã nằm ngửa thì không dậy nữa; sau thế đứng cuối cùng chỉ đi xuống dần (sấp → quỳ → ngồi → nằm)
  const pos = w.map(s => POS.indexOf(P[s.pose].position));
  const lastStand = pos.lastIndexOf(0), lastLunge = w.map(s => s.pose).lastIndexOf('Lunge thấp'), warmEnd = day.blocks.slice(0, 2).reduce((n, b) => n + b.steps.filter(s => s.kind === 'work').length, 0) - 1;
  for (let i = 1; i < w.length; i++) {
    ok(w[i].name !== w[i - 1].name || w[i].pose === day.peak, 'lặp liền nhau', () => T() + w[i].name);
    if (pos[i - 1] === 4) ok(pos[i] === 4, 'nằm rồi lại dậy', () => T() + w[i - 1].name + ' > ' + w[i].name);
    if (i - 1 > Math.max(lastStand, lastLunge, warmEnd)) ok(pos[i] >= pos[i - 1] || (w[i - 1].pose === day.peak && pos[i] >= 2) , 'nhảy tư thế', () => T() + w[i - 1].name + ' > ' + w[i].name);
  }
  ok(lastStand < 0 || !pos.slice(0, lastStand).includes(4), 'đứng sau khi nằm', T);
  ok(day.blocks[3].steps.every(s => s.pose === day.peak), 'tư thế chính', T);
}

// ===================== 3. Quét hết tổ hợp chỗ đau × trình độ × mục tiêu × phút × giới =====================
for (let mask = 0; mask < 32; mask++) {
  if (mask % 4 !== JOB) continue;
  const limitations = LIMITS.filter((_, i) => mask & (1 << i));
  for (const level of LEVELS) for (const goal of GOALS) for (const minutes of MINS) for (const gender of ['male', 'female']) {
    const seed = mask * 7 + minutes + LEVELS.indexOf(level);
    const props = PROPS.filter((_, i) => (seed * 13 + i * 5) % 3);
    const raw = { limitations, level, goal, minutes, gender, props, seed, weeks: 26, cycleCare: gender === 'female' };
    const prog = Y.createProgram(raw, D);
    [0, 2, 16 * 7 + 4].forEach(off => { const d = Y.buildDay(prog, addDays(prog.params.startDate, off), D); checkDay(d, prog.params, minutes, false, () => 'lịch'); days++; });
    const lt = Y.quickSession({ ...raw, light: true }, D);
    checkDay(lt, prog.params, Math.min(30, minutes), true, () => 'buổi nhẹ'); days++;
    ok(lt.light === true && lt.canLight === (gender === 'female'), 'cờ buổi nhẹ', '');
  }
}

if (JOB !== 4) { report(); return; }

// ===================== 4. Lịch đầy đủ 4/13/26/52 tuần =====================
for (const weeks of [4, 13, 26, 52]) for (let k = 0; k < 10; k++) {
  const raw = {
    weeks, level: LEVELS[k % 3], goal: GOALS[k % 4], daysPerWeek: 2 + (k % 5), minutes: MINS[(k * 2) % 5], gender: k % 2 ? 'female' : 'male',
    props: k % 3 ? PROPS : ['mat'], limitations: k > 7 ? [LIMITS[k % 5], LIMITS[(k + 2) % 5]] : k > 5 ? [LIMITS[k % 5]] : [], age: [null, 30, 62, 15][k % 4], seed: 100 + k, startDate: '2027-03-0' + (1 + (k % 9)),
  };
  const prog = Y.createProgram(raw, D), p = prog.params;
  ok(new Date(p.startDate + 'T00:00Z').getUTCDay() === 1, 'bắt đầu thứ Hai', p.startDate);
  ok(prog.endDate === addDays(p.startDate, weeks * 7 - 1), 'ngày kết thúc', prog.endDate);
  ok(Y.buildDay(prog, addDays(p.startDate, -1), D) === null && Y.buildDay(prog, addDays(prog.endDate, 1), D) === null, 'ngoài lịch', '');
  ok(prog.blocks[0].fromWeek === 1 && prog.blocks[3].toWeek === weeks && prog.blocks.every((b, i) => b.toWeek >= b.fromWeek && (!i || b.fromWeek === prog.blocks[i - 1].toWeek + 1)), 'giai đoạn', () => JSON.stringify(prog.blocks));
  const byWeek = [];
  for (let i = 0; i < weeks * 7; i++) {
    const date = addDays(p.startDate, i), d = Y.buildDay(prog, date, D);
    ok(d && d.date === date && d.week === Math.floor(i / 7) + 1, 'ngày trong lịch', date);
    if (!p.trainingDays.includes(new Date(date + 'T00:00Z').getUTCDay())) { ok(d.session === 'Nghỉ' && d.blocks.length === 0, 'ngày nghỉ', date); continue; }
    checkDay(d, p, p.minutes, false, () => `${weeks} tuần`); days++;
    (byWeek[d.week - 1] = byWeek[d.week - 1] || []).push(d);
  }
  ok(byWeek.length === weeks && byWeek.every(x => x.length === p.daysPerWeek), 'số buổi mỗi tuần', '');
  // Các buổi trong tuần phải khác nhau: không buổi nào trùng hết tư thế với buổi khác
  byWeek.forEach(list => {
    const sig = list.map(d => workOf(d).map(s => s.pose).join('>'));
    ok(new Set(sig).size === sig.length, 'buổi trong tuần trùng nhau', () => JSON.stringify(raw) + ' tuần ' + list[0].week);
  });
  // Cả lịch phải đổi nội dung theo thời gian
  if (weeks > 4) ok(new Set(byWeek.flat().map(d => workOf(d).map(s => s.pose).join('>'))).size >= weeks / 2, 'lịch dài lặp lại', JSON.stringify(raw));
  // Lưu ra JSON rồi đọc lại vẫn cho cùng kết quả
  const again = JSON.parse(JSON.stringify(prog)), pick = addDays(p.startDate, 7 + [...p.trainingDays].map(x => (x + 6) % 7)[0]);
  ok(JSON.stringify(Y.buildDay(again, pick, D)) === JSON.stringify(Y.buildDay(prog, pick, D)), 'cùng seed cùng kết quả', '');
}

// ===================== 5. Tăng dần theo tuần =====================
for (const level of LEVELS) for (const goal of ['flexibility', 'strength', 'back_care']) {
  const avg = [[], []], lv = [0, 0];
  for (let seed = 1; seed <= 12; seed++) {
    const prog = Y.createProgram({ level, goal, weeks: 26, minutes: 30, seed }, D);
    [0, 1].forEach(e => [0, 2, 4].forEach(o => workOf(Y.buildDay(prog, addDays(prog.params.startDate, (e ? 25 : 0) * 7 + o), D)).forEach(s => {
      const x = P[s.pose]; if (x.hold === 'active' || x.hold === 'passive') avg[e].push(s.secs / x.secs); lv[e] = Math.max(lv[e], x.level);
    })));
  }
  const m = a => a.reduce((x, y) => x + y, 0) / a.length;
  ok(m(avg[1]) > m(avg[0]) * 1.05, 'giữ lâu dần', `${level}/${goal}: ${m(avg[0]).toFixed(2)} → ${m(avg[1]).toFixed(2)}`);
  ok(['intermediate', 'advanced'].includes(level) || (level === 'novice' && goal !== 'strength') || lv[1] > lv[0], 'mở tư thế mới', `${level}/${goal}: bậc ${lv}`);
}

// ===================== 6. Nam và nữ =====================
const share = (gender, areas) => {
  let hit = 0, all = 0;
  for (let seed = 1; seed <= 150; seed++) workOf(Y.quickSession({ gender, level: 'beginner', minutes: 30, seed, goal: GOALS[seed % 2] }, D)).forEach(s => { all += s.secs; if (P[s.pose].areas.some(a => areas.includes(a))) hit += s.secs; });
  return hit / all;
};
const hipM = share('male', ['hips', 'hamstrings']), hipF = share('female', ['hips', 'hamstrings']);
const strM = share('male', ['legs', 'core', 'back_strength', 'balance']), strF = share('female', ['legs', 'core', 'back_strength', 'balance']);
ok(hipM > hipF && strF > strM, 'khác biệt nam nữ', JSON.stringify({ hipM, hipF, strM, strF }));
ok(hipM - hipF < 0.2 && strF - strM < 0.2, 'khác biệt vừa phải', JSON.stringify({ hipM, hipF, strM, strF }));
for (const gender of ['male', 'female']) {                               // không tư thế nào bị khóa theo giới
  const set = new Set();
  for (let seed = 1; seed <= 1200; seed++) workOf(Y.quickSession({ gender, level: seed % 2 ? 'advanced' : 'intermediate', minutes: MINS[seed % 5], goal: GOALS[(seed >> 1) % 4], seed }, D)).forEach(s => set.add(s.pose));
  ok(set.size === 72, 'mọi tư thế đều có dịp dùng', `${gender}: thiếu ${names.filter(n => !set.has(n))}`);
}

// ===================== 7. Buổi nhẹ, mang thai, dữ liệu hỏng =====================
const care = Y.createProgram({ gender: 'female', cycleCare: true, minutes: 45, lightDates: ['2027-02-08'] }, D);
const dl = Y.buildDay(care, '2027-02-08', D), dn = Y.buildDay(care, '2027-02-10', D);
ok(dl.light && dl.title === 'Yoga: Buổi nhẹ' && dl.minutes === 30 && !dn.light && dn.canLight && dn.minutes === 45, 'lightDates', JSON.stringify([dl.title, dl.minutes, dn.light]));
ok(Y.buildDay(care, '2027-02-10', D, { light: true }).light && !Y.buildDay(care, '2027-02-08', D, { light: false }).light, 'opts.light', '');
ok(Y.normalizeParams({ gender: 'male', cycleCare: true }).cycleCare === false, 'cycleCare chỉ cho nữ', '');
const preg = Y.createProgram({ gender: 'female', pregnant: true, limitations: ['knee'] }, D);
ok(preg.blocks.length === 0 && preg.warnings.length === 1 && /bác sĩ/.test(preg.warnings[0]) && /hướng dẫn/.test(preg.warnings[0]), 'mang thai', JSON.stringify(preg));
// Bốn mức phải khác nhau thật: mức càng cao thì tư thế chính càng khó, và mức cao vẫn né chỗ đau
const peakAvg = LEVELS.map(level => { let t = 0; for (let seed = 1; seed <= 120; seed++) t += P[Y.quickSession({ level, minutes: 30, goal: seed % 2 ? 'strength' : 'flexibility', seed }, D).peak].level; return t / 120; });
ok(peakAvg.every((v, i) => !i || v > peakAvg[i - 1] + 0.3), 'bốn mức khác nhau', JSON.stringify(peakAvg));
for (const extra of [{ age: 60 }, { age: 14 }, { weightKg: 95, heightCm: 165 }, { limitations: ['neck'] }, { limitations: ['wrist', 'shoulder'] }, {}]) for (let seed = 1; seed <= 60; seed++) {
  const raw = Object.assign({ level: 'advanced', minutes: MINS[seed % 5], goal: GOALS[seed % 4], seed }, extra), p = Y.normalizeParams(raw);
  checkDay(Y.quickSession(raw, D), p, p.minutes, false, () => 'mức cao');
}
ok(Y.createProgram({ level: 'advanced', goal: 'strength' }, D).warnings.some(w => /huyết áp/.test(w)), 'cảnh báo lộn ngược', '');
ok(Y.buildDay(preg, '2027-02-08', D).blocks.length === 0, 'mang thai buildDay', '');
const pq = Y.quickSession({ gender: 'female', pregnant: true }, D);
ok(pq.blocks.length === 0 && pq.warnings.length === 1, 'mang thai buổi lẻ', '');
[undefined, null, {}, { minutes: 'x', weeks: 7, level: 'pro', goal: 1, props: 'mat', trainingDays: [9, 'a'], startDate: '2027-02-31', limitations: ['toe'], seed: 'abc', age: 'x' },
  { trainingDays: [0, 6], daysPerWeek: 2 }, { trainingDays: [1, 2, 3], daysPerWeek: 5 }, { seed: 0 }, { seed: -5.5 }].forEach(raw => {
  const p = Y.normalizeParams(raw);
  ok(p.trainingDays.length === p.daysPerWeek && MINS.includes(p.minutes) && Number.isFinite(p.seed), 'normalize', JSON.stringify(p));
  ok(JSON.stringify(Y.normalizeParams(p)) === JSON.stringify(p), 'normalize hai lần', JSON.stringify(raw));
  checkDay(Y.quickSession(raw, D), p, p.minutes, false, () => 'dữ liệu hỏng');
});
ok(Y.quickSession({ goal: 'strength', level: 'novice', theme: 'core' }, D).theme === 'core', 'chọn chủ đề', '');
ok(JSON.stringify(Y.quickSession({ seed: 5 }, D)) === JSON.stringify(Y.quickSession({ seed: 5 }, D)), 'buổi lẻ cùng seed', '');
ok(new Set(Array.from({ length: 20 }, (_, i) => JSON.stringify(Y.quickSession({ seed: i }, D).blocks))).size >= 15, 'buổi lẻ khác seed', '');
for (const n of names) for (const l of LIMITS) { const e = Y.easierPose(n, { limitations: [l] }, D); ok(e === null || !P[e].stress.includes(l), 'easierPose', `${n} ${l} ${e}`); }

report();
