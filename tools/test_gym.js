/* Kiểm thử lịch phòng gym (params.place === 'gym').
 * Chạy hết:            node tools/test_gym.js        (tự chia 4 phần chạy song song)
 * Chia phần song song: node tools/test_gym.js --part 1/3   (rồi 2/3, 3/3)
 * Thử bộ seed khác:    thêm --seed 1000
 * Coi như mọi bài tại nhà đã có hình: thêm --all-ready
 * Cần chạy python tools/build_data.py trước để app/data.js khớp với data/*.json.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = f => fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8');
const box = { window: {}, console };
vm.createContext(box);
vm.runInContext(read('data.js'), box);
vm.runInContext(read('generator.js'), box);
const D = box.window.APP_DATA, G = box.window.Generator;
const CAT = D.catalog, R = D.program_rules, W = D.weights, MEDIA = D.media;

const GYM_NAMES = Object.keys(CAT).filter(n => CAT[n].place === 'gym');
const argv = process.argv.slice(2);

// Hiệp nhiều nhất từng gặp của mỗi nhóm cơ, theo trình độ: { 'beginner chest': { v, hi } }
const LEVEL_VI = { beginner: 'Mới tập', novice: 'Tập vài tháng', intermediate: 'Trên 1 năm' };
const MUSCLE_VI = { chest: 'ngực', back: 'lưng', shoulders: 'vai', biceps: 'tay trước', triceps: 'tay sau', quads: 'đùi trước', hamstrings: 'đùi sau', glutes: 'mông', calves: 'bắp chân', abs: 'bụng' };
const keepMax = (into, k, x) => { if (!into[k] || x.v > into[k].v) into[k] = x; };
const SPLIT = 4;
if (!argv.includes('--part')) {
  // Không chỉ định phần: mở 4 tiến trình con rồi gộp kết quả
  const runs = Array.from({ length: SPLIT }, (_, i) => new Promise(done => {
    let out = '';
    const c = require('child_process').spawn(process.execPath, [__filename, '--part', `${i + 1}/${SPLIT}`, '--used', ...argv], { stdio: ['ignore', 'pipe', 'inherit'] });
    c.stdout.on('data', x => { out += x; });
    c.on('close', code => done({ code, out }));
  }));
  Promise.all(runs).then(list => {
    const used = new Set(list.flatMap(r => JSON.parse((r.out.match(/^USED (.*)$/m) || [])[1] || '[]')));
    list.forEach(r => process.stdout.write(r.out.replace(/^(USED|MOST|KẾT QUẢ).*\n/gm, '')));
    const most = {};
    list.forEach(r => Object.entries(JSON.parse((r.out.match(/^MOST (.*)$/m) || [])[1] || '{}')).forEach(([k, x]) => keepMax(most, k, x)));
    console.log('Hiệp mỗi tuần nhiều nhất từng gặp (trong ngoặc là trần của chính lịch đó):');
    Object.keys(LEVEL_VI).forEach(l => console.log(`  ${LEVEL_VI[l]}: ${Object.keys(MUSCLE_VI).filter(m => most[`${l} ${m}`]).map(m => `${MUSCLE_VI[m]} ${most[`${l} ${m}`].v} (${most[`${l} ${m}`].hi})`).join(' · ')}`));
    if (most.over) console.log(`  Vượt trần nhiều nhất: ${Math.max(0, most.over.v)} hiệp (${MUSCLE_VI[most.over.m]})`);
    const missing = GYM_NAMES.filter(n => CAT[n].pattern !== 'conditioning' && !used.has(n));
    missing.forEach(n => console.error(` - [độ phủ] ${n} không bao giờ được xếp vào lịch`));
    const bad = missing.length || list.some(r => r.code !== 0);
    console.log(bad ? 'KẾT QUẢ: CÓ LỖI' : 'KẾT QUẢ: 0 lỗi!');
    process.exitCode = bad ? 1 : 0;
  });
} else main();

function main() {
const partArg = argv[argv.indexOf('--part') + 1];
const [PART, PARTS] = partArg.split('/').map(Number);
if (!(PART >= 1 && PART <= PARTS)) { console.error('Lỗi: --part phải có dạng 1/3'); process.exit(2); }
const SHIFT = argv.includes('--seed') ? Number(argv[argv.indexOf('--seed') + 1]) || 0 : 0;
if (argv.includes('--all-ready')) Object.values(CAT).forEach(e => { e.ready = true; });

let programs = 0, checks = 0, failures = 0;
const kinds = {}, samples = [];
function ok(cond, tag, msg) {
  checks++;
  if (cond) return;
  failures++;
  const k = msg.replace(/\d+([.,]\d+)?/g, '#');
  kinds[k] = (kinds[k] || 0) + 1;
  if (samples.length < 25) samples.push(`[${tag}] ${msg}`);
}

const PRESET = Object.fromEntries(R.gymPresets.map(p => [p.id, p.equipment]));
const PUSH = ['horizontal_push', 'vertical_push'], PULL = ['horizontal_pull', 'vertical_pull', 'rear_delt'];
const LEG = ['squat', 'hinge', 'lunge', 'glute_bridge'];
const iso = (start, n) => { const [y, m, d] = start.split('-').map(Number); const t = new Date(y, m - 1, d + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const base = ({ seed = 7, ...o }) => ({ place: 'gym', startDate: '2027-02-08', weeks: 13, gender: 'male', weightKg: 65, heightCm: 168, level: 'beginner', goal: 'fitness', daysPerWeek: 4, minutes: 45, equipment: PRESET.full, limitations: [], focus: [], ...o, seed: seed + SHIFT });
const make = o => G.createProgram(base(o), CAT, R);
const day = (p, d) => G.buildDay(p, d, CAT, R, W);
const week = (p, w) => [0, 1, 2, 3, 4, 5, 6].map(k => day(p, iso(p.params.startDate, (w - 1) * 7 + k)));
const exOf = d => d.blocks.filter(b => b.type === 'exercise').map(b => b.one_dumbbell);
const names = (p, w) => week(p, w).map(d => exOf(d).map(v => v.name));
const usedNames = new Set(), most = {};
// Trần hiệp mỗi tuần theo mục 11.2, tính lại độc lập với generator.js
const FOCUS_OF = { arms: ['biceps', 'triceps'], legs: ['quads', 'hamstrings', 'calves'] };
const levelOf = P => (P.age !== null && P.age < 18 && P.level === 'intermediate' ? 'novice' : P.level);
function capOf(m, P) {
  const cfg = R.weeklyVolume[levelOf(P)];
  let hi = P.focus.flatMap(f => FOCUS_OF[f] || [f]).includes(m) ? cfg.focus[1] : cfg.normal[1];
  if (P.goal === 'glutes' && ['glutes', 'hamstrings'].includes(m)) hi = Math.max(hi, cfg.glutes[1]);
  return m === 'abs' && P.goal === 'fat_loss' ? hi + 2 : hi;
}
const RAW_CODE = /[a-z]+_[a-z]+|undefined|null|NaN/;

function checkProgram(o, label) {
  programs++;
  const p = make(o), P = p.params;
  const tag = `${label} ${P.gender}/${P.goal}/${P.level}/${P.daysPerWeek}b/${P.minutes}p${P.limitations.length ? '/đau ' + P.limitations : ''}${P.focus.length ? '/ưu tiên ' + P.focus : ''}`;
  const eq = new Set(P.equipment);
  const rich = ['cable', 'dumbbell', 'barbell'].some(x => eq.has(x));

  ok(P.place === 'gym' && JSON.stringify(p) === JSON.stringify(make(o)), tag, 'cùng seed phải ra cùng kết quả');
  p.warnings.forEach(w => ok(!RAW_CODE.test(w), tag, `cảnh báo lộ mã: ${w}`));
  ok(new Set(p.warnings).size === p.warnings.length, tag, 'cảnh báo trùng nhau');

  const setsByWeek = {}, setsOf = {};
  for (const w of [1, 2, 3, 4, 9]) {
    const days = week(p, w);
    ok(days.filter(d => d.session !== 'Nghỉ').length === P.daysPerWeek, tag, `tuần ${w} sai số buổi`);
    let push = 0, pull = 0, leg = 0, total = 0;
    const vol = {}, heavy = days.map(() => new Set());
    days.forEach((d, di) => {
      if (d.session === 'Nghỉ') return;
      const prim = {}, seen = new Set(), list = exOf(d);
      ok(d.singleMode === true, tag, 'ngày gym phải là singleMode');
      ok(d.blocks[0].type === 'warmup' && d.blocks[d.blocks.length - 1].type === 'cooldown', tag, 'thiếu khởi động hoặc giãn cơ');
      ok(d.blocks.every(b => !RAW_CODE.test(`${b.cue || ''} ${b.text || ''}`)), tag, 'chữ hướng dẫn lộ mã');
      d.blocks.forEach(b => {
        if (b.type !== 'exercise') return;
        const v = b.one_dumbbell, e = CAT[v.name];
        ok(JSON.stringify(b.one_dumbbell) === JSON.stringify(b.full_kit) && b.start_weight_hint_one_dumbbell === b.start_weight_hint_full_kit, tag, 'one_dumbbell khác full_kit');
        ok(!!e && e.ready, tag, `bài lạ hoặc chưa sẵn sàng: ${v.name}`);
        if (!e) return;
        usedNames.add(v.name);
        ok(e.requires.every(r => eq.has(r)), tag, `thiếu dụng cụ cho ${v.name}`);
        ok(!(e.stress || []).some(s => P.limitations.includes(s)), tag, `${v.name} chạm chỗ đang đau`);
        ok(!(P.excluded || []).includes(v.name), tag, `${v.name} đã bị loại`);
        ok(e.pattern !== 'conditioning', tag, `${v.name} không được nằm ở ô bài tập`);
        ok(e.kind === 'compound' || v.sets <= 4, tag, `${v.name} quá 4 hiệp`);
        ok(!seen.has(v.name), tag, `${v.name} lặp trong một buổi`);
        ok(P.level !== 'beginner' || !['Deadlift tạ đòn', 'Hít xà'].includes(v.name), tag, `người mới gặp bài khó ${v.name}`);
        if (e.start_ratio) {
          const kg = Number((b.start_weight_hint_one_dumbbell.match(/(\d+(?:,\d+)?) kg/) || [])[1].replace(',', '.'));
          ok(kg > 0 && (!e.requires.some(r => /^dumbbell/.test(r)) || kg <= P.maxDumbbellKg), tag, `gợi ý tạ sai cho ${v.name}: ${b.start_weight_hint_one_dumbbell}`);
        }
        seen.add(v.name);
        total += v.sets;
        setsOf[`${w} ${d.title} ${v.name}`] = v.sets;
        if (PUSH.includes(e.pattern)) push += v.sets;
        if (PULL.includes(e.pattern)) pull += v.sets;
        if (LEG.includes(e.pattern)) leg += v.sets;
        e.muscle_groups.primary.forEach(m => { vol[m] = (vol[m] || 0) + v.sets; prim[m] = (prim[m] || 0) + v.sets; });
        e.muscle_groups.secondary.forEach(m => { vol[m] = (vol[m] || 0) + v.sets / 2; });
      });
      Object.keys(prim).forEach(m => { if (prim[m] >= 4) heavy[di].add(m); });
      const min = d.estimatedMinutes;
      if (w !== 4) ok(min >= P.minutes - 5 && min <= P.minutes + 5, tag, `${w <= 2 ? 'tuần làm quen: ' : ''}buổi ${d.title} dài ${min} phút (mục tiêu ${P.minutes})`);
      // Bù giờ chỉ bằng cardio, khởi động, giãn cơ và không quá tay
      const mins = t => d.blocks.filter(b => b.type === t).reduce((a, b) => a + b.minutes, 0), older = P.age >= 50 ? 4 : 0;
      ok(mins('warmup') <= 14 + older && mins('cooldown') <= 12, tag, `buổi ${d.title} khởi động ${mins('warmup')} phút, giãn cơ ${mins('cooldown')} phút`);
      ok(mins('cardio') <= (d.title === 'Cardio + Bụng' ? 32 : 24), tag, `buổi ${d.title} có ${mins('cardio')} phút cardio`);
      ok(list.length >= 2, tag, `buổi ${d.title} chỉ có ${list.length} bài`);
      ok(list.some(v => CAT[v.name].muscle_groups.primary.includes('abs')), tag, `buổi ${d.title} thiếu bụng`);
    });
    setsByWeek[w] = total;
    if (w === 3 || w === 9) Object.keys(MUSCLE_VI).forEach(m => {
      const v = vol[m] || 0, hi = capOf(m, P);
      keepMax(most, `${levelOf(P)} ${m}`, { v, hi });
      keepMax(most, 'over', { v: v - hi, m });
      ok(v <= hi + 2, tag, `tuần ${w}: ${MUSCLE_VI[m]} ${v} hiệp, trần ${hi}`);
    });
    ok(push > 0, tag, 'thiếu bài đẩy');
    // Tuần giảm tải mỗi bài bớt 1 hiệp nên có thể lệch; từ 50 tuổi tập 30 phút (khởi động 12 phút) cho lệch 1 hiệp
    const slack = P.age >= 50 && P.minutes === 30 ? 1 : 0;
    ok(pull > 0 && (w === 4 || pull + slack >= push), tag, `kéo ${pull} hiệp, đẩy ${push} hiệp`);
    ok(leg > 0, tag, 'thiếu bài chân');
    ok(vol.abs > 0, tag, 'thiếu bụng');
    if (w === 3) {
      ['chest', 'back', 'shoulders', 'quads', 'glutes'].forEach(m => ok((vol[m] || 0) >= (m === 'shoulders' && P.limitations.includes('shoulder') ? 1 : 2), tag, `nhóm ${m} chỉ ${vol[m] || 0} hiệp`));
      if (rich) {
        ['hamstrings', 'biceps', 'triceps'].forEach(m => ok((vol[m] || 0) >= 1, tag, `nhóm ${m} chỉ ${vol[m] || 0} hiệp`));
        if (P.gender === 'male' && P.goal !== 'glutes' && !P.focus.includes('glutes')) ok(vol.chest >= 3, tag, `ngực chỉ ${vol.chest} hiệp`);
      }
    }
    for (let i = 0; i < 7; i++) heavy[i].forEach(m => ok(!heavy[(i + 1) % 7].has(m), tag, `nhóm ${m} tập nặng 2 ngày liền`));
    ok(days.every(d => !!d.isDeload === (w === 4 && d.session !== 'Nghỉ')), tag, `tuần ${w} sai cờ giảm tải`);
  }
  Object.keys(setsOf).filter(k => /^[12] /.test(k)).forEach(k => ok(setsOf[k] <= setsOf[`3 ${k.slice(2)}`], tag, `tuần làm quen nhiều hiệp hơn tuần 3: ${k}`));
  ok(setsByWeek[4] < setsByWeek[3], tag, 'tuần giảm tải không nhẹ hơn');
  // Buổi nào ra buổi đó, ở mọi khối
  p.blocks.forEach((b, bi) => Object.entries(b.sessions).forEach(([sk, slots]) => {
    const has = g => slots.some(s => g.includes(CAT[s.name].pattern));
    if (/^(Thân trên|Toàn thân)/.test(sk) && !P.limitations.includes('shoulder')) ok(has(PUSH) && has(PULL), tag, `khối ${bi + 1}: buổi ${sk} thiếu đẩy hoặc kéo`);
    if (/^(Thân dưới|Toàn thân|Chân|Mông)/.test(sk)) ok(has(LEG), tag, `khối ${bi + 1}: buổi ${sk} thiếu chân`);
  }));
  // Khối sau giữ bài chính đầu buổi để thấy tạ tăng
  const keep = Object.keys(p.blocks[0].sessions).filter(k => k !== 'Cardio + Bụng').every(k => {
    const a = p.blocks[0].sessions[k][0];
    return CAT[a.name].kind !== 'compound' || CAT[a.name].start_ratio === null || p.blocks[1].sessions[k].some(s => s.name === a.name);
  });
  ok(keep, tag, 'khối 2 làm mất bài chính của khối 1');
  return p;
}

// ---------- 1. Dữ liệu ----------
function dataChecks() {
  ok(GYM_NAMES.length === 46, 'dữ liệu', `có ${GYM_NAMES.length} bài gym, cần 46`);
  const known = new Set([...Object.keys(R.equipmentLabels), ...Object.keys(R.gymEquipmentLabels)]);
  for (const n of GYM_NAMES) {
    const e = CAT[n], m = MEDIA[n];
    ok(m.cue.length >= 100 && m.cue.length <= 230 && /\.$/.test(m.cue), n, `cue dài ${m.cue.length}`);
    ok(m.mistakes.startsWith('Tránh ') && m.mistakes.length >= 40 && m.mistakes.length <= 100, n, `mistakes dài ${m.mistakes.length}`);
    ok(!/sofa/i.test(m.equipment + m.cue), n, 'phòng gym không có sofa');
    ok(e.requires.every(r => known.has(r)), n, 'mã dụng cụ lạ');
    ['harder', 'easier'].forEach(k => ok(e[k] === null || (CAT[e[k]] && CAT[e[k]].pattern === e.pattern && e[k] !== n), n, `${k} sai: ${e[k]}`));
  }
  ok(R.gymPresets.map(p => p.id).join() === 'full,small,free', 'preset', 'thiếu bộ dụng cụ');
  R.gymPresets.forEach(p => ok(p.label && p.equipment.every(x => known.has(x)), 'preset', `${p.id} có mã lạ`));
  Object.keys(R.gymEquipmentLabels).forEach(k => ok(PRESET.full.includes(k), 'preset', `đủ máy thiếu ${k}`));
  Object.values(R.gymSplits).forEach(g => Object.entries(g).forEach(([n, list]) => {
    ok(list.length === Number(n) && new Set(list).size === list.length, 'chia buổi', `${n} buổi mà có ${list.length} tên`);
    list.forEach(s => ok(R.gymTemplates.base[s] && R.sessionRegion[s] && R.sessionShortLabel[s], 'chia buổi', `${s} thiếu mẫu hoặc nhãn`));
  }));
  Object.values(R.gymTemplates).forEach(g => Object.entries(g).forEach(([s, list]) => list.forEach(x => x.split('|').forEach(y =>
    ok(R.patternLabels[y.split(':')[0]] && (!y.includes(':') || y.endsWith(':iso')), 'mẫu buổi', `${s}: ${y}`)))));
}

// ---------- 2. Nấc tạ ----------
function weightChecks() {
  const gym = G.normalizeParams(base({}));
  const st = (n, kg, p = gym) => { const r = G.weightStep(n, kg, p, CAT, W); return `${r.prev}/${r.next}`; };
  [['Cuốn tay ghế dốc', 6, '5/7'], ['Cuốn tay ghế dốc', 10, '9/12'], ['Cuốn tay ghế dốc', 11, '10/12'], ['Đẩy ngực dốc lên tạ đơn', 40, '38/null'], ['Đẩy ngực tạ đòn', 40, '37.5/42.5'],
    ['Squat tạ đòn', 60, '55/65'], ['Đạp đùi máy', 80, '75/85'], ['Đẩy ngực máy', 25, '22.5/27.5'], ['Cuốn tay cáp', 10, '7.5/12.5'], ['Cuốn tay cáp', 2.5, 'null/5'],
    ['Hít xà máy trợ lực', 20, 'null/null'], ['Plank', 5, 'null/null'], ['Đẩy ngực máy', null, 'null/null'], ['Goblet squat', 14, '12/16'], ['Bài không có', 10, 'null/null']]
    .forEach(([n, kg, want]) => ok(st(n, kg) === want, 'nấc tạ', `${n} ${kg}: ${st(n, kg)} ≠ ${want}`));
  ok(gym.maxDumbbellKg === 40, 'nấc tạ', 'mặc định tạ đơn phòng gym phải là 40 kg');
  const home = G.normalizeParams({}), max30 = G.normalizeParams(base({ maxDumbbellKg: 20 }));
  ok(!('place' in home) && home.maxDumbbellKg === 14.5, 'nấc tạ', 'lịch tại nhà bị đổi mặc định');
  ok(st('Goblet squat', 20, max30) === '18/null', 'nấc tạ', 'phải dừng ở quả tạ nặng nhất');
  W.steps.forEach((s, i) => ok(st('Goblet squat', s.kg, home) === `${i ? W.steps[i - 1].kg : null}/${s.next_kg}`, 'nấc tạ', `tại nhà ${s.kg} kg sai nấc`));
  ok(st('Goblet squat', 7, null) === '6.5/7.5', 'nấc tạ', 'lịch Tết (không có params) phải dùng nấc tại nhà');
}

// ---------- 3. Nam, nữ và vùng ưu tiên ----------
function genderChecks() {
  const vol = o => { const p = make(o); return G.computeWeeklyVolume(p.blocks[0].sessions, CAT, p.params, 3).vol; };
  const lower = v => v.quads + v.hamstrings + v.glutes, upper = v => v.chest + v.back + v.shoulders + v.biceps + v.triceps;
  const parts = [];
  for (const dpw of [3, 4, 5, 6]) parts.push(() => { for (const goal of ['muscle', 'fitness', 'fat_loss']) for (const level of ['beginner', 'intermediate']) {
    for (const minutes of [45, 60]) {
      const o = { daysPerWeek: dpw, goal, level, minutes }, m = vol(o), f = vol({ ...o, gender: 'female' }), t = `nam/nữ ${goal} ${dpw}b ${level} ${minutes}p`;
      const share = v => v.glutes / (lower(v) + upper(v));
      ok(share(f) >= share(m) - 0.02, t, `phần mông của nữ (${share(f).toFixed(2)}) phải không thấp hơn nam (${share(m).toFixed(2)})`);
      [m, f].forEach(v => ok(lower(v) / upper(v) > 0.4 && lower(v) / upper(v) < 2, t, `thân dưới và thân trên quá lệch (${(lower(v) / upper(v)).toFixed(2)})`));
    }
  } });
  for (const dpw of [3, 4, 5, 6]) {
    const keys = o => Object.values(make({ daysPerWeek: dpw, ...o }).blocks[0].scheduleByDow).sort().join();
    ok(keys({ gender: 'female', focus: ['chest'] }) === keys({ gender: 'male' }), 'ưu tiên', 'nữ chọn ưu tiên ngực phải dùng cách chia nghiêng thân trên');
    ok(keys({ gender: 'male', focus: ['glutes'] }) === keys({ gender: 'female' }), 'ưu tiên', 'nam chọn ưu tiên mông phải dùng cách chia nghiêng thân dưới');
    ok(keys({ gender: 'male', goal: 'glutes' }) === keys({ gender: 'female', goal: 'glutes' }), 'ưu tiên', 'mục tiêu mông đùi phải giống nhau cho nam và nữ');
  }
  for (const [f, ms] of [['chest', ['chest']], ['back', ['back']], ['shoulders', ['shoulders']], ['arms', ['biceps', 'triceps']], ['glutes', ['glutes']], ['legs', ['quads', 'hamstrings', 'calves']]]) {
    for (const gender of ['male', 'female']) parts.push(() => {
      const sum = v => ms.reduce((a, m) => a + v[m], 0);
      let a = 0, b = 0;
      for (let seed = 1; seed <= 6; seed++) { a += sum(vol({ gender, seed, level: 'novice', focus: [f] })); b += sum(vol({ gender, seed, level: 'novice' })); }
      ok(a >= b * 0.95, 'ưu tiên', `${gender} ưu tiên ${f}: ${a} hiệp, không ưu tiên ${b} hiệp`);
    });
  }
  // Người mới ở phòng đủ máy: đa số bài có tạ phải là máy hoặc cáp
  for (const gender of ['male', 'female']) for (const dpw of [3, 4, 5, 6]) {
    const p = make({ gender, daysPerWeek: dpw });
    const list = Object.values(p.blocks[0].sessions).flat().map(s => CAT[s.name]).filter(e => e.kind === 'compound');
    const free = list.filter(e => e.requires.some(r => ['barbell', 'dumbbell', 'dumbbell_pair', 'bodyweight'].includes(r)));
    ok(free.length * 3 <= list.length + 1, 'người mới', `${free.length}/${list.length} bài chính không dùng máy`);
    ok(!list.some(e => e.requires.includes('barbell')), 'người mới', 'có bài tạ đòn');
  }
  return parts;
}

// ---------- 4. Đổi bài, loại bài, đổi dụng cụ giữa chừng ----------
function editChecks(o, label) {
  const tag = `${label} ${o.gender}/${o.goal}/${o.level}/${o.daysPerWeek}b`;
  const p = make({ weeks: 26, ...o });
  const past = JSON.stringify([1, 2, 3, 4].map(w => week(p, w)));
  for (const [sk, slots] of Object.entries(p.blocks[0].sessions)) {
    for (let i = 0; i < slots.length; i++) {
      const cands = G.swapCandidates(p, 0, sk, i, CAT, R, {}, 5);
      const pat = slots[i].slotPattern;
      cands.forEach(c => ok(CAT[c.name].pattern === pat && c.name !== slots[i].name && CAT[c.name].requires.every(r => p.params.equipment.includes(r)), tag, `bài thay ${c.name} không hợp ô ${pat}`));
      if (i === 0 && cands.length) {
        const r = G.applySwap(p, 0, sk, 0, cands[0].name, CAT, R, 5);
        ok(r.ok && Math.abs(r.estimatedMinutes - p.params.minutes) <= 5, tag, `đổi bài xong báo buổi dài ${r.estimatedMinutes} phút`);
        const real = week(p, 5).find(d => d.title === sk).estimatedMinutes;
        ok(Math.abs(real - p.params.minutes) <= 5, tag, `đổi bài xong buổi thật dài ${real} phút`);
        ok(G.effectiveSlotsForWeek(p, 0, sk, 5, CAT).slots[0].name === cands[0].name, tag, 'đổi bài không có tác dụng');
      }
    }
  }
  ok(JSON.stringify([1, 2, 3, 4].map(w => week(p, w))) === past, tag, 'đổi bài làm đổi tuần đã qua');

  // Loại 2 bài và 1 máy cardio từ tuần 6
  const w5 = JSON.stringify(week(p, 5));
  const gone = [...new Set(names(p, 6).flat())].filter((_, i) => i % 4 === 1).slice(0, 2);
  const machine = (p.blocks[0].finisherExercises || [])[0];
  [...gone, machine].filter(Boolean).forEach(n => G.excludeExerciseFromProgram(p, n, 6, CAT, R));
  ok(JSON.stringify(week(p, 5)) === w5, tag, 'loại bài làm đổi tuần đã qua');
  for (const w of [6, 9, 20]) {
    const list = names(p, w).flat();
    gone.forEach(n => ok(!list.includes(n), tag, `tuần ${w} vẫn còn ${n} sau khi loại`));
    ok(list.every(n => CAT[n].pattern !== 'conditioning'), tag, 'loại bài xong lại xếp cardio vào ô bài tập');
    week(p, w).forEach(d => d.blocks.forEach(b => ok(b.type !== 'cardio' || b.name !== machine, tag, `vẫn còn ${machine}`)));
  }

  // Tuần 7 chuyển sang phòng chỉ có tạ tự do
  const w6 = JSON.stringify(week(p, 6));
  const eq = PRESET.free.filter(x => x !== 'barbell' && x !== 'dumbbell');
  ok(G.rebuildProgramFromWeek(p, 7, { equipment: eq }, CAT, R, {}).ok, tag, 'đổi dụng cụ thất bại');
  ok(JSON.stringify(week(p, 6)) === w6, tag, 'đổi dụng cụ làm đổi tuần đã qua');
  for (const w of [7, 8, 9, 25]) {
    const list = names(p, w).flat();
    list.forEach(n => ok(CAT[n].requires.every(r => p.params.equipment.includes(r)), tag, `tuần ${w} còn ${n} dù đã đổi phòng`));
    gone.forEach(n => ok(!list.includes(n), tag, `${n} quay lại sau khi đổi phòng`));
    [PUSH, PULL, LEG].forEach(g => ok(list.some(n => g.includes(CAT[n].pattern)), tag, `tuần ${w} thiếu nhóm ${g[0]} sau khi đổi phòng`));
  }
}

function swapSurvivesRebuild() {
  const p = make({ goal: 'muscle', level: 'novice', weeks: 26 });
  const sk = Object.keys(p.blocks[1].sessions)[0];
  const c = G.swapCandidates(p, 1, sk, 0, CAT, R, {}, 9).find(x => CAT[x.name].requires.every(r => PRESET.small.includes(r) || r === 'bodyweight'));
  G.applySwap(p, 1, sk, 0, c.name, CAT, R, 9);
  G.rebuildProgramFromWeek(p, 9, { equipment: PRESET.small }, CAT, R, {});
  ok(G.effectiveSlotsForWeek(p, 1, sk, 9, CAT).slots.some(s => s.name === c.name), 'đổi phòng', `bài đã chọn (${c.name}) bị mất sau khi đổi dụng cụ`);
}

// ---------- 5. Lịch tại nhà không dính bài gym ----------
function homeChecks() {
  for (const goal of ['fat_loss', 'muscle', 'fitness', 'glutes']) for (const dpw of [3, 6]) {
    const p = make({ place: undefined, goal, daysPerWeek: dpw });
    ok(!('place' in p.params) && !names(p, 1).flat().some(n => CAT[n].place === 'gym'), 'tại nhà', 'bài gym lọt vào lịch nhà');
  }
}

// ---------- Chạy ----------
const jobs = [];
const LIMS = [['knee'], ['lower_back'], ['shoulder'], ['wrist'], ['knee', 'lower_back'], ['shoulder', 'wrist'], ['knee', 'lower_back', 'shoulder', 'wrist']];
const FOCUS = [[], ['chest'], ['glutes', 'abs'], ['arms', 'shoulders'], ['back'], ['legs']];
const BODY = [{ weightKg: 62, heightCm: 168 }, { weightKg: 92, heightCm: 170 }, { weightKg: 48, heightCm: 155 }];
let k = 0;
for (const gender of ['male', 'female']) for (const goal of ['fat_loss', 'muscle', 'fitness', 'glutes']) for (const level of ['beginner', 'novice', 'intermediate'])
  for (const daysPerWeek of [3, 4, 5, 6]) for (const minutes of [30, 45, 60]) for (const pre of ['full', 'small', 'free']) {
    k++;
    const o = { gender, goal, level, daysPerWeek, minutes, equipment: PRESET[pre], seed: k * 13, ...BODY[k % 3], focus: FOCUS[k % 7] || [], age: k % 11 === 0 ? 56 : (k % 13 === 0 ? 16 : null) };
    jobs.push(() => checkProgram(o, pre));
  }
for (const gender of ['male', 'female']) for (const level of ['beginner', 'intermediate']) for (const daysPerWeek of [3, 4, 5, 6])
  for (const pre of ['full', 'small', 'free']) LIMS.forEach((limitations, i) => {
    const o = { gender, level, daysPerWeek, limitations, equipment: PRESET[pre], goal: ['fitness', 'glutes', 'muscle', 'fat_loss'][(i + daysPerWeek) % 4], minutes: [45, 60, 30][i % 3], seed: 100 + i };
    jobs.push(() => checkProgram(o, pre));
  });
// Bỏ lần lượt từng dụng cụ của từng bộ, và bỏ từng cặp ở phòng nhỏ
for (const pre of ['full', 'small', 'free']) PRESET[pre].forEach((gone, i) => {
  for (const gender of ['male', 'female']) for (const [level, daysPerWeek] of [['beginner', 3], ['beginner', 4], ['novice', 5], ['intermediate', 6]]) {
    const o = { gender, level, daysPerWeek, goal: ['fitness', 'muscle', 'fat_loss', 'glutes'][(i + daysPerWeek) % 4], equipment: PRESET[pre].filter(x => x !== gone), seed: 300 + i };
    jobs.push(() => checkProgram(o, `${pre} bỏ ${gone}`));
  }
});
PRESET.small.forEach((a, i) => PRESET.small.slice(i + 1).forEach((b, j) => jobs.push(() =>
  checkProgram({ equipment: PRESET.small.filter(x => x !== a && x !== b), gender: j % 2 ? 'male' : 'female', daysPerWeek: 3 + ((i + j) % 4), seed: i * 20 + j }, `small bỏ ${a}+${b}`))));
// Ngày tập liền nhau
for (const trainingDays of [[1, 2, 3], [5, 6, 0], [1, 2, 3, 4], [0, 1, 2, 3, 4]]) for (const gender of ['male', 'female'])
  jobs.push(() => checkProgram({ gender, trainingDays, daysPerWeek: trainingDays.length, goal: 'muscle', level: 'novice' }, 'ngày liền'));
let e = 0;
for (const gender of ['male', 'female']) for (const goal of ['fat_loss', 'muscle', 'fitness', 'glutes']) for (const level of ['beginner', 'novice', 'intermediate']) for (const daysPerWeek of [3, 4, 5, 6]) {
  const pre = ['full', 'small', 'free'][e++ % 3];
  jobs.push(() => editChecks({ gender, goal, level, daysPerWeek, equipment: PRESET[pre], seed: e }, pre));
}
jobs.push(dataChecks, weightChecks, swapSurvivesRebuild, homeChecks, ...genderChecks());

const t0 = Date.now();
jobs.forEach((job, i) => { if (i % PARTS === PART - 1) job(); });
if (argv.includes('--used')) console.log(`USED ${JSON.stringify([...usedNames])}\nMOST ${JSON.stringify(most)}`);

console.log(`[phần ${PART}/${PARTS}${argv.includes('--all-ready') ? ', mọi bài sẵn sàng' : ''}] ${programs} lịch gym, ${checks} kiểm tra, ${((Date.now() - t0) / 1000).toFixed(1)} giây`);
if (failures) {
  console.error(`${failures} LỖI:`);
  Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([m, n]) => console.error(`  ${n}× ${m}`));
  samples.forEach(s => console.error(' - ' + s));
  process.exit(1);
}
console.log('KẾT QUẢ: 0 lỗi!');
}
