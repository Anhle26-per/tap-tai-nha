/* Kiểm thử bắt buộc cho bộ tạo lịch tập (app/generator.js).
 * Chạy: node tools/test_generator.js (không cần cài gói npm).
 * Kiểm tra đủ 13 bất biến trong docs/THIET_KE_BO_TAO_LICH.md mục 9.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const dataCode = fs.readFileSync(path.join(ROOT, 'app', 'data.js'), 'utf8');
const genCode = fs.readFileSync(path.join(ROOT, 'app', 'generator.js'), 'utf8');

const sandbox = { window: {}, console, Date, Math, Set, Map, Array, Object, Number, String, JSON, RegExp, Infinity, isNaN, parseInt, parseFloat };
vm.createContext(sandbox);
vm.runInContext(dataCode, sandbox);
vm.runInContext(genCode, sandbox);

const DATA = sandbox.window.APP_DATA;
const G = sandbox.window.Generator;
const CATALOG = DATA.catalog;
const RULES = DATA.program_rules;
const WEIGHTS = DATA.weights;

const GENDERS = ['male', 'female'];
const GOALS = ['fat_loss', 'muscle', 'fitness', 'glutes'];
const DURATIONS = [4, 13, 26, 52];
const DPWS = [3, 4, 5, 6];
const EQUIP_SETS = [
  { id: 'bw', eq: ['bodyweight'] },
  { id: 'db1', eq: ['bodyweight', 'mat', 'dumbbell', 'bench'] },
  { id: 'full', eq: ['bodyweight', 'mat', 'dumbbell', 'dumbbell_pair', 'barbell', 'bench', 'band', 'pullup_bar'] },
];
const BMIS = [
  { id: 'bmi20', weightKg: 58, heightCm: 170 },
  { id: 'bmi31', weightKg: 90, heightCm: 170 },
];

const pad = n => String(n).padStart(2, '0');
const addDays = (s, n) => {
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + n);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
};
const dowOf = s => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};

const PUSH_PATS = new Set(['horizontal_push', 'vertical_push']);
const PULL_PATS = new Set(['horizontal_pull', 'vertical_pull', 'rear_delt']);
const LOWER_PATS = new Set(['squat', 'hinge', 'lunge', 'glute_bridge', 'hip_abduction', 'glute_iso', 'calf']);
const LEG_CORE_PATS = new Set(['squat', 'hinge', 'lunge']);

let tested = 0;
let failures = 0;
const sampleErrors = [];

function fail(tag, msg) {
  failures++;
  if (sampleErrors.length < 30) sampleErrors.push(`[${tag}] ${msg}`);
}

function checkProgram(params, eqId, extraTag = '') {
  tested++;
  const tag = `${params.gender}/${params.goal}/${params.weeks}w/${params.daysPerWeek}d/${eqId}/bmi${Math.round(G.calcBMI(params.weightKg, params.heightCm))}${extraTag}`;
  const prog = G.createProgram(params, CATALOG, RULES);
  const eqSet = new Set(params.equipment);
  const excludedSet = new Set(params.excluded || []);
  const lims = params.limitations || [];

  // 5. Determinism
  const prog2 = G.createProgram(params, CATALOG, RULES);
  if (JSON.stringify(prog.blocks.map(b => b.picks)) !== JSON.stringify(prog2.blocks.map(b => b.picks))) {
    fail(tag, 'Không xác định khi cùng params và seed');
  }

  // 7. End date = startDate + weeks * 7 - 1
  const expectedEnd = addDays(params.startDate, params.weeks * 7 - 1);
  if (prog.endDate !== expectedEnd) {
    fail(tag, `endDate ${prog.endDate} != ${expectedEnd}`);
  }

  // Check each week in block 0 + deload/last week
  const weekToCheck = new Set([1, 2]);
  if (params.weeks > 4) { weekToCheck.add(3); weekToCheck.add(4); }
  else { weekToCheck.add(4); }
  if (params.weeks >= 8) { weekToCheck.add(7); weekToCheck.add(8); }
  if (params.weeks >= 12) { weekToCheck.add(11); weekToCheck.add(12); }
  weekToCheck.add(params.weeks);

  // Build week 1 for invariants 1, 2, 4, 6, 9, 10, 11, 12
  let pushTotal = 0;
  let pullTotal = 0;
  let hasPush = false, hasPull = false, hasLeg = false, hasAbs = false;
  let hiImpactDays = [];
  const dayHeavyMuscles = {}; // dow -> Set(muscles >= 4 direct sets)
  let prevSetsW3 = null, setsW4 = null;

  for (const w of weekToCheck) {
    const wStart = addDays(params.startDate, (w - 1) * 7);
    let activeCount = 0;
    let totalWeekSets = 0;
    let anyDeload = false;
    let anyTest = false;

    for (let offset = 0; offset < 7; offset++) {
      const d = addDays(wStart, offset);
      const day = G.buildDay(prog, d, CATALOG, RULES, WEIGHTS);
      if (!day) { fail(tag, `buildDay trả null cho ${d}`); continue; }

      // 6. Required day fields
      if (!day.session || !day.title || !Array.isArray(day.blocks) || !day.phase || !day.week) {
        fail(tag, `buildDay thiếu trường bắt buộc tại ${d}`);
      }

      const dow = dowOf(d);
      const isTrainDow = params.trainingDays.includes(dow);
      if (isTrainDow) {
        if (day.session === 'Nghỉ') fail(tag, `Ngày tập T${dow} (${d}) lại bị xếp Nghỉ`);
        activeCount++;
      } else {
        if (day.session !== 'Nghỉ') fail(tag, `Ngày nghỉ T${dow} (${d}) lại có buổi ${day.session}`);
      }

      if (day.isDeload) anyDeload = true;
      if (day.isTestWeek) anyTest = true;

      if (day.session === 'Nghỉ') continue;

      const primDirect = {};
      let dayHighImpact = false;
      for (const b of day.blocks) {
        if (b.type !== 'exercise') continue;
        const v = b.one_dumbbell;
        if (!v || !v.name || typeof v.sets !== 'number') {
          fail(tag, `Block bài tập thiếu trường bắt buộc tại ${d}`);
          continue;
        }
        totalWeekSets += v.sets;
        const entry = CATALOG[v.name];
        if (!entry) { fail(tag, `Bài không có trong catalog: ${v.name}`); continue; }

        // 2. ready, requires, BMI >= 30 high impact
        if (!entry.ready) fail(tag, `Dùng bài chưa ready: ${v.name}`);
        if (!entry.requires.every(r => eqSet.has(r))) fail(tag, `Thiếu dụng cụ cho bài ${v.name}`);
        if (entry.impact === 'high' && (G.calcBMI(params.weightKg, params.heightCm) >= 30 || (params.age && params.age >= 50))) {
          fail(tag, `Dùng bài impact high khi BMI>=30 hoặc tuổi>=50: ${v.name}`);
        }
        if (entry.impact === 'high') dayHighImpact = true;

        // 12. limitations & excluded
        if (excludedSet.has(v.name)) fail(tag, `Bài bị loại trừ vẫn xuất hiện: ${v.name}`);
        if (lims.some(l => (entry.stress || []).includes(l))) {
          fail(tag, `Bài ${v.name} có stress trùng limitations [${lims.join(',')}]`);
        }

        if (w === 1) {
          if (PUSH_PATS.has(entry.pattern)) { pushTotal += v.sets; hasPush = true; }
          if (PULL_PATS.has(entry.pattern)) { pullTotal += v.sets; hasPull = true; }
          if (LEG_CORE_PATS.has(entry.pattern)) hasLeg = true;
          if (entry.muscle_groups && (entry.muscle_groups.primary || []).includes('abs')) hasAbs = true;
          for (const m of ((entry.muscle_groups && entry.muscle_groups.primary) || [])) {
            primDirect[m] = (primDirect[m] || 0) + v.sets;
          }
        }
      }

      if (w === 1) {
        if (dayHighImpact) hiImpactDays.push(dow);
        dayHeavyMuscles[dow] = new Set(Object.keys(primDirect).filter(m => primDirect[m] >= 4));
        // 11. Estimated minutes within minutes +/- 5 (bỏ qua nếu Đợt 1 tay không thiếu bài chân nên buổi quá ít bài)
        const skipTimeCheck = (eqId === 'bw' && day.blocks.filter(b => b.type === 'exercise').length < 3);
        if (!skipTimeCheck) {
          if (day.estimatedMinutes < params.minutes - 5 || day.estimatedMinutes > params.minutes + 5) {
            fail(tag, `Thời gian buổi ${day.title} (${day.estimatedMinutes}p) ngoài [${params.minutes - 5}, ${params.minutes + 5}]p`);
          }
        }
      }
    }

    // 1. daysPerWeek per week & >= 1 full rest day
    if (activeCount !== params.daysPerWeek) fail(tag, `Tuần ${w}: ${activeCount} buổi != ${params.daysPerWeek}`);
    if (activeCount >= 7) fail(tag, `Tuần ${w}: không có ngày nghỉ hẳn`);

    // 3. Deload positions
    const expectDeload = (params.weeks > 4) && (w % 4 === 0) && (w < params.weeks);
    if (anyDeload !== expectDeload) {
      fail(tag, `Tuần ${w}: isDeload=${anyDeload}, kỳ vọng ${expectDeload}`);
    }
    if (params.weeks === 4 && w === 4) {
      const expectTest = !(params.age !== null && params.age !== undefined && params.age < 18);
      if (anyTest !== expectTest) {
        fail(tag, `Lịch 4 tuần: kỳ vọng isTestWeek=${expectTest}, thực tế ${anyTest}`);
      }
    }
    if (w === 3) prevSetsW3 = totalWeekSets;
    if (w === 4) setsW4 = totalWeekSets;
  }

  // 3b. Deload week has strictly fewer sets than week 3
  if (params.weeks > 4 && prevSetsW3 !== null && setsW4 !== null && setsW4 >= prevSetsW3) {
    fail(tag, `Tuần 4 giảm tải (${setsW4} hiệp) không ít hơn tuần 3 (${prevSetsW3} hiệp)`);
  }

  // 4. Push, Pull, Leg, Abs presence (bw Đợt 1 chưa có bài chân ready nên chấp nhận nếu có warning)
  if (eqId !== 'bw' && lims.length === 0) {
    if (!hasPush) fail(tag, 'Tuần 1 thiếu bài đẩy');
    if (!hasPull) fail(tag, 'Tuần 1 thiếu bài kéo');
    if (!hasLeg) fail(tag, 'Tuần 1 thiếu bài chân (squat/hinge/lunge)');
    if (!hasAbs) fail(tag, 'Tuần 1 thiếu bài bụng');
  } else if (eqId === 'bw' && !hasLeg) {
    if (!prog.warnings.some(w => w.includes('chân'))) {
      fail(tag, 'Bộ tay không thiếu bài chân nhưng không ghi warning');
    }
  }

  // 9. No muscle >=4 direct sets on consecutive days (including Sun->Mon)
  for (let d = 0; d < 7; d++) {
    const a = dayHeavyMuscles[d];
    const b = dayHeavyMuscles[(d + 1) % 7];
    if (!a || !b) continue;
    for (const m of a) {
      if (b.has(m)) {
        fail(tag, `Nhóm cơ ${m} tập nặng >=4 hiệp 2 ngày liền nhau (T${d} → T${(d + 1) % 7})`);
      }
    }
  }
  // 9b. high impact <= 2 days/week and never consecutive
  if (hiImpactDays.length > 2) fail(tag, `Có ${hiImpactDays.length} buổi impact high (>2)`);
  for (let i = 0; i < hiImpactDays.length; i++) {
    for (let j = i + 1; j < hiImpactDays.length; j++) {
      const dist = Math.min(Math.abs(hiImpactDays[i] - hiImpactDays[j]), 7 - Math.abs(hiImpactDays[i] - hiImpactDays[j]));
      if (dist === 1) fail(tag, 'Hai buổi impact high liền nhau');
    }
  }

  // 10. Total pull sets >= total push sets (khi có bài kéo/đẩy)
  if (hasPull && hasPush && pullTotal < pushTotal) {
    fail(tag, `Tổng hiệp kéo (${pullTotal}) < tổng hiệp đẩy (${pushTotal})`);
  }
}

// === Chạy toàn bộ 768 tổ hợp chính ===
for (const gender of GENDERS) {
  for (const goal of GOALS) {
    for (const weeks of DURATIONS) {
      for (const daysPerWeek of DPWS) {
        for (const eq of EQUIP_SETS) {
          for (const bmi of BMIS) {
            checkProgram({
              name: 'Test',
              startDate: '2027-02-08',
              weeks,
              gender,
              weightKg: bmi.weightKg,
              heightCm: bmi.heightCm,
              level: 'beginner',
              goal,
              daysPerWeek,
              trainingDays: RULES.defaultTrainingDays[String(daysPerWeek)],
              minutes: daysPerWeek >= 5 ? 45 : (goal === 'fat_loss' && bmi.id === 'bmi31' ? 30 : 45),
              equipment: eq.eq,
              maxDumbbellKg: 14.5,
              seed: 12345,
            }, eq.id);
          }
        }
      }
    }
  }
}

// === Kiểm thử bổ sung: 30p & 60p, limitations, excluded, 3 ngày liền, age 55 & 16, focus ===
for (const minutes of [30, 60]) {
  for (const goal of GOALS) {
    checkProgram({
      startDate: '2027-02-08', weeks: 13, gender: 'male', weightKg: 70, heightCm: 170,
      level: 'novice', goal, daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
      minutes, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, seed: 99,
    }, 'full', `/m${minutes}`);
  }
}
for (const lim of [['knee'], ['lower_back'], ['shoulder'], ['wrist'], ['knee', 'lower_back']]) {
  checkProgram({
    startDate: '2027-02-08', weeks: 13, gender: 'female', weightKg: 60, heightCm: 160,
    level: 'beginner', goal: 'glutes', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
    minutes: 45, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 12, limitations: lim, seed: 42,
  }, 'full', `/lim-${lim.join('+')}`);
}
checkProgram({
  startDate: '2027-02-08', weeks: 13, gender: 'male', weightKg: 72, heightCm: 172,
  level: 'beginner', goal: 'muscle', daysPerWeek: 3, trainingDays: [1, 2, 3],
  minutes: 45, equipment: EQUIP_SETS[1].eq, maxDumbbellKg: 14.5,
  excluded: ['Goblet squat', 'Floor press 1 tay'], focus: ['chest', 'arms'], seed: 77,
}, 'db1', '/consec-excl-focus');

checkProgram({
  startDate: '2027-02-08', weeks: 13, gender: 'male', weightKg: 68, heightCm: 168,
  level: 'intermediate', goal: 'fitness', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 45, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, age: 55, seed: 55,
}, 'full', '/age55');

checkProgram({
  startDate: '2027-02-08', weeks: 4, gender: 'male', weightKg: 60, heightCm: 168,
  level: 'intermediate', goal: 'muscle', daysPerWeek: 3, trainingDays: [1, 3, 5],
  minutes: 45, equipment: EQUIP_SETS[1].eq, maxDumbbellKg: 14.5, age: 16, seed: 16,
}, 'db1', '/age16');

// === Bất biến 13: So sánh 3 người cùng lựa chọn, chỉ khác cơ thể ===
const baseOpts = {
  startDate: '2027-02-08', weeks: 13, level: 'beginner', goal: 'fitness',
  daysPerWeek: 3, trainingDays: [1, 3, 5], minutes: 45,
  equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, seed: 7,
};
const p55 = Object.assign({}, baseOpts, { gender: 'male', weightKg: 55, heightCm: 170 });
const p100 = Object.assign({}, baseOpts, { gender: 'male', weightKg: 100, heightCm: 170 });
const pf50 = Object.assign({}, baseOpts, { gender: 'female', weightKg: 50, heightCm: 155 });

const h55 = G.startWeightHint('Goblet squat', p55, CATALOG, WEIGHTS);
const h100 = G.startWeightHint('Goblet squat', p100, CATALOG, WEIGHTS);
const hf50 = G.startWeightHint('Goblet squat', pf50, CATALOG, WEIGHTS);
if (h55 === h100 || h55 === hf50 || h100 === hf50) {
  fail('3-person', `Gợi ý tạ không khác nhau: ${h55} | ${h100} | ${hf50}`);
}

const push55 = G.startingPushup(p55, CATALOG).idealName;
const push100 = G.startingPushup(p100, CATALOG).idealName;
const pushf50 = G.startingPushup(pf50, CATALOG).idealName;
if (push55 !== 'Hít đất' || push100 !== 'Hít đất tựa bàn' || pushf50 !== 'Hít đất chống gối') {
  fail('3-person', `Hít đất khởi điểm sai: 55=${push55}, 100=${push100}, f50=${pushf50}`);
}

const pull55 = G.startingPullup(p55, CATALOG).idealName;
const pull100 = G.startingPullup(p100, CATALOG).idealName;
if (pull55 !== 'Kéo xà âm' || pull100 !== 'Treo xà co vai') {
  fail('3-person', `Xà đơn khởi điểm sai: 55=${pull55}, 100=${pull100}`);
}

const stepsFat95 = G.stepsTargetFor({ goal: 'fat_loss', weightKg: 95, heightCm: 170 }, 1);
const stepsFat55 = G.stepsTargetFor({ goal: 'fat_loss', weightKg: 55, heightCm: 170 }, 1);
if (stepsFat95 !== 6000 || stepsFat55 !== 9000) {
  fail('3-person', `Mục tiêu bước chân sai: 95kg=${stepsFat95}, 55kg=${stepsFat55}`);
}

// Check 3 consecutive days warning & light middle leg day
const pConsec = G.createProgram({
  startDate: '2027-02-08', weeks: 4, gender: 'male', weightKg: 70, heightCm: 170,
  level: 'beginner', goal: 'fitness', daysPerWeek: 3, trainingDays: [1, 2, 3],
  minutes: 45, equipment: EQUIP_SETS[1].eq, maxDumbbellKg: 14.5, seed: 11,
}, CATALOG, RULES);
if (!pConsec.warnings.some(w => w.includes('liên tiếp'))) {
  fail('consec', 'Chọn T2, T3, T4 phải có cảnh báo ngày liên tiếp');
}

// Check safe weight-change pace warning
const paceBad = G.checkGoalWeightPace({ weightKg: 70, weeks: 4 }, 60);
if (paceBad.ok) fail('pace', 'Cần cảnh báo khi giảm >1%/tuần');
const paceOk = G.checkGoalWeightPace({ weightKg: 70, weeks: 13 }, 67);
if (!paceOk.ok) fail('pace', 'Không nên cảnh báo khi giảm hợp lý');

// Check BMI < 18.5 + fat_loss gentle suggestion
const pThin = G.createProgram({
  startDate: '2027-02-08', weeks: 4, gender: 'male', weightKg: 50, heightCm: 175,
  level: 'beginner', goal: 'fat_loss', daysPerWeek: 3, trainingDays: [1, 3, 5],
  minutes: 45, equipment: EQUIP_SETS[1].eq, maxDumbbellKg: 14.5, seed: 1,
}, CATALOG, RULES);
if (!pThin.warnings.some(w => w.includes('Tăng cơ'))) {
  fail('thin', 'BMI < 18.5 + fat_loss phải có gợi ý nhẹ Tăng cơ / Khỏe và giữ dáng');
}

// === Bất biến 8: Khối lượng tuần nhóm focus >= không focus & không vượt trần mục 11.2 ===
const noFocus = G.createProgram({
  startDate: '2027-02-08', weeks: 13, gender: 'female', weightKg: 60, heightCm: 160,
  level: 'novice', goal: 'fitness', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 60, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, focus: [], seed: 21,
}, CATALOG, RULES);
const focusGlutes = G.createProgram({
  startDate: '2027-02-08', weeks: 13, gender: 'female', weightKg: 60, heightCm: 160,
  level: 'novice', goal: 'fitness', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 60, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, focus: ['glutes'], seed: 21,
}, CATALOG, RULES);
const vNo = G.computeWeeklyVolume(noFocus.blocks[0].sessions, CATALOG, noFocus.params, 3).vol;
const vGl = G.computeWeeklyVolume(focusGlutes.blocks[0].sessions, CATALOG, focusGlutes.params, 3).vol;
if (vGl.glutes < vNo.glutes) {
  fail('inv8-focus', `Khối lượng mông khi focus (${vGl.glutes}) < không focus (${vNo.glutes})`);
}
const focusChest = G.createProgram({
  startDate: '2027-02-08', weeks: 13, gender: 'male', weightKg: 70, heightCm: 170,
  level: 'novice', goal: 'muscle', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 60, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, focus: ['chest'], seed: 21,
}, CATALOG, RULES);
const baseMuscle = G.createProgram({
  startDate: '2027-02-08', weeks: 13, gender: 'male', weightKg: 70, heightCm: 170,
  level: 'novice', goal: 'muscle', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 60, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, focus: [], seed: 21,
}, CATALOG, RULES);
const vChBase = G.computeWeeklyVolume(baseMuscle.blocks[0].sessions, CATALOG, baseMuscle.params, 3).vol;
const vCh = G.computeWeeklyVolume(focusChest.blocks[0].sessions, CATALOG, focusChest.params, 3).vol;
if (vCh.chest < vChBase.chest) {
  fail('inv8-chest', `Khối lượng ngực khi focus (${vCh.chest}) < không focus (${vChBase.chest})`);
}

// === Kiểm tra swapCandidates ===
const sKey0 = Object.keys(focusChest.blocks[0].sessions)[0];
const slot0 = focusChest.blocks[0].sessions[sKey0][0];
const swCands = G.swapCandidates(focusChest, 0, sKey0, 0, CATALOG, RULES, { excluded: [] });
const targetPat0 = slot0.slotPattern || slot0.pattern;
for (const c of swCands) {
  const e = CATALOG[c.name];
  if (!e || e.pattern !== targetPat0) fail('swap', `Ứng viên ${c.name} sai pattern (${e && e.pattern} != ${targetPat0})`);
  if (!e.requires.every(r => focusChest.params.equipment.includes(r))) fail('swap', `Ứng viên ${c.name} thiếu dụng cụ`);
}
// Kiểm tra loại trừ trong swapCandidates
if (swCands.length) {
  const exclName = swCands[0].name;
  const swAfter = G.swapCandidates(focusChest, 0, sKey0, 0, CATALOG, RULES, { excluded: [exclName] });
  if (swAfter.some(x => x.name === exclName)) fail('swap-excl', `Bài đã loại trừ ${exclName} vẫn hiện trong swapCandidates`);
}

console.log(`Đã kiểm tra ${tested} lịch tập + kiểm thử 3 người, chỗ đau, tuổi, bước chân, tốc độ đổi cân, focus & đổi bài.`);
if (failures > 0) {
  console.error(`CÓ ${failures} LỖI:`);
  sampleErrors.forEach(e => console.error(' - ' + e));
  process.exit(1);
}
console.log('KẾT QUẢ: 0 lỗi!');
