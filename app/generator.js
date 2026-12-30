/* Bộ tạo lịch tập tùy biến (v3.0 — Đợt 1).
 * THUẦN HÀM: tuyệt đối không truy cập DOM hay localStorage.
 * Dùng chung cho cả trình duyệt (window.Generator) và Node test (tools/test_generator.js).
 */
(() => {
  'use strict';

  const LOWER_PATTERNS = new Set(['squat', 'hinge', 'lunge', 'glute_bridge', 'hip_abduction', 'glute_iso', 'calf']);
  const PUSH_PATTERNS = new Set(['horizontal_push', 'vertical_push']);
  const PULL_PATTERNS = new Set(['horizontal_pull', 'vertical_pull', 'rear_delt']);
  const CORE_PATTERNS = new Set(['core_anti_ext', 'core_anti_rot', 'core_rot', 'core_flex', 'core_anti_lat']);
  const HOLD_EXERCISES = new Set(['Plank', 'Plank nghiêng', 'Hollow hold', 'Treo xà co vai']);
  const AMRAP_EXERCISES = new Set(['Hít đất', 'Hít đất kim cương', 'Hít đất chống gối', 'Hít đất tựa bàn', 'Hít xà', 'Chống đẩy ghế']);

  // ===================== Ngày tháng (thuần) =====================
  const pad = n => String(n).padStart(2, '0');
  const parseISO = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return toISO(d); };
  const diffDays = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
  const dowOf = s => parseISO(s).getDay(); // 0=CN, 1=T2 ... 6=T7

  function snapToMonday(isoDate) {
    const d = parseISO(isoDate || '2027-02-08');
    const wd = d.getDay();
    if (wd === 1) return toISO(d);
    const add = wd === 0 ? 1 : (8 - wd);
    d.setDate(d.getDate() + add);
    return toISO(d);
  }

  function endDateOf(startDate, weeks) {
    return addDays(startDate, weeks * 7 - 1);
  }

  // ===================== PRNG có seed =====================
  function mulberry32(seed) {
    let a = (Number(seed) || 1) >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ===================== Cơ thể, dinh dưỡng, mục tiêu =====================
  function calcBMI(weightKg, heightCm) {
    const w = Number(weightKg);
    const h = Number(heightCm) / 100;
    if (!w || !h || w <= 0 || h <= 0) return 22;
    return w / (h * h);
  }

  function roundTo(val, step) {
    return Math.round(val / step) * step;
  }

  function nutritionTargets(params = {}) {
    const w = Number(params.weightKg) || 65;
    const h = Number(params.heightCm) || 168;
    const bmi = calcBMI(w, h);
    const refW = bmi >= 27.5 ? 25 * Math.pow(h / 100, 2) : w;
    const goal = params.goal || 'fitness';
    const mult = goal === 'fat_loss' ? 2.0 : ((goal === 'muscle' || goal === 'glutes') ? 1.8 : 1.6);
    const proteinG = Math.max(50, roundTo(refW * mult, 5));
    const waterMl = Math.max(1500, roundTo(w * 35, 250));
    return { proteinG, waterMl };
  }

  function maxSetsFor(name, catalog) {
    const e = catalog && catalog[name];
    if (e && (e.kind === 'core' || e.kind === 'isolation')) return 4;
    return 5;
  }

  function goalWeightTarget(params = {}) {
    const w = Number(params.weightKg);
    if (!w || w <= 0) return null;
    const weeks = Number(params.weeks) || 13;
    const goal = params.goal || 'fitness';
    if (goal === 'fat_loss') {
      const loss = Math.min(w * 0.08, 0.25 * weeks);
      return Math.round((w - loss) * 10) / 10;
    }
    if (goal === 'muscle') {
      return Math.round((w + 0.15 * weeks) * 10) / 10;
    }
    return Math.round(w * 10) / 10;
  }

  function checkGoalWeightPace(params = {}, targetKg) {
    const w = Number(params.weightKg);
    const t = Number(targetKg);
    const weeks = Math.max(1, Number(params.weeks) || 13);
    if (!w || !t || w <= 0 || t <= 0) return { ok: true, suggestedKg: null, message: '' };
    const diff = t - w; // âm = giảm, dương = tăng
    const weeklyPct = Math.abs(diff) / w / weeks;
    const suggestedKg = goalWeightTarget(params);
    if (diff < 0 && weeklyPct > 0.01) {
      return {
        ok: false,
        suggestedKg,
        message: `Mục tiêu giảm hơi gấp (>1%/tuần), nên đặt khoảng ${String(suggestedKg).replace('.', ',')} kg.`,
      };
    }
    if (diff > 0 && weeklyPct > 0.005) {
      return {
        ok: false,
        suggestedKg,
        message: `Mục tiêu tăng hơi gấp (>0,5%/tuần), nên đặt khoảng ${String(suggestedKg).replace('.', ',')} kg.`,
      };
    }
    return { ok: true, suggestedKg, message: '' };
  }

  function stepsTargetFor(params = {}, weekNum = 1) {
    const goal = params.goal || 'fitness';
    const bmi = calcBMI(params.weightKg, params.heightCm);
    if (goal === 'fat_loss') {
      if (bmi >= 30) {
        return Math.min(10000, 6000 + Math.max(0, weekNum - 1) * 500);
      }
      return 9000;
    }
    return 7500;
  }

  function formatSteps(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function effectiveLevel(params = {}) {
    const lv = params.level || 'beginner';
    if (params.age !== null && params.age !== undefined && params.age !== '' && Number(params.age) < 18 && lv === 'intermediate') {
      return 'novice';
    }
    return lv;
  }

  function levelMaxNum(level) {
    return level === 'intermediate' ? 3 : (level === 'novice' ? 2 : 1);
  }

  function levelFactor(level) {
    return level === 'intermediate' ? 1.3 : (level === 'novice' ? 1.15 : 1.0);
  }

  function hasLimitation(params, stress) {
    return Array.isArray(params.limitations) && params.limitations.includes(stress);
  }

  function maxConsecutiveDays(days) {
    if (!days || !days.length) return 0;
    const set = new Set(days);
    let best = 0;
    for (let start = 0; start < 7; start++) {
      if (!set.has(start)) continue;
      let len = 0;
      for (let k = 0; k < 7; k++) {
        if (set.has((start + k) % 7)) len++;
        else break;
      }
      if (len > best) best = len;
    }
    return best;
  }

  // ===================== Gợi ý bài khởi điểm theo BMI/cân nặng (mục 11.5) =====================
  function startingPushup(params = {}, catalog = {}) {
    const bmi = calcBMI(params.weightKg, params.heightCm);
    const isFemBeg = params.gender === 'female' && effectiveLevel(params) === 'beginner';
    let idealName = 'Hít đất';
    if (bmi >= 30) idealName = 'Hít đất tựa bàn';
    else if (bmi >= 25 || isFemBeg) idealName = 'Hít đất chống gối';

    const ideal = catalog[idealName];
    if (ideal && ideal.ready) {
      return { idealName, chosenName: idealName, isReady: true, warning: null };
    }
    const fallback = (catalog['Hít đất'] && catalog['Hít đất'].ready) ? 'Hít đất' : null;
    const warning = idealName !== fallback
      ? `Bài hít đất khởi điểm gợi ý "${idealName}" chưa sẵn sàng trong thư viện Đợt 1 — tạm dùng "${fallback || 'bài đẩy khác'}" (có thể chống tay lên bàn/chống gối cho vừa sức).`
      : null;
    return { idealName, chosenName: fallback, isReady: false, warning };
  }

  function startingPullup(params = {}, catalog = {}) {
    const bmi = calcBMI(params.weightKg, params.heightCm);
    const w = Number(params.weightKg) || 65;
    const lv = effectiveLevel(params);
    let idealName = 'Kéo xà âm';
    if (bmi >= 27.5 || w >= 85) idealName = 'Treo xà co vai';
    else if (lv === 'intermediate' && bmi < 25) idealName = 'Hít xà';
    else if (lv === 'beginner') idealName = 'Kéo xà âm';

    const ideal = catalog[idealName];
    if (ideal && ideal.ready) {
      return { idealName, chosenName: idealName, isReady: true, warning: null };
    }
    const eq = new Set(params.equipment || ['bodyweight']);
    const hasBar = eq.has('pullup_bar');
    const warning = hasBar
      ? `Bài xà đơn gợi ý "${idealName}" chưa sẵn sàng trong thư viện Đợt 1 — tạm thay bằng bài kéo lưng hiện có.`
      : null;
    return { idealName, chosenName: null, isReady: false, warning };
  }

  // ===================== Gợi ý mức tạ theo cân nặng (mục 5 & 11.4) =====================
  function floorToStep(rawKg, steps, maxCap) {
    const cap = Number(maxCap) > 0 ? Number(maxCap) : Infinity;
    const target = Math.min(rawKg, cap);
    let picked = null;
    for (const s of steps) {
      if (s.kg <= target + 1e-6) picked = s.kg;
    }
    if (picked === null && steps.length) picked = steps[0].kg;
    return picked;
  }

  function formatKg(n) {
    return String(Math.round(n * 100) / 100).replace('.', ',');
  }

  function startWeightHint(name, params = {}, catalog = {}, weights = null) {
    const entry = catalog[name];
    if (!entry || !entry.start_ratio) return null;
    const w = Number(params.weightKg);
    if (!w || w <= 0) return null;
    const isLower = LOWER_PATTERNS.has(entry.pattern);
    const genderFactor = params.gender === 'female' ? (isLower ? 0.8 : 0.6) : 1.0;
    const lv = effectiveLevel(params);
    const lvFactor = levelFactor(lv);
    const ageFactor = (params.age !== null && params.age !== undefined && params.age !== '' && Number(params.age) < 18) ? 0.8 : 1.0;
    const rawKg = entry.start_ratio * w * genderFactor * lvFactor * ageFactor;
    if (isGym(params)) return gymWeightHint(entry, rawKg, params);

    const isBarbell = entry.requires && entry.requires.includes('barbell');
    const maxDb = Number(params.maxDumbbellKg) || (weights && weights.max_kg) || 14.5;
    if (isBarbell) {
      const rounded = Math.max(5, Math.floor(rawKg / 2.5) * 2.5);
      return `Gợi ý thử: ${formatKg(rounded)} kg (tổng tạ đòn). Hiệp đầu thấy nặng quá thì giảm 1 nấc.`;
    }
    const steps = (weights && Array.isArray(weights.steps) && weights.steps.length)
      ? weights.steps
      : [{ kg: 2.5 }, { kg: 3 }, { kg: 4 }, { kg: 5 }, { kg: 5.5 }, { kg: 6.5 }, { kg: 7 }, { kg: 7.5 }, { kg: 8 }, { kg: 9 }, { kg: 9.5 }, { kg: 10.5 }, { kg: 11.5 }, { kg: 12 }, { kg: 14.5 }];
    const picked = floorToStep(rawKg, steps, maxDb);
    if (rawKg >= maxDb - 0.01 && picked >= Math.min(maxDb, steps[steps.length - 1].kg) - 0.01) {
      return `Gợi ý thử: ${formatKg(picked)} kg — dùng tạ nặng nhất, làm chậm 3 giây lúc hạ.`;
    }
    return `Gợi ý thử: ${formatKg(picked)} kg. Hiệp đầu thấy nặng quá thì giảm 1 nấc.`;
  }

  // ===================== Lọc & chấm điểm bài =====================
  function normalizeEquipment(eq) {
    const set = new Set(Array.isArray(eq) ? eq : []);
    set.add('bodyweight');
    return set;
  }

  function hasAllRequires(entry, eqSet) {
    return (entry.requires || []).every(r => eqSet.has(r));
  }

  function isExcluded(name, excludedSet) {
    return excludedSet && excludedSet.has(name);
  }

  function isStressBlocked(entry, limitations) {
    if (!Array.isArray(limitations) || !limitations.length) return false;
    return (entry.stress || []).some(s => limitations.includes(s));
  }

  function isHighImpactBlocked(entry, params, blockIndex) {
    if (entry.impact !== 'high') return false;
    const bmi = calcBMI(params.weightKg, params.heightCm);
    if (bmi >= 30) return true;
    if (bmi >= 27.5 && blockIndex === 0) return true;
    if (params.age !== null && params.age !== undefined && params.age !== '' && Number(params.age) >= 50) return true;
    return false;
  }

  function isEligible(name, entry, pattern, params, eqSet, excludedSet, blockIndex, strictLevel) {
    if (!entry || !entry.ready) return false;
    if (entry.place === 'gym' && params.place !== 'gym') return false;      // bài phòng gym không lọt vào lịch tại nhà
    if (pattern && entry.pattern !== pattern) return false;
    if (!hasAllRequires(entry, eqSet)) return false;
    if (isExcluded(name, excludedSet)) return false;
    if (isStressBlocked(entry, params.limitations)) return false;
    if (isHighImpactBlocked(entry, params, blockIndex)) return false;
    const maxLv = levelMaxNum(effectiveLevel(params));
    if (strictLevel) {
      if (effectiveLevel(params) === 'beginner' && blockIndex === 0 && entry.level > 1) return false;
      if (entry.level > maxLv) return false;
    } else if (entry.level > maxLv + 1) {
      return false;
    }
    return true;
  }

  function scoreExercise(name, entry, params, eqSet, prevBlockUsed, rng) {
    let score = 0;
    const hasWeights = eqSet.has('dumbbell') || eqSet.has('dumbbell_pair') || eqSet.has('barbell');
    if (hasWeights && (entry.requires || []).some(r => r === 'dumbbell' || r === 'dumbbell_pair' || r === 'barbell')) {
      score += 2;
    }
    const maxLv = levelMaxNum(effectiveLevel(params));
    if (entry.level === maxLv) score += 1;
    if (params.gender === 'female' && ['glute_bridge', 'hip_abduction', 'glute_iso', 'lunge'].includes(entry.pattern)) {
      score += 1;
    }
    if (params.goal === 'glutes' && LOWER_PATTERNS.has(entry.pattern)) score += 2;
    if (params.goal === 'muscle' && entry.kind === 'compound') score += 1;
    if (Array.isArray(params.focus) && params.focus.length) {
      const mSet = new Set();
      params.focus.forEach(f => {
        if (f === 'arms') { mSet.add('biceps'); mSet.add('triceps'); }
        else if (f === 'legs') { mSet.add('quads'); mSet.add('hamstrings'); mSet.add('calves'); }
        else mSet.add(f);
      });
      if ((entry.muscle_groups && entry.muscle_groups.primary || []).some(m => mSet.has(m))) score += 2;
    }
    if (prevBlockUsed && prevBlockUsed.has(name) && entry.kind !== 'compound') {
      score -= 3;
    }
    // Nhiễu nhỏ theo seed để phá thế hòa một cách xác định
    score += rng() * 0.5;
    return score;
  }

  function pickForPatternList(patternSpec, params, catalog, rules, eqSet, excludedSet, blockIndex, sessionUsed, weekUsed, prevBlockUsed, rng, preferName = null) {
    if (isGym(params)) return pickForGym(patternSpec, params, catalog, rules, eqSet, excludedSet, blockIndex, sessionUsed, weekUsed, prevBlockUsed, rng, preferName);
    if (preferName && catalog[preferName]) {
      const e = catalog[preferName];
      if (!sessionUsed.has(preferName) && isEligible(preferName, e, null, params, eqSet, excludedSet, blockIndex, false)) {
        return { name: preferName, pattern: e.pattern, usedFallback: false };
      }
    }
    const primaries = String(patternSpec).split('|').map(s => s.trim()).filter(Boolean);
    const expanded = [];
    const seenPat = new Set();
    const pushPat = (p, isFb) => { if (!seenPat.has(p)) { seenPat.add(p); expanded.push({ p, isFb }); } };
    primaries.forEach(p => pushPat(p, false));
    // Không thêm fallback ở đây; thử primaries trước rồi mới tới fallback
    const tryCandidates = (p, strictLv, allowWeekDup) => {
      const cands = [];
      for (const [name, entry] of Object.entries(catalog)) {
        if (sessionUsed.has(name)) continue;
        if (!allowWeekDup && entry.kind !== 'compound' && weekUsed.has(name)) continue;
        if (isEligible(name, entry, p, params, eqSet, excludedSet, blockIndex, strictLv)) {
          cands.push({ name, entry, score: scoreExercise(name, entry, params, eqSet, prevBlockUsed, rng) });
        }
      }
      cands.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
      return cands[0] ? cands[0].name : null;
    };

    // 1. Thử pattern chính (ưu tiên không lặp trong tuần + strict level)
    for (const { p } of expanded) {
      const n = tryCandidates(p, true, false) || tryCandidates(p, true, true) || tryCandidates(p, false, false) || tryCandidates(p, false, true);
      if (n) return { name: n, pattern: p, usedFallback: false };
    }
    // 2. Thử fallback theo patternFallbacks
    const fbMap = (rules && rules.patternFallbacks) || {};
    for (const { p } of expanded) {
      for (const fb of (fbMap[p] || [])) {
        if (seenPat.has(fb)) continue;
        seenPat.add(fb);
        const n = tryCandidates(fb, true, false) || tryCandidates(fb, true, true) || tryCandidates(fb, false, false) || tryCandidates(fb, false, true);
        if (n) return { name: n, pattern: fb, usedFallback: true, wantedPattern: primaries[0] };
      }
    }
    return null;
  }

  // ===================== Phòng gym (params.place === 'gym') =====================
  // Mọi thứ riêng của phòng gym nằm ở đây; lịch tại nhà không đi qua các hàm này.
  const isGym = params => !!params && params.place === 'gym';
  const GYM_MACHINES = ['smith', 'chest_press', 'pec_deck', 'shoulder_press', 'lat_pulldown', 'seated_row', 'assisted_pullup', 'back_extension', 'leg_press', 'leg_curl', 'leg_extension', 'hip_abductor', 'calf_machine', 'leg_raise_station'];
  const GYM_CARDIO = ['treadmill', 'bike', 'rower', 'elliptical'];
  const GYM_ALL = ['dumbbell', 'dumbbell_pair', 'barbell', 'bench', 'band', 'pullup_bar', 'mat', 'rack', 'adjustable_bench', 'cable', ...GYM_MACHINES, ...GYM_CARDIO];
  // Nhóm mà bài nhiều khớp là bài chính, bài đơn khớp chỉ bổ trợ
  const GYM_BIG = new Set(['horizontal_push', 'vertical_push', 'horizontal_pull', 'vertical_pull', 'squat', 'hinge', 'lunge', 'glute_bridge']);
  const GYM_FOCUS_PATTERNS = {
    abs: ['core_anti_ext', 'core_flex', 'core_anti_lat', 'core_rot', 'core_anti_rot'], chest: ['horizontal_push'],
    back: ['vertical_pull', 'horizontal_pull', 'back_ext'], shoulders: ['lateral_delt', 'vertical_push', 'rear_delt'], arms: ['biceps', 'triceps'],
    glutes: ['glute_bridge', 'hip_abduction', 'glute_iso'], legs: ['squat', 'hinge', 'lunge', 'calf'],
  };

  // Có cặp tạ thì có 1 quả; ghế chỉnh dốc hạ phẳng được nên dùng thay ghế phẳng
  function gymEquipment(list) {
    const set = new Set(['bodyweight', ...(Array.isArray(list) ? list : GYM_ALL)]);
    if (set.has('dumbbell_pair')) set.add('dumbbell');
    if (set.has('adjustable_bench')) set.add('bench');
    return [...set];
  }

  function gearOf(entry) {
    const r = (entry && entry.requires) || [];
    if (r.includes('barbell')) return 'barbell';
    if (r.some(x => GYM_MACHINES.includes(x))) return 'machine';
    if (r.includes('cable')) return 'cable';
    if (r.includes('dumbbell_pair')) return 'pair';
    if (r.includes('dumbbell')) return 'single';
    if (r.includes('pullup_bar')) return 'bar';
    if (r.includes('band')) return 'band';
    return 'body';
  }

  // Người mới ưu tiên máy (đường tạ cố định, dễ làm đúng); tập lâu thì nghiêng dần về tạ tự do
  const GYM_GEAR_SCORE = {
    beginner: { machine: 4, cable: 3, pair: 2.5, single: 2, barbell: 1, bar: 1, band: 0, body: 0.5 },
    novice: { machine: 3, cable: 3, pair: 3, single: 1.5, barbell: 3, bar: 2.5, band: 0, body: 0 },
    intermediate: { machine: 2.5, cable: 3, pair: 3.5, single: 1, barbell: 4, bar: 3.5, band: -1, body: -1 },
  };

  function gymScore(name, entry, params, catalog) {
    const lv = effectiveLevel(params);
    const gear = gearOf(entry);
    let score = GYM_GEAR_SCORE[lv][gear];
    if (entry.kind === 'core' && gear === 'body') score = 2.5;             // bài bụng tay không vẫn tốt ở phòng gym
    if (entry.level === levelMaxNum(lv)) score += 0.5;
    if (entry.level > levelMaxNum(lv)) score -= 2;
    if (entry.impact === 'high') score -= 1;
    // Bài dùng sức nặng cơ thể: chọn mức vừa sức theo cân nặng, chiều cao (mục 11.5)
    if (['Hít đất', 'Hít đất chống gối', 'Hít đất tựa bàn'].includes(name) && name !== startingPushup(params, catalog).idealName) score -= 2;
    if (['Hít xà', 'Kéo xà âm', 'Treo xà co vai'].includes(name) && name !== startingPullup(params, catalog).idealName) score -= 3;
    return score;
  }

  /* patternSpec của phòng gym: "a|b" thử lần lượt; "a:iso" chỉ lấy bài đơn khớp của nhóm a.
   * Không ghi :iso thì bài nhiều khớp được ưu tiên, để máy đá đùi không chiếm chỗ bài chính. */
  function pickForGym(patternSpec, params, catalog, rules, eqSet, excludedSet, blockIndex, sessionUsed, weekUsed, prevBlockUsed, rng, preferName) {
    if (preferName && catalog[preferName] && !sessionUsed.has(preferName) &&
        isEligible(preferName, catalog[preferName], null, params, eqSet, excludedSet, blockIndex, false)) {
      return { name: preferName, pattern: catalog[preferName].pattern, usedFallback: false };
    }
    const specs = String(patternSpec).split('|').map(s => s.trim()).filter(Boolean).map(s => ({ p: s.split(':')[0], iso: s.endsWith(':iso') }));
    const best = (p, iso, strict) => {
      let cands = Object.keys(catalog).filter(n => !sessionUsed.has(n) && isEligible(n, catalog[n], p, params, eqSet, excludedSet, blockIndex, strict));
      if (iso) cands = cands.filter(n => catalog[n].kind === 'isolation');
      else if (GYM_BIG.has(p) && cands.some(n => catalog[n].kind === 'compound')) cands = cands.filter(n => catalog[n].kind === 'compound');
      let top = null;
      for (const n of cands) {
        const e = catalog[n];
        let sc = gymScore(n, e, params, catalog) + rng() * 0.9;
        if (weekUsed && weekUsed.has(n)) sc -= e.kind === 'compound' ? 1.5 : 2.5;                 // trong tuần đổi bài cho đỡ chán
        if (prevBlockUsed && prevBlockUsed.has(n) && e.kind !== 'compound') sc -= 3;              // khối mới đổi bài phụ
        if (!top || sc > top.sc) top = { n, sc };
      }
      return top && top.n;
    };
    for (const strict of [true, false]) {
      for (const { p, iso } of specs) {
        const n = best(p, iso, strict);
        if (n) return { name: n, pattern: p, usedFallback: false };
      }
    }
    // Hết bài đúng nhóm: lấy nhóm gần nhất
    const fbMap = (rules && rules.patternFallbacks) || {};
    const tail = [];
    specs.forEach(({ p }) => { if (!tail.includes(p)) tail.push(p); });
    specs.forEach(({ p }) => (fbMap[p] || []).forEach(fb => { if (!tail.includes(fb)) tail.push(fb); }));
    for (const strict of [true, false]) {
      for (const p of tail) {
        const n = best(p, false, strict);
        if (n) return { name: n, pattern: p, usedFallback: !specs.some(x => x.p === p), wantedPattern: specs[0].p };
      }
    }
    return null;
  }

  // Cách chia buổi: mục tiêu trước, rồi vùng ưu tiên, sau cùng mới tới mặc định theo giới tính
  // upper: chia đều, nhỉnh thân trên (buổi chân nặng về đùi); lower: nhỉnh thân dưới, nặng về mông
  function bodyBias(params, table) {
    const has = list => (params.focus || []).some(f => list.includes(f));
    const torso = has(['chest', 'back', 'shoulders', 'arms']);
    if (has(['glutes']) && !torso) return 'lower';
    if (!has(['glutes']) && (torso || has(['legs']))) return 'upper';
    return (table && table[params.gender]) || 'upper';
  }

  function gymPlan(params, rules) {
    const dpw = String(params.daysPerWeek || 4);
    const bias = bodyBias(params, rules.gymBias);
    const splits = rules.gymSplits || {};
    const group = params.goal === 'glutes' ? splits.glutes : splits[bias];
    const special = splits[`${bias}_${params.goal}`];
    const sessions = (special && special[dpw]) || (group && group[dpw]) || splits.upper['4'];
    return { bias, sessions };
  }

  function gymTemplate(sessionKey, bias, params, rules, slotCount) {
    const T = rules.gymTemplates || {};
    const tpl = [...((T[bias] && T[bias][sessionKey]) || T.base[sessionKey] || T.base['Toàn thân A'])];
    // Vùng ưu tiên: đẩy ô của vùng đó lên trước để buổi ngắn không bị cắt mất (4 ô đầu là khung bắt buộc)
    const pats = new Set((params.focus || []).flatMap(f => GYM_FOCUS_PATTERNS[f] || []));
    if (!pats.size || slotCount <= 4) return tpl;
    const rest = tpl.slice(4);
    const hit = s => pats.has(s.split('|')[0].split(':')[0]);
    return [...tpl.slice(0, 4), ...rest.filter(hit), ...rest.filter(s => !hit(s))];
  }

  // Máy cardio dùng được, xếp theo mức hợp: đau gối thì ưu tiên xe đạp
  function gymCardioMachines(params, catalog, eqSet, excludedSet, blockIndex) {
    const order = hasLimitation(params, 'knee')
      ? ['Đạp xe tại chỗ', 'Máy trượt elip', 'Đi bộ dốc trên máy', 'Chèo thuyền máy']
      : ['Đi bộ dốc trên máy', 'Đạp xe tại chỗ', 'Máy trượt elip', 'Chèo thuyền máy'];
    const ok = strict => order.filter(n => isEligible(n, catalog[n], 'conditioning', params, eqSet, excludedSet, blockIndex, strict));
    return ok(true).length ? ok(true) : ok(false);
  }

  const isCardioMachine = (name, catalog) => {
    const e = catalog && catalog[name];
    return !!e && e.pattern === 'conditioning' && (e.requires || []).some(r => GYM_CARDIO.includes(r));
  };

  function gymWarmupCue(machine, minutes) {
    const EASY = {
      'Đi bộ dốc trên máy': 'đi bộ nhanh trên máy chạy bộ (5–6 km/h, dốc 1–2%)',
      'Đạp xe tại chỗ': 'đạp xe tại chỗ mức nhẹ',
      'Máy trượt elip': 'máy trượt elip mức nhẹ',
      'Chèo thuyền máy': 'chèo thuyền máy nhịp chậm, lực cản thấp',
    };
    const first = machine ? `${Math.max(4, minutes - 3)} phút ${EASY[machine]}` : `${Math.max(4, minutes - 3)} phút bước nâng gối tại chỗ, đánh tay đều`;
    return `${first} · xoay khớp vai, hông, cổ chân 1 phút · làm thử bài đầu tiên 1 hiệp 10 lần với khoảng 50% mức tạ, rồi 5 lần với khoảng 75%.`;
  }

  // Buổi quá giờ thì bỏ ô nào: bài đơn khớp trước, rồi nhóm đang có 2 bài trong buổi, sau cùng nhóm còn nhiều nhất trong tuần
  const gymGroup = p => (PUSH_PATTERNS.has(p) ? 'push' : PULL_PATTERNS.has(p) ? 'pull' : CORE_PATTERNS.has(p) ? 'core' : 'leg');
  function gymSlotToDrop(slots, sessionsByKey, catalog) {
    const grp = s => gymGroup(catalog[s.name].pattern);
    const count = (list, g) => list.filter(s => grp(s) === g).length;
    const all = Object.values(sessionsByKey).flat();
    const rev = slots.map((s, i) => ({ s, i })).reverse().filter(x => grp(x.s) !== 'core');
    const extra = rev.find(x => catalog[x.s.name].kind === 'isolation' && count(all, grp(x.s)) > 1) || rev.find(x => count(slots, grp(x.s)) > 1);
    const pick = extra || rev.filter(x => count(all, grp(x.s)) > 1).sort((a, b) => count(all, grp(b.s)) - count(all, grp(a.s)))[0];
    return pick ? pick.i : -1;
  }

  // Chốt cuối: tổng hiệp kéo không ít hơn đẩy (cả tuần làm quen lẫn tuần thường) mà buổi vẫn đúng giờ
  function gymEvenPull(orderedDays, scheduleByDow, sessionsByKey, finishersByKey, params, catalog) {
    const lo = Number(params.minutes || 45) - 5, hi = Number(params.minutes || 45) + 5;
    const keys = orderedDays.map(d => scheduleByDow[d]);
    const fits = k => { const m = estimateSlotListMinutes(sessionsByKey[k], params, catalog, finishersByKey[k] || 0); return m >= lo && m <= hi; };
    const isPush = s => PUSH_PATTERNS.has(catalog[s.name].pattern), isPull = s => PULL_PATTERNS.has(catalog[s.name].pattern);
    const heavyNext = (d, s) => (catalog[s.name].muscle_groups.primary || []).some(m => muscleHeavyOnAdjacent(m, d, orderedDays, scheduleByDow, sessionsByKey, catalog) &&
      sessionsByKey[scheduleByDow[d]].reduce((a, x) => a + ((catalog[x.name].muscle_groups.primary || []).includes(m) ? x.sets : 0), 0) >= 4);
    const chest = () => Object.values(sessionsByKey).flat().reduce((a, s) => a + (catalog[s.name].pattern === 'horizontal_push' ? s.sets : 0), 0);
    for (let guard = 0; guard < 20; guard++) {
      if ([1, 3].every(w => { const v = computeWeeklyVolume(sessionsByKey, catalog, params, w); return v.pullSets >= v.pushSets; })) return;
      // thử lần lượt: thêm 1 hiệp kéo · bớt 1 hiệp đẩy · đổi 1 hiệp đẩy lấy 1 hiệp kéo trong cùng buổi
      const tries = [];
      orderedDays.forEach((d, i) => {
        const k = keys[i], pulls = sessionsByKey[k].filter(isPull).sort((a, b) => a.sets - b.sets), pushes = sessionsByKey[k].filter(isPush).sort((a, b) => b.sets - a.sets || (catalog[a.name].pattern === 'horizontal_push') - (catalog[b.name].pattern === 'horizontal_push'));
        pulls.filter(s => s.sets < maxSetsFor(s.name, catalog)).forEach(s => tries.push([0, d, k, s, null]));
        pushes.filter(s => s.sets > 2).forEach(s => tries.push([1, d, k, null, s]));
        const give = pushes.find(s => s.sets > 1 && (catalog[s.name].pattern !== 'horizontal_push' || chest() > 2));
        if (pulls[0] && give && pulls[0].sets < maxSetsFor(pulls[0].name, catalog)) tries.push([2, d, k, pulls[0], give]);
        pushes.filter(s => s.sets === 2 && (catalog[s.name].pattern !== 'horizontal_push' || chest() > 2)).forEach(s => tries.push([3, d, k, null, s]));
      });
      const done = tries.sort((a, b) => a[0] - b[0]).some(([, d, k, plus, minus]) => {
        const was = fits(k);
        if (plus) plus.sets++;
        if (minus) minus.sets--;
        if ((fits(k) || !was) && !(plus && heavyNext(d, plus))) return true;
        if (plus) plus.sets--;
        if (minus) minus.sets++;
        return false;
      });
      if (!done) return;
    }
  }

  // Khoảng hiệp mỗi tuần của từng nhóm cơ (mục 11.2) → { chest: [sàn, trần], ... }
  function gymVolumeRange(params, rules) {
    const cfg = rules.weeklyVolume[effectiveLevel(params)];
    const fSet = focusMuscleSet(params);
    const out = {};
    for (const m of Object.keys(GYM_MUSCLE_SPECS)) {
      let [lo, hi] = fSet.has(m) ? cfg.focus : cfg.normal;
      if (params.goal === 'glutes' && (m === 'glutes' || m === 'hamstrings')) { lo = Math.max(lo, cfg.glutes[0]); hi = Math.max(hi, cfg.glutes[1]); }
      if (m === 'abs' && params.goal === 'fat_loss') hi += 2;
      out[m] = [lo, hi];
    }
    return out;
  }

  // Bài thêm cho nhóm cơ đang thiếu: chỉ lấy bài đơn khớp để không đội hiệp nhóm khác
  const GYM_MUSCLE_SPECS = {
    chest: ['horizontal_push:iso'], back: ['vertical_pull:iso', 'back_ext'], shoulders: ['lateral_delt', 'rear_delt'], biceps: ['biceps'], triceps: ['triceps'],
    quads: ['squat:iso'], hamstrings: ['hinge:iso'], glutes: ['hip_abduction', 'glute_iso'], calves: ['calf'], abs: ['core_anti_ext', 'core_flex', 'core_anti_lat', 'core_rot'],
  };
  const GYM_REGION_MUSCLES = {
    full: Object.keys(GYM_MUSCLE_SPECS), upper: ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'abs'], push: ['chest', 'shoulders', 'triceps', 'abs'],
    pull: ['back', 'shoulders', 'biceps', 'abs'], lower: ['quads', 'hamstrings', 'glutes', 'calves', 'abs'], cardio: ['abs'],
  };

  /* Đưa hiệp mỗi tuần của từng nhóm cơ về trong khoảng: bớt hiệp → đổi bài trùng sang nhóm đang thiếu → bỏ bài thừa,
   * rồi mới thêm hiệp hoặc bài cho nhóm còn thiếu nếu còn giờ. Mỗi bước chọn thay đổi làm điểm phạt giảm nhiều nhất. */
  function gymFitVolume(orderedDays, scheduleByDow, sessionsByKey, finishersByKey, params, catalog, rules, eqSet, excludedSet, blockIndex, prevBlockUsed, rng) {
    const range = gymVolumeRange(params, rules);
    range.calves[0] = 4;                                                         // bắp chân 1–2 bài mỗi tuần là đủ, không lấy chỗ của bài chính
    if (gymPlan(params, rules).bias === 'lower') range.glutes[0] = Math.max(range.glutes[0], range.glutes[1] - 2);      // lịch nghiêng thân dưới: mông gần trần
    const muscles = Object.keys(range);
    const target = Number(params.minutes) || 45;
    const beginner = effectiveLevel(params) === 'beginner';
    const w1 = n => (beginner && n > 2 ? n - 1 : n);
    const grp = s => gymGroup(catalog[s.name].pattern);
    const primary = name => catalog[name].muscle_groups.primary || [];
    const baseMin = estimateSlotListMinutes([], params, catalog, 0);
    const slotMin = s => (60 + s.sets * (setWorkSec(s, catalog[s.name]) + s.restSec)) / 60;
    const minutesOf = (key, slots) => baseMin + (finishersByKey[key] || 0) + slots.reduce((a, s) => a + slotMin(s), 0);

    // Điểm phạt: vượt trần nặng nhất, kế đến thiếu sàn, sau cùng là buổi còn thừa giờ
    const tally = { vol: Object.fromEntries(muscles.map(m => [m, 0])), p3: 0, l3: 0, p1: 0, l1: 0 };
    const add = (t, name, sets, sign) => {
      const e = catalog[name];
      primary(name).forEach(m => { t.vol[m] += sign * sets; });
      (e.muscle_groups.secondary || []).forEach(m => { t.vol[m] += sign * sets * 0.5; });
      if (PUSH_PATTERNS.has(e.pattern)) { t.p3 += sign * sets; t.p1 += sign * w1(sets); }
      if (PULL_PATTERNS.has(e.pattern)) { t.l3 += sign * sets; t.l1 += sign * w1(sets); }
    };
    const penalty = t => {
      let c = Math.max(0, t.p3 - t.l3) * 40 + Math.max(0, t.p1 - t.l1) * 40;
      for (const m of muscles) {
        const v = t.vol[m], [lo, hi] = range[m];
        if (v > hi) c += (v - hi) * 4 + Math.max(0, v - hi - 2) * 12;
        if (v < lo) c += (lo - v) * 1.2 + Math.max(0, lo / 2 - v) * 4;
      }
      return c;
    };
    Object.values(sessionsByKey).flat().forEach(s => add(tally, s.name, s.sets, 1));

    const days = orderedDays.map(d => {
      const key = scheduleByDow[d];
      const region = (rules.sessionRegion && rules.sessionRegion[key]) || 'full';
      const must = { full: ['push', 'pull', 'leg', 'core'], upper: ['push', 'pull', 'core'], push: ['push', 'core'], pull: ['pull', 'core'], lower: ['leg', 'core'], cardio: ['core'] }[region];
      return { d, key, region, must, slots: sessionsByKey[key], cache: {} };
    });
    // Bỏ được khi không phải bài mở đầu, không phải bài đẩy hay kéo duy nhất kiểu đó trong tuần, không phải bài duy nhất của nhóm bắt buộc trong buổi
    const onlyOne = s => Object.values(sessionsByKey).flat().filter(x => catalog[x.name].pattern === catalog[s.name].pattern).length < 2;
    const canDrop = (day, s) => day.slots.indexOf(s) > 0 && !(onlyOne(s) && ['push', 'pull'].includes(grp(s)) && catalog[s.name].kind === 'compound') && !(day.must.includes(grp(s)) && day.slots.filter(x => grp(x) === grp(s)).length < 2);
    // Bỏ bài chính, hoặc bài duy nhất của nhóm đó trong tuần, thì phải thật đáng
    const dropCost = s => (catalog[s.name].kind === 'compound' ? 5 : 2) + (onlyOne(s) ? 5 : 0);
    const tooHeavy = (day, name, more, without) => primary(name).some(m => muscleHeavyOnAdjacent(m, day.d, orderedDays, scheduleByDow, sessionsByKey, catalog) &&
      day.slots.reduce((a, x) => a + (x !== without && primary(x.name).includes(m) ? x.sets : 0), 0) + more >= 4);
    const offers = (day, without) => {                                           // bài có thể thêm vào buổi này, mỗi nhóm nhỏ một bài mỗi buổi
      const used = new Set(day.slots.map(s => s.name));
      const week = new Set(Object.values(sessionsByKey).flat().map(s => s.name));
      const out = [];
      for (const m of GYM_REGION_MUSCLES[day.region]) {
        if (tally.vol[m] + 2 > range[m][1]) continue;
        if (day.slots.filter(x => x !== without && primary(x.name).includes(m)).length >= (['chest', 'back', 'shoulders', 'abs'].includes(m) ? 2 : ['quads', 'hamstrings', 'glutes'].includes(m) ? 3 : 1)) continue;
        for (const spec of GYM_MUSCLE_SPECS[m]) {
          if (!(spec in day.cache)) {
            const got = pickForGym(spec, params, catalog, rules, eqSet, excludedSet, blockIndex, used, week, prevBlockUsed, rng, null);
            day.cache[spec] = got && !got.usedFallback && catalog[got.name].kind !== 'compound' ? got.name : null;
          }
          if (day.cache[spec]) out.push(day.cache[spec]);
        }
      }
      return out;
    };
    const makeSlot = (name, origIdx) => {
      const p = basePrescription(name, params, catalog, rules);
      return { name, pattern: catalog[name].pattern, slotPattern: catalog[name].pattern, sets: 2, reps_min: p.reps_min, reps_max: p.reps_max, reps_mode: p.reps_mode, restSec: p.restSec, origIdx };
    };

    // Bụng có mặt ở mọi buổi nên lịch dày dễ vượt trần: khi đó cho phép còn 1 hiệp
    const minSets = s => (grp(s) === 'core' && tally.vol.abs > range.abs[1] + 2 ? 1 : 2);
    const fewest = day => (day.region === 'cardio' ? 2 : target > 30 ? 4 : 3);
    const less = (day, s) => (s.sets > 2 ? 1 : day.slots.length > fewest(day) && canDrop(day, s) ? s.sets : 0);
    const cut = (day, s, n) => { if (s.sets > n) s.sets -= n; else { day.slots.splice(day.slots.indexOf(s), 1); day.cache = {}; } };
    const mostSets = s => (grp(s) !== 'core' ? 4 : Object.values(sessionsByKey).flat().some(x => x !== s && x.sets < 2 && grp(x) === 'core') ? 2 : 3);
    const stages = [
      day => day.slots.filter(s => s.sets > minSets(s)).map(s => ({ day, minus: [[s, 1]], run: () => { s.sets--; } })),
      day => day.slots.filter(s => canDrop(day, s)).flatMap(s => offers(day, s).filter(n => !tooHeavy(day, n, 2, s)).map(n => {
        const fresh = makeSlot(n, s.origIdx);
        return { day, minus: [[s, s.sets]], plus: [fresh, 2], shape: true, run: () => { day.slots[day.slots.indexOf(s)] = fresh; } };
      })),
      day => day.slots.filter(s => grp(s) === 'push' && less(day, s)).flatMap(s => days.flatMap(o => o.slots.filter(x => grp(x) === 'pull' && less(o, x)).map(x => {
        const a = less(day, s), b = less(o, x);
        return { day, minus: [[s, a], [x, b]], shape: a === s.sets || b === x.sets, run: () => { cut(day, s, a); cut(o, x, b); } };
      }))),                                                                      // bớt cùng lúc 1 đẩy và 1 kéo để giữ cân
      day => (day.slots.length > fewest(day) ? day.slots.filter(s => canDrop(day, s)) : []).map(s => ({ day, minus: [[s, s.sets]], shape: true, run: () => { day.slots.splice(day.slots.indexOf(s), 1); } })),
      day => day.slots.filter(s => s.sets < mostSets(s) && !tooHeavy(day, s.name, 1)).map(s => ({ day, plus: [s, 1], run: () => { s.sets++; } })),
      day => (day.slots.length < 7 ? offers(day) : []).filter(n => !tooHeavy(day, n, 2)).map(n => {
        const fresh = makeSlot(n, day.slots.length);
        return { day, plus: [fresh, 2], shape: true, run: () => { day.slots.push(fresh); } };
      }),
    ];
    const gain = mv => {
      const t = { ...tally, vol: { ...tally.vol } };
      let min = minutesOf(mv.day.key, mv.day.slots);
      const was = min;
      let cost = 0;
      for (const [s, n] of mv.minus || []) {
        add(t, s.name, s.sets, -1);
        if (s.sets > n) add(t, s.name, s.sets - n, 1);
        else cost += dropCost(s);
        if (mv.day.slots.includes(s)) min -= s.sets > n ? n * (slotMin(s) - 1) / s.sets : slotMin(s);
      }
      if (mv.plus) {
        const [s, n] = mv.plus;
        const old = mv.day.slots.includes(s) ? s.sets : 0;
        if (old) add(t, s.name, old, -1);
        add(t, s.name, old + n, 1);
        min += old ? n * (slotMin(s) - 1) / old : slotMin(s);
        if (min > was && min > target + 4) return null;
      }
      const idle = x => Math.max(0, target - 3 - x) * 0.15;                       // thừa giờ thì thêm hiệp cho nhóm chưa chạm trần
      return { t, by: penalty(tally) - penalty(t) + idle(was) - idle(min) - cost };
    };
    for (let guard = 0, at = 0; guard < 160 && at < stages.length; guard++) {
      let best = null;
      for (const day of days) for (const mv of stages[at](day)) {
        const g = gain(mv);
        if (g && g.by > 0.05 && (!best || g.by > best.g.by)) best = { mv, g };
      }
      if (!best) { at++; continue; }
      best.mv.run();
      Object.assign(tally, best.g.t);
      if (best.mv.shape) best.mv.day.cache = {};
      at = 0;
    }

    // Còn thừa giờ: nghỉ kỹ hơn giữa hiệp và thêm cardio nhẹ, không thêm hiệp nặng
    const machine = gymCardioMachines(params, catalog, eqSet, excludedSet, blockIndex).length > 0;
    const fill = rules.gymTimeFill[params.goal] || rules.gymTimeFill.fitness;
    for (const day of days) {
      day.slots.splice(0, day.slots.length, ...orderSessionSlots(day.slots, catalog));
      const lack = () => target - 4 - minutesOf(day.key, day.slots);
      const cardioTo = max => {
        const now = finishersByKey[day.key] || 0;
        if (lack() > 0 && now < max) finishersByKey[day.key] = Math.min(max, Math.max(4, now + Math.ceil(lack())));
      };
      const cap = machine ? fill.cardio : fill.circuit;
      cardioTo(cap[0]);
      for (let step = 0; step < 4 && lack() > 0; step++) {
        for (const s of day.slots) {
          const top = fill.rest[catalog[s.name].kind] || 60;
          if (lack() > 0 && s.restSec < top) s.restSec = Math.min(top, s.restSec + 15);
        }
      }
      cardioTo(day.region === 'cardio' ? cap[1] + 10 : cap[1]);
    }
  }

  // Buổi vẫn ngắn (hai tuần làm quen, hoặc hiệp đã đủ): khởi động, giãn cơ, cardio nhẹ dài thêm cho gần số phút đã chọn
  function gymTopUp(lack, warmup, cooldown, cardio, canCardio) {
    const out = { warmup, cooldown, cardio };
    const give = (k, max, least = 0) => {
      const n = Math.min(lack, max - out[k]);
      if (n <= 0) return;
      const to = Math.max(least, out[k] + n);
      lack -= to - out[k];
      out[k] = to;
    };
    give('cooldown', 8);
    give('warmup', warmup + 2);
    if (canCardio) give('cardio', Math.max(20, cardio), 4);
    give('cooldown', 12);
    give('warmup', warmup + 6);
    if (!canCardio && cardio > 0) give('cardio', 12);                            // không có máy: vòng 40/20 dài thêm chút là hết cách
    return out;
  }

  function gymWarnings(misses, params, catalog, rules, eqSet, excludedSet, blockIndex) {
    const lbl = p => (rules.gymPatternLabels && rules.gymPatternLabels[p]) || (rules.patternLabels && rules.patternLabels[p]) || p;
    const lines = { equipment: [], pain: [], excluded: [] };
    const limTxt = (params.limitations || []).map(l => (rules.limitationLabels && rules.limitationLabels[l]) || l).join(', ');
    for (const { want, got } of misses) {
      if (lbl(want) === (got && lbl(got))) continue;
      const free = Object.assign({}, params, { limitations: [] });
      const any = (pr, ex) => Object.keys(catalog).some(n => isEligible(n, catalog[n], want, pr, eqSet, ex, blockIndex, false));
      if (any(params, excludedSet)) continue;                                  // có bài, chỉ là buổi này đã dùng hết
      const why = any(params, new Set()) ? 'excluded' : (any(free, new Set()) ? 'pain' : 'equipment');
      const txt = got ? `${lbl(want)} (thay bằng bài ${lbl(got)})` : `${lbl(want)} (tạm bỏ)`;
      if (!lines[why].some(t => t.startsWith(`${lbl(want)} (`))) lines[why].push(txt);
    }
    const out = [];
    if (!eqSet.has('cable') && ![...GYM_MACHINES, 'dumbbell', 'barbell'].some(x => eqSet.has(x))) {
      out.push('Chưa chọn máy hay tạ nào nên lịch gần như chỉ có bài tay không. Bật thêm tạ đơn hoặc vài máy để tập đủ lưng, chân và tay.');
    } else if (lines.equipment.length) out.push(`Dụng cụ đang chọn chưa có bài cho: ${lines.equipment.join(', ')}. Có thêm máy hoặc tạ thì bật lên để lịch đủ hơn.`);
    if (lines.pain.length) out.push(`Vì đang đau ${limTxt}, lịch bỏ bài cho: ${lines.pain.join(', ')}.`);
    if (lines.excluded.length) out.push(`Bạn đã bỏ hết bài cho: ${lines.excluded.join(', ')}.`);
    return out;
  }

  // Nấc tạ phòng gym: tạ đơn 1 kg tới 10 kg rồi 2 kg; tạ đòn và máy 2,5 kg, bài chân lớn 5 kg
  function gymGrid(entry, params) {
    const gear = gearOf(entry);
    if (gear === 'single' || gear === 'pair') {
      const max = Number(params.maxDumbbellKg) > 0 ? Number(params.maxDumbbellKg) : 40;
      const out = [];
      for (let k = 1; k <= max + 1e-6; k += k < 10 ? 1 : 2) out.push(k);
      return out.length ? out : [1];
    }
    const lower = LOWER_PATTERNS.has(entry.pattern);
    const step = gear === 'cable' ? 2.5 : (lower ? 5 : 2.5);
    const min = gear === 'barbell' ? 10 : (gear === 'cable' ? 2.5 : 5);
    const out = [];
    for (let k = min; k <= 400; k += step) out.push(k);
    return out;
  }

  function gymWeightHint(entry, rawKg, params) {
    const gear = gearOf(entry);
    const grid = gymGrid(entry, params);
    const kg = grid.reduce((a, k, i) => (i && k - (k - grid[i - 1]) * 0.3 <= rawKg ? k : a), grid[0]);      // làm tròn xuống, thiếu chút xíu thì lấy nấc trên
    const head = `Gợi ý thử: ${formatKg(kg)} kg`;
    const tail = 'Hiệp đầu thấy nặng quá thì giảm 1 nấc.';
    if (gear === 'pair' || gear === 'single') {
      if (kg === grid[grid.length - 1] && rawKg >= kg) return `${head}, dùng tạ nặng nhất, làm chậm 3 giây lúc hạ.`;
      return `${head}${gear === 'pair' ? ' mỗi tay' : ''}. ${tail}`;
    }
    if (gear === 'barbell') return `${head} (tính cả thanh đòn${kg < 20 ? ', dùng thanh ngắn hoặc tạ đòn liền' : ', thanh dài thường 20 kg'}). ${tail}`;
    if (entry.requires.includes('smith')) return `${head} (tổng bánh tạ lắp thêm, chưa tính thanh). ${tail}`;
    return `${head} (số ghi trên máy). Mỗi máy nặng nhẹ khác nhau, hiệp đầu thấy nặng quá thì giảm 1 nấc.`;
  }

  /* Nấc tăng, giảm tạ của một bài ở nơi đang tập → { next, prev } (kg hoặc null).
   * Tại nhà: theo bảng ghép tạ weights.json như trước. Bài không ghi tạ: cả hai đều null. */
  function weightStep(name, kg, params, catalog, weights) {
    const none = { next: null, prev: null };
    const entry = catalog && catalog[name];
    const cur = Number(kg);
    if (!entry || !entry.start_ratio || kg === null || kg === undefined || kg === '' || !Number.isFinite(cur) || cur < 0) return none;
    const grid = isGym(params) ? gymGrid(entry, params) : ((weights && weights.steps) || []).map(s => s.kg);
    const up = grid.filter(k => k > cur + 0.01);
    const down = grid.filter(k => k < cur - 0.01);
    return { next: up.length ? up[0] : null, prev: down.length ? down[down.length - 1] : null };
  }

  // ===================== Xếp thứ tự bài trong buổi (mục 11.1) =====================
  function kindRank(entry) {
    if (!entry) return 9;
    if (entry.kind === 'compound') return 0;
    if (entry.kind === 'isolation') return 1;
    if (entry.kind === 'core') return 2;
    if (entry.kind === 'conditioning') return 3;
    return 4;
  }

  function orderSessionSlots(slots, catalog) {
    const sorted = [...slots].sort((a, b) => {
      const ra = kindRank(catalog[a.name]);
      const rb = kindRank(catalog[b.name]);
      if (ra !== rb) return ra - rb;
      return a.origIdx - b.origIdx;
    });
    // Cố gắng tránh hai bài liên tiếp cùng nhóm cơ chính trong cùng bậc kind
    for (let i = 1; i < sorted.length - 1; i++) {
      const prev = catalog[sorted[i - 1].name];
      const cur = catalog[sorted[i].name];
      if (!prev || !cur || prev.kind !== cur.kind) continue;
      const p0 = (prev.muscle_groups && prev.muscle_groups.primary && prev.muscle_groups.primary[0]) || '';
      const c0 = (cur.muscle_groups && cur.muscle_groups.primary && cur.muscle_groups.primary[0]) || '';
      if (p0 && p0 === c0) {
        for (let j = i + 1; j < sorted.length; j++) {
          const cand = catalog[sorted[j].name];
          if (!cand || cand.kind !== cur.kind) break;
          const j0 = (cand.muscle_groups && cand.muscle_groups.primary && cand.muscle_groups.primary[0]) || '';
          if (j0 !== p0) {
            const tmp = sorted[i]; sorted[i] = sorted[j]; sorted[j] = tmp;
            break;
          }
        }
      }
    }
    return sorted;
  }

  // ===================== Số hiệp, số lần, nghỉ cơ sở (mục 4.3) =====================
  function basePrescription(name, params, catalog, rules) {
    const entry = catalog[name];
    const goal = params.goal || 'fitness';
    const presc = (isGym(params) && rules && rules.gymPrescription && rules.gymPrescription[goal]) || (rules && rules.prescription && rules.prescription[goal]) || {};
    let p;
    if (entry.kind === 'core') p = presc.core || { sets: 3, reps_min: 12, reps_max: 15, rest: '45s' };
    else if (entry.kind === 'conditioning') p = { sets: 2, reps_min: 12, reps_max: 15, rest: '45s' };
    else if (entry.kind === 'compound') {
      if (goal === 'glutes') {
        p = LOWER_PATTERNS.has(entry.pattern)
          ? (presc.compound_lower || { sets: 4, reps_min: 10, reps_max: 15, rest: '75s' })
          : (presc.compound_upper || { sets: 3, reps_min: 10, reps_max: 12, rest: '75s' });
      } else {
        p = presc.compound || { sets: 3, reps_min: 10, reps_max: 12, rest: '75s' };
      }
    } else {
      p = presc.isolation || { sets: 3, reps_min: 12, reps_max: 15, rest: '60s' };
    }
    const onCardioMachine = isGym(params) && isCardioMachine(name, catalog);
    if (isGym(params) && Number(params.minutes) === 30) p = Object.assign({}, p, { rest: `${Math.min(parseInt(p.rest, 10) || 60, entry.kind === 'compound' ? 60 : 45)}s` });      // buổi 30 phút: nghỉ ngắn để đủ bài
    if (onCardioMachine) p = { sets: 2, reps_min: 180, reps_max: 240, rest: '60s' };      // 2 lượt 3–4 phút
    let restSec = parseInt(String(p.rest || '60'), 10) || 60;
    if (params.age !== null && params.age !== undefined && params.age !== '' && Number(params.age) >= 50) {
      restSec += 15;
    }
    const isHold = HOLD_EXERCISES.has(name);
    if (onCardioMachine) return { sets: p.sets, reps_min: p.reps_min, reps_max: p.reps_max, reps_mode: 'hold_sec', rest: `${restSec}s`, restSec };
    const isAmrap = AMRAP_EXERCISES.has(name);
    return {
      sets: p.sets,
      reps_min: isHold ? 30 : (isAmrap ? null : p.reps_min),
      reps_max: isHold ? 40 : (isAmrap ? null : p.reps_max),
      reps_mode: isHold ? 'hold_sec' : (isAmrap ? 'amrap_leave_in_reserve' : 'reps'),
      rest: `${restSec}s`,
      restSec,
    };
  }

  // ===================== Ước tính thời gian buổi (mục 11.3) =====================
  function parseRestSec(txt) {
    const m = String(txt || '').match(/(\d+)/);
    return m ? Number(m[1]) : 60;
  }

  // Số giây làm một hiệp (chưa tính nghỉ)
  function setWorkSec(v, entry) {
    const sides = (v.per_side || entry.per_side) ? 2 : 1;
    if (v.reps_mode === 'hold_sec' || HOLD_EXERCISES.has(v.name)) return (Number(v.reps_max) || 35) * sides;
    if (v.reps_mode === 'amrap_leave_in_reserve' || AMRAP_EXERCISES.has(v.name)) return 10 * 3;
    return (Number(v.reps_max) || Number(v.reps_min) || 12) * 3 * sides;
  }

  function estimateSessionMinutes(blocks, params = {}, catalog = {}) {
    let totalSec = 0;
    const hasWarm = blocks.some(b => b.type === 'warmup');
    const hasCool = blocks.some(b => b.type === 'cooldown');
    const defaultWarm = (params.age !== null && params.age !== undefined && params.age !== '' && Number(params.age) >= 50) ? 12 : 8;
    if (!hasWarm) totalSec += defaultWarm * 60;
    if (!hasCool) totalSec += 5 * 60;
    for (const b of blocks) {
      if (b.type === 'warmup' || b.type === 'cooldown') {
        totalSec += (Number(b.minutes) || 5) * 60;
      } else if (b.type === 'exercise') {
        const v = b.one_dumbbell || b.full_kit;
        if (!v) continue;
        const entry = catalog[v.name] || {};
        const sets = Number(v.sets) || 3;
        const workSec = setWorkSec(v, entry);
        const restSec = parseRestSec(v.rest);
        totalSec += 60 + sets * (workSec + restSec);
      } else if (b.type === 'circuit') {
        totalSec += (Number(b.estMinutes) || 7) * 60;
      } else if (b.type === 'cardio') {
        totalSec += (Number(b.minutes) || 7) * 60;
      } else if (b.type === 'abs') {
        totalSec += (Number(b.minutes) || 6) * 60;
      }
    }
    return Math.round(totalSec / 60);
  }

  function estimateSlotListMinutes(slots, params, catalog, finisherMin, weekNum = 1) {
    const isBegW1 = !isGym(params) && effectiveLevel(params) === 'beginner' && weekNum <= 2;      // phòng gym: cân giờ theo tuần thường, 2 tuần làm quen ngắn hơn
    const eqSet = normalizeEquipment(params.equipment);
    const hasTwoTiers = !isGym(params) && eqSet.has('dumbbell') && (eqSet.has('dumbbell_pair') || eqSet.has('barbell'));
    const excludedSet = new Set(Array.isArray(params.excluded) ? params.excluded : []);
    const fakeBlocks = slots.map(s => {
      const checkName = hasTwoTiers ? findAltVariant(s.name, 'one', params, catalog, eqSet, excludedSet, 0) : s.name;
      return {
        type: 'exercise',
        one_dumbbell: {
          name: checkName,
          sets: (isBegW1 && s.sets > 2) ? s.sets - 1 : s.sets,
          reps_min: s.reps_min,
          reps_max: s.reps_max,
          reps_mode: s.reps_mode,
          rest: `${s.restSec}s`,
          per_side: !!(catalog[checkName] && catalog[checkName].per_side),
        },
      };
    });
    const warmMin = (params.age !== null && params.age !== undefined && params.age !== '' && Number(params.age) >= 50) ? 12 : 8;
    fakeBlocks.unshift({ type: 'warmup', minutes: warmMin });
    if (finisherMin > 0) fakeBlocks.push({ type: 'cardio', minutes: finisherMin });
    fakeBlocks.push({ type: 'cooldown', minutes: 5 });
    return estimateSessionMinutes(fakeBlocks, params, catalog);
  }

  // ===================== Xếp buổi vào trainingDays (mục 11.1) =====================
  function circularDist(a, b) {
    const d = Math.abs(a - b) % 7;
    return Math.min(d, 7 - d);
  }

  function scheduleSessionsToDays(sessionNames, trainingDays, goal, rules, params = null) {
    const days = [...trainingDays].sort((a, b) => a - b);
    const regionMap = (rules && rules.sessionRegion) || {};
    const regions = sessionNames.map(n => regionMap[n] || 'full');

    // Với 3..6 buổi: thử mọi hoán vị (tối đa 6! = 720) để tối đa hóa khoảng cách cùng vùng
    // và đặt Cardio+Bụng giữa hai buổi chân
    let bestPerm = sessionNames;
    let bestScore = -1e9;
    const n = sessionNames.length;
    const used = Array(n).fill(false);
    const cur = Array(n);

    function scorePerm(perm) {
      let sc = 0;
      const regs = perm.map(s => regionMap[s] || 'full');
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const dist = circularDist(days[i], days[j]);
          if (regs[i] === regs[j]) {
            sc += dist * 5;
            if (dist === 1) sc -= 30;
          }
          // Với 4 buổi thân trên/dưới hoặc Mông/trên: xen kẽ
          if ((regs[i] === 'lower' && regs[j] === 'lower') && dist === 1) sc -= 20;
          if ((regs[i] === 'upper' && regs[j] === 'upper') && dist === 1) sc -= 10;
          // Phòng gym: buổi Thân trên không đứng sát buổi Đẩy hoặc Kéo
          if (isGym(params) && dist === 1 && [regs[i], regs[j]].includes('upper') && ['push', 'pull'].some(r => r === regs[i] || r === regs[j])) sc -= 12;
        }
        // Ưu tiên Cardio+Bụng nằm giữa 2 buổi lower (kề trước & kề sau khác lower)
        if (regs[i] === 'cardio') {
          const prevR = regs[(i - 1 + n) % n];
          const nextR = regs[(i + 1) % n];
          if (prevR === 'lower' && nextR === 'lower') sc += 25;
        }
      }
      // Giữ thứ tự gốc nhẹ để tự nhiên (Toàn thân A→B→C, Thân trên A→dưới A→trên B→dưới B)
      for (let i = 0; i < n; i++) {
        if (perm[i] === sessionNames[i]) sc += 0.2;
      }
      // Đẩy/Kéo/Chân: giữ Đẩy trước Kéo trước Chân nhẹ
      const orderHint = { push: 0, pull: 1, lower: 2, upper: 0, cardio: 3, full: 0 };
      if (orderHint[regs[0]] === 0) sc += 0.5;
      return sc;
    }

    function permute(idx) {
      if (idx === n) {
        const sc = scorePerm(cur);
        if (sc > bestScore) { bestScore = sc; bestPerm = [...cur]; }
        return;
      }
      for (let i = 0; i < n; i++) {
        if (used[i]) continue;
        used[i] = true;
        cur[idx] = sessionNames[i];
        permute(idx + 1);
        used[i] = false;
      }
    }
    if (n <= 6) permute(0);

    // Chú ý tránh 3 ngày liên tiếp toàn thân làm nặng chân ở giữa
    const map = {};
    days.forEach((d, idx) => { map[d] = bestPerm[idx]; });
    return { scheduleByDow: map, orderedSessions: bestPerm, orderedDays: days };
  }

  // ===================== Lên trình bài tay không (mục 4.6) =====================
  function recentSessionsForExercise(name, logs, beforeDate) {
    if (!logs || typeof logs !== 'object') return [];
    const out = [];
    const dates = Object.keys(logs).filter(d => !beforeDate || d < beforeDate).sort().reverse();
    for (const d of dates) {
      const log = logs[d];
      if (!log || !log.ex) continue;
      for (const e of Object.values(log.ex)) {
        if (!e || !Array.isArray(e.sets)) continue;
        const matched = e.sets.filter(x => x && x.ok && (!x.name || x.name === name));
        if (e.name === name && matched.length) {
          out.push({ date: d, sets: matched, reps_min: e.reps_min, reps_max: e.reps_max, reps_mode: e.reps_mode });
          break;
        }
      }
      if (out.length >= 2) break;
    }
    return out;
  }

  function maybeProgressBW(name, catalog, logs, params, eqSet, excludedSet, blockIndex) {
    const entry = catalog[name];
    if (!entry || entry.start_ratio !== null) return name;
    if ((entry.requires || []).includes('assisted_pullup')) return name;      // máy trợ lực: tiến bộ bằng cách bớt trợ lực
    const rec = recentSessionsForExercise(name, logs, null);
    if (rec.length < 2) return name;
    const hitHarder = rec.every(s => {
      if (s.reps_mode === 'amrap_leave_in_reserve') {
        return s.sets.every(x => (parseFloat(x.r) || 0) > 15);
      }
      const targetMax = s.reps_max || 15;
      return s.sets.every(x => (parseFloat(x.r) || 0) >= targetMax);
    });
    const hitEasier = rec.every(s => {
      const targetMin = s.reps_min || 8;
      return s.sets.every(x => (parseFloat(x.r) || 0) < targetMin);
    });
    if (hitHarder && entry.harder && isEligible(entry.harder, catalog[entry.harder], null, params, eqSet, excludedSet, blockIndex, false)) {
      return entry.harder;
    }
    if (hitEasier && entry.easier && isEligible(entry.easier, catalog[entry.easier], null, params, eqSet, excludedSet, blockIndex, false)) {
      return entry.easier;
    }
    return name;
  }

  // ===================== Đếm khối lượng tuần & cân bằng (mục 11.1, 11.2, 11.3) =====================
  function computeWeeklyVolume(sessionsByKey, catalog, params = null, weekNum = 3) {
    const vol = {
      chest: 0, back: 0, shoulders: 0, biceps: 0, triceps: 0,
      quads: 0, hamstrings: 0, glutes: 0, calves: 0, abs: 0,
    };
    let pushSets = 0;
    let pullSets = 0;
    const isBegW1 = params && effectiveLevel(params) === 'beginner' && weekNum <= 2;
    for (const slots of Object.values(sessionsByKey)) {
      for (const s of slots) {
        const e = catalog[s.name];
        if (!e || !e.muscle_groups) continue;
        const rawSets = Number(s.sets) || 0;
        const sets = (isBegW1 && rawSets > 2) ? rawSets - 1 : rawSets;
        for (const m of (e.muscle_groups.primary || [])) if (m in vol) vol[m] += sets;
        for (const m of (e.muscle_groups.secondary || [])) if (m in vol) vol[m] += sets * 0.5;
        if (PUSH_PATTERNS.has(e.pattern)) pushSets += sets;
        if (PULL_PATTERNS.has(e.pattern)) pullSets += sets;
      }
    }
    return { vol, pushSets, pullSets };
  }

  function focusMuscleSet(params) {
    const set = new Set();
    for (const f of (params.focus || [])) {
      if (f === 'arms') { set.add('biceps'); set.add('triceps'); }
      else if (f === 'legs') { set.add('quads'); set.add('hamstrings'); set.add('calves'); }
      else set.add(f);
    }
    return set;
  }

  function enforceNonConsecutiveHeavy(orderedDays, scheduleByDow, sessionsByKey, catalog) {
    // Nếu một nhóm cơ primary >= 4 hiệp ở 2 ngày liên tiếp (vòng tròn CN->T2), giảm ngày sau xuống 2 hiệp
    const daySet = new Set(orderedDays);
    for (let idx = 0; idx < orderedDays.length; idx++) {
      const d = orderedDays[idx];
      const nextD = (d + 1) % 7;
      if (!daySet.has(nextD)) continue;
      const curKey = scheduleByDow[d];
      const nxtKey = scheduleByDow[nextD];
      const curSlots = sessionsByKey[curKey] || [];
      const nxtSlots = sessionsByKey[nxtKey] || [];
      const curPrim = {};
      for (const s of curSlots) {
        const e = catalog[s.name];
        for (const m of ((e && e.muscle_groups && e.muscle_groups.primary) || [])) {
          curPrim[m] = (curPrim[m] || 0) + s.sets;
        }
      }
      const heavyMuscles = Object.keys(curPrim).filter(m => curPrim[m] >= 4);
      if (!heavyMuscles.length) continue;
      for (const m of heavyMuscles) {
        let nxtTotal = 0;
        const matching = [];
        for (const s of nxtSlots) {
          const e = catalog[s.name];
          if ((e && e.muscle_groups && e.muscle_groups.primary || []).includes(m)) {
            nxtTotal += s.sets;
            matching.push(s);
          }
        }
        while (nxtTotal >= 4 && matching.some(s => s.sets > 1)) {
          const target = matching.sort((a, b) => b.sets - a.sets)[0];
          if (target.sets <= 1) break;
          target.sets -= 1;
          nxtTotal -= 1;
        }
        // Nếu vẫn >= 4 (do buổi có >= 4 bài cùng nhóm cơ như bw nhiều bài bụng), bỏ bớt bài trùng ở ngày sau
        while (nxtTotal >= 4 && matching.length > 1 && nxtSlots.length > 2) {
          const drop = matching.pop();
          const idxDrop = nxtSlots.indexOf(drop);
          if (idxDrop !== -1) {
            nxtSlots.splice(idxDrop, 1);
            nxtTotal -= drop.sets;
          } else break;
        }
      }
    }
  }

  function isAdjacentDay(d, daySet) {
    return daySet.has((d + 6) % 7) || daySet.has((d + 1) % 7);
  }

  function muscleHeavyOnAdjacent(m, dow, orderedDays, scheduleByDow, sessionsByKey, catalog) {
    const daySet = new Set(orderedDays);
    for (const adj of [(dow + 6) % 7, (dow + 1) % 7]) {
      if (!daySet.has(adj)) continue;
      const key = scheduleByDow[adj];
      const slots = sessionsByKey[key] || [];
      let sum = 0;
      for (const s of slots) {
        const e = catalog[s.name];
        if ((e && e.muscle_groups && e.muscle_groups.primary || []).includes(m)) sum += s.sets;
      }
      if (sum >= 4) return true;
    }
    return false;
  }

  function balanceBlock(orderedDays, scheduleByDow, sessionsByKey, finishersByKey, params, catalog, rules, eqSet, excludedSet, blockIndex, rng) {
    const lv = effectiveLevel(params);
    const volCfg = (rules && rules.weeklyVolume && rules.weeklyVolume[lv]) || { normal: [6, 10], focus: [9, 12], glutes: [9, 14] };
    const fSet = focusMuscleSet(params);
    const targetMin = Number(params.minutes) || 45;
    const minAllowed = targetMin - 5;
    const maxAllowed = targetMin + 5;

    // 1. Khử 3 ngày liên tiếp Toàn thân: buổi giữa nhẹ chân hơn
    const daySet = new Set(orderedDays);
    for (const d of orderedDays) {
      const prev = (d + 6) % 7;
      const next = (d + 1) % 7;
      const key = scheduleByDow[d];
      if (daySet.has(prev) && daySet.has(next) && /^Toàn thân/.test(key)) {
        for (const s of (sessionsByKey[key] || [])) {
          const e = catalog[s.name];
          if (e && LOWER_PATTERNS.has(e.pattern) && s.sets > 2) s.sets = 2;
        }
      }
    }

    // 2. Cân bằng Kéo >= Đẩy trong tuần
    for (let iter = 0; iter < 12; iter++) {
      const { pushSets, pullSets } = computeWeeklyVolume(sessionsByKey, catalog);
      if (pullSets >= pushSets) break;
      let changed = false;
      // Ưu tiên tăng hiệp bài kéo ở buổi chưa quá giờ
      for (const d of orderedDays) {
        const key = scheduleByDow[d];
        const slots = sessionsByKey[key];
        const est = estimateSlotListMinutes(slots, params, catalog, finishersByKey[key] || 0);
        if (est >= maxAllowed - 1) continue;
        const pullSlot = slots.find(s => {
          const e = catalog[s.name];
          if (!e || !PULL_PATTERNS.has(e.pattern) || s.sets >= maxSetsFor(s.name, catalog)) return false;
          const prim = (e.muscle_groups && e.muscle_groups.primary) || [];
          return !prim.some(m => muscleHeavyOnAdjacent(m, d, orderedDays, scheduleByDow, sessionsByKey, catalog));
        });
        if (pullSlot) { pullSlot.sets++; changed = true; break; }
      }
      if (!changed) {
        // Nếu không thêm được kéo thì giảm bài đẩy (tối thiểu 2 hiệp)
        for (const d of orderedDays) {
          const key = scheduleByDow[d];
          const slots = sessionsByKey[key];
          const pushSlot = [...slots].reverse().find(s => {
            const e = catalog[s.name];
            return e && PUSH_PATTERNS.has(e.pattern) && s.sets > 2;
          });
          if (pushSlot) { pushSlot.sets--; changed = true; break; }
        }
      }
      if (!changed) break;
    }

    // 3. Cân bằng nhẹ khối lượng theo nhóm cơ mục tiêu (ưu tiên focus/glutes/fat_loss abs)
    const boostMuscles = new Set([...fSet]);
    if (params.goal === 'glutes') { boostMuscles.add('glutes'); boostMuscles.add('hamstrings'); }
    if (params.goal === 'fat_loss') boostMuscles.add('abs');
    for (const d of orderedDays) {
      const key = scheduleByDow[d];
      const slots = sessionsByKey[key];
      const est = estimateSlotListMinutes(slots, params, catalog, finishersByKey[key] || 0);
      if (est >= maxAllowed - 2) continue;
      for (const s of slots) {
        const e = catalog[s.name];
        if (!e || s.sets >= maxSetsFor(s.name, catalog)) continue;
        const prim = (e.muscle_groups && e.muscle_groups.primary) || [];
        const isBoost = prim.some(m => boostMuscles.has(m));
        if (!isBoost) continue;
        const { vol } = computeWeeklyVolume(sessionsByKey, catalog);
        const hi = params.goal === 'glutes' && prim.includes('glutes') ? volCfg.glutes[1] : (fSet.size && prim.some(m => fSet.has(m)) ? volCfg.focus[1] : volCfg.normal[1]);
        if (prim.every(m => (vol[m] || 0) < hi) && !prim.some(m => muscleHeavyOnAdjacent(m, d, orderedDays, scheduleByDow, sessionsByKey, catalog))) {
          if (estimateSlotListMinutes(slots, params, catalog, finishersByKey[key] || 0) + 2 <= maxAllowed) {
            s.sets++;
            break;
          }
        }
      }
    }

    // 4. Đảm bảo không tập nặng >=4 hiệp cùng 1 nhóm cơ ở 2 ngày liên tiếp
    enforceNonConsecutiveHeavy(orderedDays, scheduleByDow, sessionsByKey, catalog);

    // Helper đếm tổng ô đẩy/kéo trong tuần và kiểm tra không nặng 2 ngày liền khi tăng hiệp
    function countWeekPatternSlots(patSet) {
      let n = 0;
      for (const arr of Object.values(sessionsByKey)) {
        for (const s of arr) {
          const e = catalog[s.name];
          if (e && patSet.has(e.pattern)) n++;
        }
      }
      return n;
    }

    function dayPrimarySets(slots, muscle) {
      let sum = 0;
      for (const s of slots) {
        const e = catalog[s.name];
        if (e && e.muscle_groups && (e.muscle_groups.primary || []).includes(muscle)) sum += s.sets;
      }
      return sum;
    }

    function canAddSetsSafely(d, slots, entry, addSets) {
      const prim = (entry && entry.muscle_groups && entry.muscle_groups.primary) || [];
      return !prim.some(m =>
        (dayPrimarySets(slots, m) + addSets >= 4) &&
        muscleHeavyOnAdjacent(m, d, orderedDays, scheduleByDow, sessionsByKey, catalog)
      );
    }

    // Chọn ô để bỏ khi buổi vượt giờ: ưu tiên giữ ít nhất 1 bài đẩy mỗi tuần, giữ bài bụng & cân bằng đẩy/kéo
    function pickSlotToDropForTime(slots) {
      const weekPush = countWeekPatternSlots(PUSH_PATTERNS);
      const weekPull = countWeekPatternSlots(PULL_PATTERNS);
      const items = slots.map((s, idx) => {
        const e = catalog[s.name];
        const pat = e ? e.pattern : '';
        return {
          s, idx, e,
          isCore: CORE_PATTERNS.has(pat),
          isPush: PUSH_PATTERNS.has(pat),
          isPull: PULL_PATTERNS.has(pat),
        };
      });
      const sessPush = items.filter(x => x.isPush).length;
      const sessPull = items.filter(x => x.isPull).length;
      const rev = [...items].reverse();

      const pick =
        rev.find(x => x.e && !x.isCore && !x.isPush && !x.isPull && x.e.kind === 'isolation') ||
        rev.find(x => x.e && x.isPush && sessPush >= 2) ||
        rev.find(x => x.e && x.isPull && sessPull >= 2) ||
        rev.find(x => x.e && !x.isCore && !x.isPush && !x.isPull) ||
        rev.find(x => x.e && x.isPush && weekPush >= 2) ||
        rev.find(x => x.e && x.isPull && weekPull >= 2) ||
        rev.find(x => x.e && !(x.isPush && weekPush <= 1));
      return pick ? pick.idx : -1;
    }

    // 5. Cân bằng thời gian từng buổi vào [minutes - 5, minutes + 5] (mục 11.3, tính cả week 1)
    function balanceSessionTimes(avoidGrowingPush = false) {
      for (const d of orderedDays) {
        const key = scheduleByDow[d];
        const slots = sessionsByKey[key];
        let finMin = finishersByKey[key] || 0;

        // Rút gọn nếu dài hơn minutes + 5
        for (let guard = 0; guard < 36; guard++) {
          const est = estimateSlotListMinutes(slots, params, catalog, finMin, 1);
          if (est <= maxAllowed) break;
          let trimmed = false;
          const isoNonFocus = slots.filter(s => {
            const e = catalog[s.name];
            if (!e || s.sets <= 2) return false;
            const prim = (e.muscle_groups && e.muscle_groups.primary) || [];
            return (e.kind !== 'compound') && !PULL_PATTERNS.has(e.pattern) && !prim.some(m => fSet.has(m));
          }).sort((a, b) => b.sets - a.sets);
          if (isoNonFocus.length) {
            isoNonFocus[0].sets--;
            trimmed = true;
          }
          if (!trimmed && isGym(params)) {
            // Phòng gym: bớt đều các bài chính (bài đang nhiều hiệp nhất trước) để không dồn hết vào nhóm đẩy
            const most = [...slots].reverse().filter(s => s.sets > 2).sort((a, b) => b.sets - a.sets)[0];
            if (most) { most.sets--; trimmed = true; }
          }
          if (!trimmed) {
            const nonPullDec = [...slots].reverse().find(s => {
              const e = catalog[s.name];
              return e && !PULL_PATTERNS.has(e.pattern) && s.sets > 2;
            });
            if (nonPullDec) { nonPullDec.sets--; trimmed = true; }
          }
          if (!trimmed) {
            const anyDec = [...slots].reverse().find(s => s.sets > 2);
            if (anyDec) { anyDec.sets--; trimmed = true; }
          }
          if (!trimmed && finMin > 0) {
            finMin = Math.max(0, finMin - 2);
            finishersByKey[key] = finMin;
            trimmed = true;
          }
          if (!trimmed && isGym(params) && slots.length <= 4) {
            const core = slots.find(s => s.sets > 1 && catalog[s.name] && CORE_PATTERNS.has(catalog[s.name].pattern));      // buổi ngắn: bớt bụng còn 1 hiệp để giữ đủ đẩy, kéo, chân
            const thin = core || (slots.every(s => s.sets > 1 || CORE_PATTERNS.has(catalog[s.name].pattern)) &&
              [...slots].reverse().filter(s => s.sets > 1).sort((a, b) => (catalog[a.name].pattern === 'horizontal_push') - (catalog[b.name].pattern === 'horizontal_push'))[0]);
            if (thin) { thin.sets--; trimmed = true; }
          }
          if (!trimmed && slots.length > 2) {
            const dropIdx = isGym(params) ? gymSlotToDrop(slots, sessionsByKey, catalog) : pickSlotToDropForTime(slots);
            if (dropIdx !== -1) { slots.splice(dropIdx, 1); trimmed = true; }
            else { slots.pop(); trimmed = true; }
          }
          if (!trimmed) {
            const anyDec2 = [...slots].reverse().find(s => {
              const e = catalog[s.name];
              return e && !PULL_PATTERNS.has(e.pattern) && s.sets > 1;
            }) || [...slots].reverse().find(s => s.sets > 1);
            if (anyDec2) { anyDec2.sets--; trimmed = true; }
          }
          if (!trimmed) break;
        }

        // Kéo dài nếu ngắn hơn minutes - 5
        for (let guard = 0; guard < 36; guard++) {
          const est = estimateSlotListMinutes(slots, params, catalog, finMin, 1);
          if (est >= minAllowed) break;
          let expanded = false;
          const tryGrow = (skipPush) => [...slots].sort((a, b) => {
            const ea = catalog[a.name], eb = catalog[b.name];
            const fa = ((ea && ea.muscle_groups && ea.muscle_groups.primary) || []).some(m => boostMuscles.has(m)) ? 1 : 0;
            const fb = ((eb && eb.muscle_groups && eb.muscle_groups.primary) || []).some(m => boostMuscles.has(m)) ? 1 : 0;
            if (fa !== fb) return fb - fa;
            return a.sets - b.sets;
          }).find(s => {
            if (s.sets >= maxSetsFor(s.name, catalog)) return false;
            const e = catalog[s.name];
            if (!e) return false;
            if (skipPush && PUSH_PATTERNS.has(e.pattern)) return false;
            return canAddSetsSafely(d, slots, e, 1);
          });
          const candGrow = (avoidGrowingPush ? tryGrow(true) : null) || (!avoidGrowingPush ? tryGrow(false) : null);
          if (candGrow) {
            candGrow.sets++;
            expanded = true;
          }
          if (!expanded && slots.length < 7) {
            const sessionUsed = new Set(slots.map(s => s.name));
            const extra = pickForPatternList('core_anti_ext|core_flex|core_anti_lat|core_rot|rear_delt|horizontal_pull', params, catalog, rules, eqSet, excludedSet, blockIndex, sessionUsed, new Set(), null, rng);
            if (extra) {
              const ee = catalog[extra.name];
              if (canAddSetsSafely(d, slots, ee, 2)) {
                const p = basePrescription(extra.name, params, catalog, rules);
                slots.push({ name: extra.name, pattern: extra.pattern, sets: Math.min(2, p.sets), reps_min: p.reps_min, reps_max: p.reps_max, reps_mode: p.reps_mode, restSec: p.restSec, origIdx: slots.length });
                expanded = true;
              }
            }
          }
          if (!expanded && finMin < 24) {
            finMin += Math.min(4, minAllowed - est);
            finishersByKey[key] = finMin;
            expanded = true;
          }
          if (!expanded && avoidGrowingPush) {
            const candAny = tryGrow(false);
            if (candAny) { candAny.sets++; expanded = true; }
          }
          if (!expanded) break;
        }
      }
    }

    // Thay một ô đẩy thừa bằng Superman (nếu có và hợp lệ), không thì bài bụng chưa dùng trong buổi (không tính Superman là kéo)
    function pickReplacementForDroppedPush(d, slots) {
      const sessionUsed = new Set(slots.map(s => s.name));
      const sup = isGym(params) ? null : catalog['Superman'];
      if (sup && !sessionUsed.has('Superman') &&
          isEligible('Superman', sup, null, params, eqSet, excludedSet, blockIndex, false) &&
          canAddSetsSafely(d, slots, sup, 2)) {
        return { name: 'Superman', pattern: sup.pattern, sets: 2 };
      }
      // Ưu tiên bài bụng chưa dùng trong buổi (tôn trọng không nặng 2 ngày liền)
      const corePats = ['core_anti_ext', 'core_flex', 'core_anti_lat', 'core_rot', 'core_anti_rot'];
      for (const pat of corePats) {
        const cand = pickForPatternList(pat, params, catalog, rules, eqSet, excludedSet, blockIndex, sessionUsed, new Set(), null, rng);
        if (cand && !sessionUsed.has(cand.name) && catalog[cand.name] && canAddSetsSafely(d, slots, catalog[cand.name], 2)) {
          return { name: cand.name, pattern: cand.pattern, sets: 2 };
        }
      }
      // Nếu bài bụng 2 hiệp chạm ngưỡng nặng 2 ngày liền, thử bài bụng 1 hiệp hoặc bài bổ trợ khác (không phải đẩy)
      for (const pat of corePats) {
        const cand = pickForPatternList(pat, params, catalog, rules, eqSet, excludedSet, blockIndex, sessionUsed, new Set(), null, rng);
        if (cand && !sessionUsed.has(cand.name) && catalog[cand.name] && canAddSetsSafely(d, slots, catalog[cand.name], 1)) {
          return { name: cand.name, pattern: cand.pattern, sets: 1 };
        }
      }
      // Fallback sang Superman kể cả khi cần 1 hiệp hoặc bài bụng chưa dùng (sẽ được enforceNonConsecutiveHeavy cân lại)
      if (sup && !sessionUsed.has('Superman') && isEligible('Superman', sup, null, params, eqSet, excludedSet, blockIndex, false)) {
        return { name: 'Superman', pattern: sup.pattern, sets: 2 };
      }
      const anyCore = pickForPatternList('core_anti_ext|core_flex|core_anti_lat|core_rot|core_anti_rot', params, catalog, rules, eqSet, excludedSet, blockIndex, sessionUsed, new Set(), null, rng);
      if (anyCore && !sessionUsed.has(anyCore.name)) {
        return { name: anyCore.name, pattern: anyCore.pattern, sets: 2 };
      }
      return null;
    }

    // 6. Đảm bảo Kéo >= Đẩy cả ở tuần 1 lẫn tuần thường, tôn trọng giới hạn giờ & không nặng 2 ngày liền
    function ensurePullGePush() {
      const isBeg = effectiveLevel(params) === 'beginner';
      for (const checkWeek of [1, 3]) {
        const begW1 = isBeg && checkWeek <= 2;
        for (let guard = 0; guard < 24; guard++) {
          const { pushSets, pullSets } = computeWeeklyVolume(sessionsByKey, catalog, params, checkWeek);
          if (pullSets >= pushSets) break;
          let fixed = false;

          // 6a. Tăng hiệp bài kéo ở buổi còn dư giờ và không gây nặng 2 ngày liền
          for (const d of orderedDays) {
            const key = scheduleByDow[d];
            const slots = sessionsByKey[key];
            const finMin = finishersByKey[key] || 0;
            const pullSlot = slots.find(s => {
              const e = catalog[s.name];
              if (!e || !PULL_PATTERNS.has(e.pattern) || s.sets >= maxSetsFor(s.name, catalog)) return false;
              // Ở tuần 1 người mới, tăng 2 -> 3 không làm tăng hiệp tuần 1 (2 -> 2); cần cho phép tăng 3 -> 4 hoặc 2 -> 3 để bước sau tăng tiếp
              if (!canAddSetsSafely(d, slots, e, 1)) return false;
              s.sets++;
              const estAfter = estimateSlotListMinutes(slots, params, catalog, finMin, 1);
              s.sets--;
              return estAfter <= maxAllowed;
            });
            if (pullSlot) { pullSlot.sets++; fixed = true; break; }
          }

          // 6b. Tăng hiệp bài kéo + giảm ngay bài đẩy/phụ hoặc finisher TRONG CÙNG BUỔI để không vượt maxAllowed
          if (!fixed) {
            for (const d of orderedDays) {
              const key = scheduleByDow[d];
              const slots = sessionsByKey[key];
              let finMin = finishersByKey[key] || 0;
              const pullSlot = slots.find(s => {
                const e = catalog[s.name];
                return e && PULL_PATTERNS.has(e.pattern) && s.sets < maxSetsFor(s.name, catalog) && canAddSetsSafely(d, slots, e, 1);
              });
              if (!pullSlot) continue;
              const trimCand = [...slots].reverse().find(s => {
                const e = catalog[s.name];
                return e && PUSH_PATTERNS.has(e.pattern) && s.sets > 2;
              }) || [...slots].reverse().find(s => {
                const e = catalog[s.name];
                return e && !PULL_PATTERNS.has(e.pattern) && !CORE_PATTERNS.has(e.pattern) && s.sets > 2;
              });
              if (trimCand) {
                pullSlot.sets++;
                trimCand.sets--;
                if (estimateSlotListMinutes(slots, params, catalog, finMin, 1) <= maxAllowed) {
                  fixed = true; break;
                }
                pullSlot.sets--;
                trimCand.sets++;
              } else if (finMin >= 2) {
                pullSlot.sets++;
                const newFin = Math.max(0, finMin - 2);
                if (estimateSlotListMinutes(slots, params, catalog, newFin, 1) <= maxAllowed) {
                  finishersByKey[key] = newFin;
                  fixed = true; break;
                }
                pullSlot.sets--;
              }
            }
          }

          // 6c. Giảm hiệp bài đẩy (giữ tối thiểu 2 hiệp; ở tuần 1 người mới ưu tiên bài >= 4 hiệp trước vì 3->2 không đổi tuần 1)
          if (!fixed) {
            const minPushBefore = begW1 ? 4 : 3;
            const findPushToDec = (minS) => {
              let best = null;
              for (const d of orderedDays) {
                const slots = sessionsByKey[scheduleByDow[d]];
                for (let i = slots.length - 1; i >= 0; i--) {
                  const s = slots[i];
                  const e = catalog[s.name];
                  if (e && PUSH_PATTERNS.has(e.pattern) && s.sets >= minS) {
                    if (!best || s.sets > best.s.sets) best = { s, d };
                  }
                }
              }
              return best;
            };
            const target = findPushToDec(minPushBefore) || (!begW1 ? null : findPushToDec(3));
            if (target) {
              target.s.sets--;
              fixed = true;
            }
          }

          // 6d. Bài kéo đã kịch trần (hoặc bị chặn giờ/liền ngày) và bài đẩy đã còn 2 hiệp:
          // bỏ bớt 1 ô đẩy (ưu tiên buổi có >= 2 bài đẩy, luôn giữ >= 1 bài đẩy mỗi tuần) và thay bằng Superman / bài bụng chưa dùng
          if (!fixed && !isGym(params) && countWeekPatternSlots(PUSH_PATTERNS) >= 2) {
            const candSessions = orderedDays
              .map(d => {
                const key = scheduleByDow[d];
                const slots = sessionsByKey[key];
                const pushIdxs = [];
                slots.forEach((s, i) => {
                  const e = catalog[s.name];
                  if (e && PUSH_PATTERNS.has(e.pattern)) pushIdxs.push(i);
                });
                return { d, key, slots, pushIdxs };
              })
              .filter(x => x.pushIdxs.length > 0)
              .sort((a, b) => b.pushIdxs.length - a.pushIdxs.length);

            const targetSess = candSessions.find(x => x.pushIdxs.length >= 2) || candSessions[0];
            if (targetSess) {
              const dropPos = targetSess.pushIdxs[targetSess.pushIdxs.length - 1];
              const rep = pickReplacementForDroppedPush(targetSess.d, targetSess.slots);
              if (rep) {
                const p = basePrescription(rep.name, params, catalog, rules);
                targetSess.slots[dropPos] = {
                  name: rep.name,
                  pattern: rep.pattern,
                  slotPattern: rep.pattern,
                  sets: Math.min(rep.sets, maxSetsFor(rep.name, catalog)),
                  reps_min: p.reps_min,
                  reps_max: p.reps_max,
                  reps_mode: p.reps_mode,
                  restSec: p.restSec,
                  origIdx: targetSess.slots[dropPos].origIdx,
                };
              } else {
                targetSess.slots.splice(dropPos, 1);
              }
              fixed = true;
            }
          }

          if (!fixed) break;
        }
      }
    }

    balanceSessionTimes(false);
    ensurePullGePush();

    // 7. Đảm bảo không 2 ngày liên tiếp >= 4 hiệp sau khi kéo giãn thời gian
    enforceNonConsecutiveHeavy(orderedDays, scheduleByDow, sessionsByKey, catalog);

    // 8. Đảm bảo MỌI buổi (trừ Cardio + Bụng) có ít nhất 1 bài bụng khi thư viện có bài bụng hợp lệ
    for (const d of orderedDays) {
      const targetKey = scheduleByDow[d];
      if (targetKey === 'Cardio + Bụng') continue;
      const slots = sessionsByKey[targetKey];
      const hasCore = slots.some(s => {
        const e = catalog[s.name];
        return e && e.muscle_groups && (e.muscle_groups.primary || []).includes('abs');
      });
      if (hasCore) continue;
      const sessionUsed = new Set(slots.map(s => s.name));
      const weekAbsUsed = new Set();
      for (const s2 of Object.values(sessionsByKey)) {
        for (const x of s2) {
          const xe = catalog[x.name];
          if (xe && xe.kind === 'core') weekAbsUsed.add(x.name);
        }
      }
      const corePick = pickForPatternList('core_anti_ext|core_flex|core_anti_lat|core_rot|core_anti_rot', params, catalog, rules, eqSet, excludedSet, blockIndex, sessionUsed, weekAbsUsed, null, rng);
      if (corePick) {
        const p = basePrescription(corePick.name, params, catalog, rules);
        const estNow = estimateSlotListMinutes(slots, params, catalog, finishersByKey[targetKey] || 0, 1);
        if (estNow + 3 > maxAllowed && slots.length >= 3) {
          const weekPush = countWeekPatternSlots(PUSH_PATTERNS);
          const repIdx = [...slots].map((s, idx) => ({ s, idx, e: catalog[s.name] }))
            .reverse().find(x => x.e && x.e.kind === 'isolation' && !PULL_PATTERNS.has(x.e.pattern) && !(PUSH_PATTERNS.has(x.e.pattern) && weekPush <= 1));
          if (repIdx) slots.splice(repIdx.idx, 1);
        }
        slots.push({ name: corePick.name, pattern: corePick.pattern, slotPattern: corePick.pattern, sets: Math.min(2, p.sets), reps_min: p.reps_min, reps_max: p.reps_max, reps_mode: p.reps_mode, restSec: p.restSec, origIdx: slots.length });
      }
    }

    // 9. Vòng hội tụ cuối: giữ trần hiệp, không nặng 2 ngày liền, đúng giờ [min, max] và Kéo >= Đẩy (tuần 1 & 3)
    for (let pass = 0; pass < 4; pass++) {
      for (const d of orderedDays) {
        const slots = sessionsByKey[scheduleByDow[d]];
        for (const s of slots) {
          const cap = maxSetsFor(s.name, catalog);
          if (s.sets > cap) s.sets = cap;
        }
      }
      enforceNonConsecutiveHeavy(orderedDays, scheduleByDow, sessionsByKey, catalog);
      balanceSessionTimes(true);
      ensurePullGePush();
      enforceNonConsecutiveHeavy(orderedDays, scheduleByDow, sessionsByKey, catalog);

      const v1 = computeWeeklyVolume(sessionsByKey, catalog, params, 1);
      const v3 = computeWeeklyVolume(sessionsByKey, catalog, params, 3);
      const allTimeOk = orderedDays.every(d => {
        const key = scheduleByDow[d];
        const slots = sessionsByKey[key];
        if (slots.length < 3) return true;
        const est = estimateSlotListMinutes(slots, params, catalog, finishersByKey[key] || 0, 1);
        return est >= minAllowed && est <= maxAllowed;
      });
      if (v1.pullSets >= v1.pushSets && v3.pullSets >= v3.pushSets && allTimeOk) break;
    }
    enforceNonConsecutiveHeavy(orderedDays, scheduleByDow, sessionsByKey, catalog);
  }

  // ===================== Sinh 1 khối 8 tuần =====================
  function pickFinisherNameList(params, catalog, eqSet, excludedSet, blockIndex) {
    if (isGym(params)) {
      const machines = gymCardioMachines(params, catalog, eqSet, excludedSet, blockIndex);
      if (machines.length) return machines;
    }
    const cands = [];
    for (const [name, entry] of Object.entries(catalog)) {
      if (entry.pattern !== 'conditioning') continue;
      if (isEligible(name, entry, 'conditioning', params, eqSet, excludedSet, blockIndex, false)) {
        cands.push(name);
      }
    }
    if (!cands.length) {
      // Fallback sang bài bụng năng động an toàn
      for (const n of ['Dead bug', 'Crunch', 'Plank', 'Nâng chân co gối']) {
        if (catalog[n] && isEligible(n, catalog[n], null, params, eqSet, excludedSet, blockIndex, false)) cands.push(n);
      }
    }
    return cands.slice(0, 3);
  }

  function generateBlock(params, blockIndex, catalog, rules, logs, prevBlock, overrides) {
    const rng = mulberry32((Number(params.seed) || 1) + blockIndex * 7919);
    const eqSet = normalizeEquipment(params.equipment);
    const excludedSet = new Set(Array.isArray(params.excluded) ? params.excluded : []);
    const warnings = [];
    const seenWarn = new Set();
    const warn = msg => { if (msg && !seenWarn.has(msg)) { seenWarn.add(msg); warnings.push(msg); } };

    const splitGroup = params.goal === 'glutes' ? 'glutes' : 'standard';
    const dpw = String(params.daysPerWeek || 4);
    const gym = isGym(params) ? gymPlan(params, rules) : null;
    // Tại nhà cũng chia theo nam, nữ như ở gym; mục tiêu mông đã có cách chia riêng
    const homeLower = !gym && splitGroup === 'standard' && bodyBias(params, rules.homeBias) === 'lower';
    const homeSplits = homeLower && rules.splitsLower ? rules.splitsLower : rules.splits[splitGroup];
    const rawSessions = gym ? gym.sessions : (homeSplits && homeSplits[dpw]) || rules.splits.standard['4'];
    const trainingDays = Array.isArray(params.trainingDays) && params.trainingDays.length === Number(dpw)
      ? params.trainingDays
      : (rules.defaultTrainingDays[dpw] || [1, 2, 4, 5]);

    const { scheduleByDow, orderedSessions, orderedDays } = scheduleSessionsToDays(rawSessions, trainingDays, params.goal, rules, params);

    const prevBlockUsed = new Set();
    if (prevBlock && prevBlock.sessions) {
      Object.values(prevBlock.sessions).forEach(arr => (arr || []).forEach(s => prevBlockUsed.add(s.name)));
    }

    const pushInfo = startingPushup(params, catalog);
    const pullInfo = startingPullup(params, catalog);
    if (pullInfo.warning && blockIndex === 0 && !gym) warn(pullInfo.warning);

    const slotCount = (rules.slotCountsByMinutes && rules.slotCountsByMinutes[String(params.minutes || 45)]) || 5;
    const baseFinisher = (rules.finisherMinutes && rules.finisherMinutes[params.goal] && rules.finisherMinutes[params.goal][String(params.minutes || 45)]) || 0;

    const weekUsed = new Set();
    const sessionsByKey = {};
    const finishersByKey = {};
    const blockOverrides = (overrides && overrides[blockIndex]) || {};
    const patLabels = (rules && rules.patternLabels) || {};
    const missingPatternLabels = new Set();
    const gymMisses = [];
    const EXTRA_FILL_PATTERNS = ['core_anti_ext', 'core_flex', 'core_anti_lat', 'core_rot', 'core_anti_rot', 'rear_delt', 'horizontal_pull', 'horizontal_push', 'conditioning'];

    for (const sessionKey of orderedSessions) {
      const tpl = (homeLower && rules.templatesLower && rules.templatesLower[sessionKey]) || (rules.templates && rules.templates[sessionKey]) || rules.templates['Toàn thân A'];
      // Duyệt TOÀN BỘ mẫu tpl cho tới khi đủ slotCount bài hợp lệ (không cắt sớm làm hụt ô trống).
      // Lịch 30p Giảm mỡ giữ đủ ô chính; conditioning là vòng kết thúc (finisher) bổ sung sau.
      const byMin = (map, dflt) => { const v = map && map[String(params.minutes || 45)]; return v === undefined ? dflt : v; };
      const slotMax = gym ? byMin(rules.gymSessionSlots && rules.gymSessionSlots[sessionKey], byMin(rules.gymSlotCounts && (rules.gymSlotCounts[params.goal] || rules.gymSlotCounts.default), slotCount)) : slotCount;
      const candidateSpecs = gym ? gymTemplate(sessionKey, gym.bias, params, rules, slotMax) : [...tpl];
      const gymSwaps = gym ? Object.values(blockOverrides[sessionKey] || {}) : [];      // bài người dùng đã đổi: đặt vào ô cùng nhóm
      const gymOld = (gym && prevBlock && prevBlock.sessions && prevBlock.sessions[sessionKey]) || [];
      const sessionUsed = new Set();
      const rawPicked = [];
      let usedVerticalFallback = false;

      candidateSpecs.forEach((patSpec, idx) => {
        if (rawPicked.length >= slotMax) return;
        const ovName = blockOverrides[sessionKey] && blockOverrides[sessionKey][idx];
        let prefer = null;
        if (gym) {
          const pats = patSpec.split('|').map(x => x.split(':')[0]);
          const si = gymSwaps.findIndex(n => catalog[n] && pats.includes(catalog[n].pattern) && !sessionUsed.has(n) && isEligible(n, catalog[n], null, params, eqSet, excludedSet, blockIndex, false));
          if (si !== -1) prefer = gymSwaps.splice(si, 1)[0];
          else {
            const old = gymOld.find(s => s.tpl === idx && catalog[s.name] && catalog[s.name].kind === 'compound');      // bài chính giữ nguyên cả lịch
            if (old) prefer = maybeProgressBW(old.name, catalog, logs, params, eqSet, excludedSet, blockIndex);
          }
        } else if (ovName && catalog[ovName] && isEligible(ovName, catalog[ovName], null, params, eqSet, excludedSet, blockIndex, false)) {
          prefer = ovName;
        } else if (patSpec.split('|')[0] === 'horizontal_push' && blockIndex === 0 && pushInfo.chosenName && !eqSet.has('dumbbell') && !eqSet.has('dumbbell_pair')) {
          prefer = pushInfo.chosenName;
        } else if (prevBlock && prevBlock.sessions && prevBlock.sessions[sessionKey] && prevBlock.sessions[sessionKey][idx]) {
          // Giữ bài chính compound qua các khối (mục 4.4) và kiểm tra lên trình bài tay không (mục 4.6)
          const oldSlot = prevBlock.sessions[sessionKey][idx];
          const oldEntry = catalog[oldSlot.name];
          if (oldEntry && oldEntry.kind === 'compound') {
            prefer = maybeProgressBW(oldSlot.name, catalog, logs, params, eqSet, excludedSet, blockIndex);
          }
        }
        const picked = pickForPatternList(patSpec, params, catalog, rules, eqSet, excludedSet, blockIndex, sessionUsed, weekUsed, prevBlockUsed, rng, prefer);
        if (!picked) {
          const wanted = patSpec.split('|')[0];
          if (gym) {
            gymMisses.push({ want: wanted.split(':')[0], got: null });
          } else if (LOWER_PATTERNS.has(wanted)) {
            warn('Một số bài chân/mông tay không chưa sẵn sàng trong thư viện Đợt 1 — sẽ tự động đầy đủ ở Đợt 2.');
          } else {
            missingPatternLabels.add(patLabels[wanted] || wanted);
          }
          return;
        }
        if (gym) {
          if (picked.usedFallback) gymMisses.push({ want: picked.wantedPattern, got: picked.pattern });
        } else if (picked.usedFallback && picked.wantedPattern === 'vertical_pull' && !usedVerticalFallback) {
          usedVerticalFallback = true;
          warn('Chưa có xà đơn (hoặc bài xà chưa sẵn sàng) nên đã thay kéo xà bằng bài kéo lưng hiện có.');
        }
        sessionUsed.add(picked.name);
        weekUsed.add(picked.name);
        const p = basePrescription(picked.name, params, catalog, rules);
        rawPicked.push({
          name: picked.name,
          pattern: picked.pattern,
          slotPattern: gym && !picked.usedFallback ? picked.pattern : patSpec.split('|')[0].split(':')[0],
          ...(gym ? { tpl: idx } : {}),
          sets: Math.min(maxSetsFor(picked.name, catalog), p.sets),
          reps_min: p.reps_min,
          reps_max: p.reps_max,
          reps_mode: p.reps_mode,
          restSec: p.restSec,
          origIdx: rawPicked.length,
        });
      });

      // Nếu duyệt hết mẫu vẫn thiếu bài, lấy thêm ô bổ sung (ưu tiên chưa dùng trong tuần) cho đủ slotCount
      for (const extraPat of EXTRA_FILL_PATTERNS) {
        if (rawPicked.length >= slotMax) break;
        if (gym && extraPat === 'conditioning') continue;                        // cardio phòng gym nằm ở phần cuối buổi
        const picked = pickForPatternList(extraPat, params, catalog, rules, eqSet, excludedSet, blockIndex, sessionUsed, weekUsed, prevBlockUsed, rng, null);
        if (!picked || sessionUsed.has(picked.name)) continue;
        // Chỉ lấy bài đúng pattern đang xin ở vòng bù để tránh lặp lại cùng 1 bài phụ
        if (picked.usedFallback) continue;
        sessionUsed.add(picked.name);
        weekUsed.add(picked.name);
        const p = basePrescription(picked.name, params, catalog, rules);
        rawPicked.push({
          name: picked.name,
          pattern: picked.pattern,
          slotPattern: extraPat,
          sets: Math.min(maxSetsFor(picked.name, catalog), p.sets),
          reps_min: p.reps_min,
          reps_max: p.reps_max,
          reps_mode: p.reps_mode,
          restSec: p.restSec,
          origIdx: rawPicked.length,
        });
      }

      // Đảm bảo nếu có bài bụng và buổi chưa có bụng (không phải Cardio + Bụng), bù trước khi cân bằng
      if (sessionKey !== 'Cardio + Bụng' && !rawPicked.some(x => catalog[x.name] && catalog[x.name].kind === 'core')) {
        const corePick = pickForPatternList('core_anti_ext|core_flex|core_anti_lat|core_rot|core_anti_rot', params, catalog, rules, eqSet, excludedSet, blockIndex, sessionUsed, weekUsed, prevBlockUsed, rng, null);
        if (corePick && !sessionUsed.has(corePick.name)) {
          sessionUsed.add(corePick.name);
          weekUsed.add(corePick.name);
          const p = basePrescription(corePick.name, params, catalog, rules);
          rawPicked.push({
            name: corePick.name,
            pattern: corePick.pattern,
            slotPattern: corePick.pattern,
            sets: Math.min(maxSetsFor(corePick.name, catalog), p.sets),
            reps_min: p.reps_min,
            reps_max: p.reps_max,
            reps_mode: p.reps_mode,
            restSec: p.restSec,
            origIdx: rawPicked.length,
          });
        }
      }

      sessionsByKey[sessionKey] = orderSessionSlots(rawPicked, catalog);
      finishersByKey[sessionKey] = gym
        ? byMin(rules.gymSessionCardio && rules.gymSessionCardio[sessionKey], byMin(rules.gymFinisherMinutes && rules.gymFinisherMinutes[params.goal], 0))
        : baseFinisher;
    }

    balanceBlock(orderedDays, scheduleByDow, sessionsByKey, finishersByKey, params, catalog, rules, eqSet, excludedSet, blockIndex, rng);

    // Việc 3 (v3.0.2): gom các nhóm thiếu thành 1 dòng tiếng Việt, không lộ mã tiếng Anh
    if (missingPatternLabels.size) {
      warn(`Thiếu bài cho: ${[...missingPatternLabels].join(', ')} với dụng cụ hiện có.`);
    }

    // Việc 7: Chỉ hiện cảnh báo hít đất khởi điểm khi khối thật sự có bài Hít đất tay không
    if (gym) {
      gymEvenPull(orderedDays, scheduleByDow, sessionsByKey, finishersByKey, params, catalog);
      gymFitVolume(orderedDays, scheduleByDow, sessionsByKey, finishersByKey, params, catalog, rules, eqSet, excludedSet, blockIndex, prevBlockUsed, rng);
      // Cardio cuối buổi quá ngắn thì bỏ hẳn, thiếu giờ mới giữ 4 phút
      for (const key of orderedSessions) {
        const f = finishersByKey[key];
        if (f > 0 && f < 4) finishersByKey[key] = estimateSlotListMinutes(sessionsByKey[key], params, catalog, 0) >= Number(params.minutes || 45) - 5 ? 0 : 4;
      }
      if (blockIndex === 0) gymWarnings(gymMisses, params, catalog, rules, eqSet, excludedSet, blockIndex).forEach(warn);
      const cardio = pickFinisherNameList(params, catalog, eqSet, excludedSet, blockIndex);
      if (blockIndex === 0 && Object.values(finishersByKey).some(m => m > 0) && !cardio.some(n => isCardioMachine(n, catalog))) {
        warn('Chưa chọn máy cardio nào nên phần tim mạch dùng động tác tay không.');
      }
    }
    if (pushInfo.warning && blockIndex === 0) {
      const actuallyUsesPushup = Object.values(sessionsByKey).some(arr => arr.some(s => s.name === 'Hít đất'));
      if (actuallyUsesPushup) warn(pushInfo.warning);
    }

    // Chốt trần hiệp cuối cùng cho bài bụng & đơn khớp (<= 4)
    for (const key of orderedSessions) {
      for (const s of (sessionsByKey[key] || [])) {
        const cap = maxSetsFor(s.name, catalog);
        if (s.sets > cap) s.sets = cap;
      }
    }

    const picks = {};
    for (const key of orderedSessions) {
      picks[key] = (sessionsByKey[key] || []).map(s => s.name);
    }

    return {
      fromWeek: blockIndex * 8 + 1,
      scheduleByDow,
      picks,
      sessions: sessionsByKey,
      finishers: finishersByKey,
      finisherExercises: pickFinisherNameList(params, catalog, eqSet, excludedSet, blockIndex),
      warnings,
    };
  }

  // ===================== Tạo chương trình hoàn chỉnh =====================
  function normalizeParams(raw = {}) {
    const weeks = [4, 13, 26, 52].includes(Number(raw.weeks)) ? Number(raw.weeks) : 13;
    const dpw = [3, 4, 5, 6].includes(Number(raw.daysPerWeek)) ? Number(raw.daysPerWeek) : 4;
    const defaultDays = { 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] }[dpw];
    let tDays = Array.isArray(raw.trainingDays) ? [...new Set(raw.trainingDays.map(Number).filter(n => n >= 0 && n <= 6))] : defaultDays;
    if (tDays.length !== dpw) tDays = defaultDays;
    const eq = isGym(raw) ? gymEquipment(raw.equipment) : [...new Set([...(Array.isArray(raw.equipment) ? raw.equipment : ['bodyweight', 'dumbbell', 'bench', 'mat']), 'bodyweight'])];
    const lims = Array.isArray(raw.limitations) ? [...new Set(raw.limitations)] : [];
    const focus = Array.isArray(raw.focus) ? [...new Set(raw.focus)].slice(0, 2) : [];
    const excluded = Array.isArray(raw.excluded) ? [...new Set(raw.excluded)] : [];
    return {
      ...(raw.place === 'gym' ? { place: 'gym' } : {}),      // lịch cũ không có khóa này = tập tại nhà
      name: String(raw.name || `Lịch ${weeks === 4 ? '1 tháng' : weeks === 13 ? '3 tháng' : weeks === 26 ? '6 tháng' : '1 năm'}`).trim(),
      startDate: snapToMonday(raw.startDate || '2027-02-08'),
      weeks,
      gender: raw.gender === 'female' ? 'female' : 'male',
      weightKg: Number(raw.weightKg) || 65,
      heightCm: Number(raw.heightCm) || 168,
      level: ['beginner', 'novice', 'intermediate'].includes(raw.level) ? raw.level : 'beginner',
      goal: ['fat_loss', 'muscle', 'fitness', 'glutes'].includes(raw.goal) ? raw.goal : 'fitness',
      daysPerWeek: dpw,
      trainingDays: tDays.sort((a, b) => a - b),
      minutes: [30, 45, 60].includes(Number(raw.minutes)) ? Number(raw.minutes) : 45,
      equipment: eq,
      maxDumbbellKg: Number(raw.maxDumbbellKg) > 0 ? Number(raw.maxDumbbellKg) : (isGym(raw) ? 40 : 14.5),
      age: (raw.age === null || raw.age === undefined || raw.age === '') ? null : Number(raw.age),
      limitations: lims,
      focus,
      excluded,
      seed: Number.isFinite(Number(raw.seed)) ? Number(raw.seed) : 20270208,
    };
  }

  function createProgram(rawParams, catalog, rules, logs = {}, existingOverrides = {}) {
    const params = normalizeParams(rawParams);
    const warnings = [];
    const seen = new Set();
    const addW = m => { if (m && !seen.has(m)) { seen.add(m); warnings.push(m); } };

    const bmi = calcBMI(params.weightKg, params.heightCm);
    if (bmi < 18.5 && params.goal === 'fat_loss') {
      addW('Với chỉ số cân/chiều cao hiện tại, nên cân nhắc mục tiêu "Tăng cơ, lên dáng" hoặc "Khỏe và giữ dáng" (bạn vẫn có thể giữ Giảm mỡ).');
    }
    if (params.limitations.length) {
      const limLabels = (rules && rules.limitationLabels) || { knee: 'gối', lower_back: 'lưng dưới', shoulder: 'vai', wrist: 'cổ tay' };
      const txt = params.limitations.map(l => limLabels[l] || l).join(', ');
      addW(`Lịch đã tránh các bài nặng cho ${txt}. Đau tăng khi tập thì dừng bài đó và nên đi khám.`);
    }
    if (maxConsecutiveDays(params.trainingDays) >= 4) {
      addW('Bạn đang chọn từ 4 ngày tập liên tiếp trở lên — nên xen 1 ngày nghỉ để cơ hồi phục tốt hơn.');
    } else if (params.daysPerWeek === 3 && maxConsecutiveDays(params.trainingDays) === 3) {
      addW('Bạn chọn 3 buổi liên tiếp — nên xen ngày nghỉ để cơ hồi phục (tạm giảm tải chân ở buổi giữa).');
    }
    if (params.age !== null && params.age >= 50) {
      addW('Ưu tiên an toàn tuổi 50+: khởi động 12 phút, nghỉ giữa hiệp +15 giây, không xếp bài bật nhảy.');
    }
    if (params.age !== null && params.age < 18) {
      addW('Dưới 18 tuổi: trình độ tối đa Dưới 1 năm, gợi ý tạ × 0,8 và bỏ tuần kiểm tra tối đa.');
    }

    const totalBlocks = Math.ceil(params.weeks / 8);
    const blocks = [];
    let prevBlock = null;
    for (let bi = 0; bi < totalBlocks; bi++) {
      const blk = generateBlock(params, bi, catalog, rules, logs, prevBlock, existingOverrides);
      blk.warnings.forEach(addW);
      blocks.push(blk);
      prevBlock = blk;
    }

    return {
      params,
      blocks,
      warnings,
      endDate: endDateOf(params.startDate, params.weeks),
      nutrition: nutritionTargets(params),
      goalWeight: goalWeightTarget(params),
      stepsTarget: stepsTargetFor(params, 1),
    };
  }

  // ===================== Dựng một ngày giống plan.json =====================
  function phaseForWeek(weeks, weekNum, rules) {
    const list = (rules.phases && rules.phases[String(weeks)]) || [{ name: 'Chính', from: 1, to: weeks }];
    const found = list.find(p => weekNum >= p.from && weekNum <= p.to);
    return found ? found.name : list[list.length - 1].name;
  }

  function findAltVariant(name, targetTier, params, catalog, eqSet, excludedSet, blockIndex) {
    const entry = catalog[name];
    if (!entry) return name;
    if (targetTier === 'full') {
      if (entry.requires.includes('dumbbell_pair') || entry.requires.includes('barbell')) return name;
      // Tìm bài cùng pattern có dumbbell_pair hoặc barbell
      const alt = Object.entries(catalog).find(([k, e]) =>
        k !== name && e.pattern === entry.pattern &&
        (e.requires.includes('dumbbell_pair') || e.requires.includes('barbell')) &&
        isEligible(k, e, entry.pattern, params, eqSet, excludedSet, blockIndex, false)
      );
      return alt ? alt[0] : name;
    }
    if (entry.requires.includes('dumbbell') || entry.requires.includes('bodyweight')) return name;
    const alt = Object.entries(catalog).find(([k, e]) =>
      k !== name && e.pattern === entry.pattern &&
      (e.requires.includes('dumbbell') || e.requires.includes('bodyweight')) &&
      isEligible(k, e, entry.pattern, params, eqSet, excludedSet, blockIndex, false)
    );
    return alt ? alt[0] : name;
  }

  function buildDay(program, date, catalog, rules, weights = null) {
    if (!program || !program.params || !Array.isArray(program.blocks) || !program.blocks.length) return null;
    const params = program.params;
    const start = params.startDate;
    const end = endDateOf(start, params.weeks);
    if (date < start || date > end) return null;

    const delta = diffDays(start, date);
    const week = Math.floor(delta / 7) + 1;
    const blockIdx = Math.min(program.blocks.length - 1, Math.floor((week - 1) / 8));
    const blkInfo = effectiveBlockForWeek(program, blockIdx, week);
    const blk = blkInfo.block;
    const dow = dowOf(date);
    const basePhase = phaseForWeek(params.weeks, week, rules);

    const isDeload = (params.weeks > 4) && (week % 4 === 0) && (week < params.weeks);
    const isTestWeek = (week === params.weeks) && !(params.age !== null && params.age < 18);
    const phase = isDeload ? `${basePhase} · Giảm tải` : (isTestWeek ? `${basePhase} · Kiểm tra` : basePhase);

    const stepsTarget = stepsTargetFor(params, week);
    const habits = ['Đủ đạm', `${formatSteps(stepsTarget)} bước`, 'Ngủ 7 tiếng'];
    const isMeasureDay = (delta % 28 === 0); // đầu mỗi chu kỳ 4 tuần
    const isPhotoDay = (delta % 28 === 0) || date === end;

    const schedMap = (program.scheduleChange && week >= program.scheduleChange.fromWeek && program.scheduleChange.scheduleByDow)
      ? program.scheduleChange.scheduleByDow
      : blk.scheduleByDow;
    const sessionKey = schedMap && schedMap[dow];
    if (!sessionKey || !blk.sessions[sessionKey]) {
      return {
        date,
        week,
        phase,
        session: 'Nghỉ',
        title: 'Nghỉ phục hồi',
        sessionKey: null,
        blockIndex: blockIdx,
        measure: isMeasureDay,
        photo: isPhotoDay,
        habits,
        notes: isMeasureDay ? ['Đầu chu kỳ 4 tuần: cân lại buổi sáng để cập nhật gợi ý tạ, đạm và nước.'] : [],
        singleMode: true,
        estimatedMinutes: 0,
        blocks: [{ type: 'rest', text: 'Nghỉ ngơi, đi bộ nhẹ cho đủ bước chân và ngủ đủ giấc.' }],
      };
    }

    const eqSet = normalizeEquipment(blkInfo.equipment);
    const excludedSet = new Set(Array.isArray(params.excluded) ? params.excluded : []);
    const hasTwoTiers = !isGym(params) && eqSet.has('dumbbell') && (eqSet.has('dumbbell_pair') || eqSet.has('barbell'));
    const warmMin = (params.age !== null && params.age !== undefined && params.age !== '' && Number(params.age) >= 50) ? 12 : 8;

    const blocks = [
      {
        type: 'warmup',
        minutes: warmMin,
        cue: 'Xoay khớp vai, hông, cổ tay, cổ chân 2 phút · đi bước đều tại chỗ · 10 squat nhẹ không tạ để làm nóng.',
      },
    ];

    const notes = [];
    if (isDeload) notes.push('Tuần giảm tải: mỗi bài bớt 1 hiệp, giữ nguyên mức tạ để cơ hồi phục.');
    if (isTestWeek) notes.push('Tuần kiểm tra: ghi lại số lần tối đa sạch form ở hiệp cuối mỗi bài chính.');
    if (isMeasureDay) notes.push('Đầu chu kỳ 4 tuần: cân lại để app cập nhật đạm, nước và gợi ý tạ cho bài chưa có log.');

    const finExclNow = new Set((Array.isArray(program.finisherExclusions) ? program.finisherExclusions : []).filter(fe => fe && (Number(fe.fromWeek) || 1) <= week).map(fe => fe.name));
    const machines = isGym(params) ? (blk.finisherExercises || []).filter(n => isCardioMachine(n, catalog) && !finExclNow.has(n)) : [];
    const turn = Math.max(0, Object.values(schedMap).indexOf(sessionKey));      // mỗi buổi trong tuần một máy khác nhau
    const machine = machines.length ? machines[turn % machines.length] : null;
    if (isGym(params)) blocks[0].cue = gymWarmupCue(machine, warmMin);

    const rawSlots = effectiveSlotsForWeek(program, blockIdx, sessionKey, week, catalog).slots;
    rawSlots.forEach(s => {
      let sets = Number(s.sets) || 3;
      if (effectiveLevel(params) === 'beginner' && week <= 2 && sets > 2) sets -= 1;
      if (isDeload && sets > 1) sets -= 1;

      const oneName = hasTwoTiers ? findAltVariant(s.name, 'one', params, catalog, eqSet, excludedSet, blockIdx) : s.name;
      const fullName = hasTwoTiers ? findAltVariant(s.name, 'full', params, catalog, eqSet, excludedSet, blockIdx) : s.name;
      const oneE = catalog[oneName] || catalog[s.name] || {};
      const fullE = catalog[fullName] || catalog[s.name] || {};

      const hint = startWeightHint(oneName, params, catalog, weights);
      const hintFull = fullName !== oneName ? startWeightHint(fullName, params, catalog, weights) : hint;

      blocks.push({
        type: 'exercise',
        one_dumbbell: {
          name: oneName,
          per_side: !!oneE.per_side,
          sets,
          reps_min: s.reps_min,
          reps_max: s.reps_max,
          reps_mode: s.reps_mode,
          rest: `${s.restSec}s`,
          superset_with_next: false,
          is_superset: false,
        },
        full_kit: {
          name: fullName,
          per_side: !!fullE.per_side,
          sets,
          reps_min: s.reps_min,
          reps_max: s.reps_max,
          reps_mode: s.reps_mode,
          rest: `${s.restSec}s`,
          superset_with_next: false,
          is_superset: false,
        },
        cue: '',
        leave_in_reserve: s.reps_mode === 'amrap_leave_in_reserve' ? '2' : null,
        start_weight_hint_one_dumbbell: hint || '',
        start_weight_hint_full_kit: hintFull || '',
        pattern: s.slotPattern || s.pattern,
      });
    });

    const effInfo = effectiveSlotsForWeek(program, blockIdx, sessionKey, week, catalog);
    // Buổi Cardio + Bụng ở phòng gym: tuần giảm tải vẫn có cardio, chỉ ngắn và nhẹ hơn
    const keepCardio = isGym(params) && sessionKey === 'Cardio + Bụng';
    let finMin = isDeload ? (keepCardio ? Math.round(effInfo.finisherMin * 0.7) : 0) : effInfo.finisherMin;
    let coolMin = 5;
    if (isGym(params) && !isDeload) {
      const now = estimateSessionMinutes([...blocks, { type: 'cooldown', minutes: coolMin }], params, catalog) + finMin;
      const lack = (Number(params.minutes) || 45) - 4 - now;
      if (lack > 0) {
        const more = gymTopUp(lack, warmMin, coolMin, finMin, !!machine);
        blocks[0].minutes = more.warmup;
        blocks[0].cue = gymWarmupCue(machine, more.warmup);
        coolMin = more.cooldown;
        finMin = more.cardio;
        if (effectiveLevel(params) === 'beginner' && week <= 2) notes.push('Hai tuần làm quen: mỗi bài bớt 1 hiệp, thời gian còn lại dành cho khởi động, cardio nhẹ và giãn cơ.');
      }
    }
    if (finMin > 0 && machine) {
      const others = machines.filter(n => n !== machine);
      const hard = params.goal === 'fat_loss' && effectiveLevel(params) !== 'beginner' && !isDeload && finMin >= 8;
      blocks.push({
        type: 'cardio',
        minutes: finMin,
        name: machine,
        text: `${machine} ${finMin} phút`,
        cue: `${hard
          ? '2 phút đầu nhẹ, sau đó xen kẽ 1 phút nhanh và 1 phút chậm, 1 phút cuối thả lỏng.'
          : 'Giữ nhịp đều, thở nhanh nhưng vẫn nói được câu ngắn, 1 phút cuối thả lỏng.'}${others.length ? ` Máy đang có người thì đổi sang: ${others.join(', ')}.` : ''}`,
      });
    } else if (finMin > 0) {
      const finExcl = new Set(
        (Array.isArray(program.finisherExclusions) ? program.finisherExclusions : [])
          .filter(fe => fe && (Number(fe.fromWeek) || 1) <= week)
          .map(fe => fe.name)
      );
      const rawFin = (blk.finisherExercises && blk.finisherExercises.length) ? blk.finisherExercises : ['Plank', 'Crunch'];
      const fList = rawFin.filter(n => !finExcl.has(n));
      const useList = fList.length ? fList : ['Plank', 'Crunch'].filter(n => !finExcl.has(n));
      if (useList.length) {
        blocks.push({
          type: 'cardio',
          minutes: finMin,
          text: `40/20 × ${useList.length} bài × ${Math.max(2, Math.round(finMin / Math.max(2, useList.length)))} vòng`,
          cue: `Bài: ${useList.join(' → ')}. Làm sạch form, kiểm soát nhịp thở.`,
        });
      }
    }

    blocks.push({
      type: 'cooldown',
      minutes: coolMin,
      cue: coolMin > 5
        ? 'Giãn cơ tĩnh 40 giây mỗi nhóm đã tập, làm 2 lượt, thêm hông, ngực và lưng trên. Hít thở sâu để hạ nhịp tim.'
        : 'Giãn cơ tĩnh 30–40 giây mỗi nhóm đã tập, hít thở sâu để hạ nhịp tim.',
    });

    const estMin = estimateSessionMinutes(blocks, params, catalog);
    const shortLbl = (rules.sessionShortLabel && rules.sessionShortLabel[sessionKey]) || sessionKey;

    return {
      date,
      week,
      phase,
      session: shortLbl,
      sessionKey,
      blockIndex: blockIdx,
      title: sessionKey,
      measure: isMeasureDay,
      photo: isPhotoDay,
      habits,
      notes,
      singleMode: !hasTwoTiers,
      isDeload,
      isTestWeek,
      estimatedMinutes: estMin,
      blocks,
    };
  }

  // ===================== Đọc khối & slot hiệu lực theo tuần (v3.0.2/v3.0.3: bất biến lịch sử qua blockRevisions & slotChanges) =====================
  function effectiveBlockForWeek(program, blockIndex, week) {
    const baseBlock = (program && program.blocks && program.blocks[blockIndex]) || null;
    const baseEq = (program && Array.isArray(program.baseEquipment))
      ? program.baseEquipment
      : ((program && program.params && program.params.equipment) || ['bodyweight']);
    const revs = (program && Array.isArray(program.blockRevisions)) ? program.blockRevisions : [];
    let best = null;
    let bestFrom = -1;
    for (const r of revs) {
      if (!r || r.blockIndex !== blockIndex || !r.block) continue;
      const fw = Math.max(1, Number(r.fromWeek) || 1);
      if (fw <= week && fw >= bestFrom) {
        best = r;
        bestFrom = fw;
      }
    }
    if (best) {
      return {
        block: best.block,
        fromWeek: Math.max(1, Number(best.fromWeek) || 1),
        equipment: Array.isArray(best.equipment) ? best.equipment : ((program.params && program.params.equipment) || ['bodyweight']),
      };
    }
    return { block: baseBlock, fromWeek: 1, equipment: baseEq };
  }

  function effectiveSlotsForWeek(program, blockIndex, sessionKey, week, catalog) {
    const { block: blk, fromWeek: revFromWeek } = effectiveBlockForWeek(program, blockIndex, week);
    if (!blk || !blk.sessions || !blk.sessions[sessionKey]) {
      return { slots: [], rawSlots: [], finisherMin: 0 };
    }
    const baseArr = blk.sessions[sessionKey];
    const slots = baseArr.map(s => Object.assign({}, s, { _removed: false }));
    const changes = Array.isArray(program.slotChanges) ? program.slotChanges : [];
    const applicable = changes
      .filter(sc => {
        if (!sc || sc.blockIndex !== blockIndex || sc.sessionKey !== sessionKey) return false;
        const fw = Math.max(1, Number(sc.fromWeek) || 1);
        return fw >= revFromWeek && fw <= week;
      })
      .sort((a, b) => (Number(a.fromWeek) || 1) - (Number(b.fromWeek) || 1));
    for (const sc of applicable) {
      if (sc.removed) {
        if (slots[sc.slotIndex]) slots[sc.slotIndex]._removed = true;
      } else if (sc.slot) {
        slots[sc.slotIndex] = Object.assign({}, sc.slot, { _removed: false });
      }
    }
    let finMin = (blk.finishers && blk.finishers[sessionKey]) || 0;
    const finChanges = Array.isArray(program.finisherChanges) ? program.finisherChanges : [];
    for (const fc of finChanges) {
      if (!fc || fc.blockIndex !== blockIndex || fc.sessionKey !== sessionKey) continue;
      const fw = Math.max(1, Number(fc.fromWeek) || 1);
      if (fw >= revFromWeek && fw <= week) {
        finMin = Number(fc.minutes) || 0;
      }
    }
    const active = slots.filter(s => s && !s._removed).map(({ _removed, ...rest }) => rest);
    return { slots: active, rawSlots: slots, finisherMin: finMin };
  }

  // ===================== Danh sách bài thay thế ("Đổi bài") =====================
  function swapCandidates(program, blockIndex, sessionKey, slotIndex, catalog, rules, profile = {}, week = null) {
    if (!program || !program.params || !program.blocks[blockIndex]) return [];
    const params = program.params;
    const effWeek = week !== null && week !== undefined ? Number(week) : (blockIndex * 8 + 1);
    const { equipment: effEq } = effectiveBlockForWeek(program, blockIndex, effWeek);
    const { rawSlots } = effectiveSlotsForWeek(program, blockIndex, sessionKey, effWeek, catalog);
    const curSlot = rawSlots[slotIndex];
    if (!curSlot || curSlot._removed) return [];
    const targetPattern = curSlot.slotPattern || curSlot.pattern;
    const eqSet = normalizeEquipment(effEq);
    const excludedSet = new Set(Array.isArray(profile.excluded) ? profile.excluded : (params.excluded || []));
    const inSession = new Set(rawSlots.filter((s, i) => i !== slotIndex && s && !s._removed).map(s => s.name));

    // Phòng gym: bài cùng kiểu (nhiều khớp hoặc đơn khớp) và hợp trình độ đứng đầu danh sách
    const curKind = (catalog[curSlot.name] || {}).kind;
    const gymSwapRank = n => gymScore(n, catalog[n], params, catalog) + (catalog[n].kind === curKind ? 10 : 0);
    return Object.entries(catalog)
      .filter(([name, entry]) => {
        if (name === curSlot.name) return false;
        if (inSession.has(name)) return false;
        return isEligible(name, entry, targetPattern, params, eqSet, excludedSet, blockIndex, false);
      })
      .map(([name, entry]) => ({ name, level: entry.level, requires: entry.requires, pattern: entry.pattern }))
      .sort((a, b) => (isGym(params) ? gymSwapRank(b.name) - gymSwapRank(a.name) : 0) || a.level - b.level || a.name.localeCompare(b.name));
  }

  // ===================== Cân thời gian 1 buổi & Đổi bài / Loại trừ (v3.0.2: bất biến lịch sử qua slotChanges) =====================
  function tuneSessionCopy(activeSlots, params, catalog, initialFinMin) {
    const slots = activeSlots.map(s => Object.assign({}, s));
    let finMin = Number(initialFinMin) || 0;
    const targetMin = Number(params.minutes) || 45;
    const minAllowed = targetMin - 5;
    const maxAllowed = targetMin + 5;
    const fSet = focusMuscleSet(params);

    for (let g = 0; g < 24; g++) {
      const est = estimateSlotListMinutes(slots, params, catalog, finMin, 1);
      if (est <= maxAllowed) break;
      const decIso = slots.filter(s => {
        const e = catalog[s.name];
        if (!e || s.sets <= 2) return false;
        const prim = (e.muscle_groups && e.muscle_groups.primary) || [];
        return e.kind !== 'compound' && !prim.some(m => fSet.has(m));
      }).sort((a, b) => b.sets - a.sets);
      if (decIso.length) { decIso[0].sets--; continue; }
      const anyDec = [...slots].reverse().find(s => s.sets > 2);
      if (anyDec) { anyDec.sets--; continue; }
      if (finMin > 0) { finMin = Math.max(0, finMin - 2); continue; }
      const anyDec1 = [...slots].reverse().find(s => s.sets > 1);
      if (anyDec1) { anyDec1.sets--; continue; }
      break;
    }

    for (let g = 0; g < 24; g++) {
      const est = estimateSlotListMinutes(slots, params, catalog, finMin, 1);
      if (est >= minAllowed) break;
      if (isGym(params)) {                                                      // phòng gym: bù bằng cardio nhẹ, phần còn lại buildDay lo, để không vượt trần hiệp
        if (finMin >= 12) return { slots, finMin, estimatedMinutes: targetMin - 4 };
        finMin = Math.min(12, Math.max(4, finMin + minAllowed - est));
        continue;
      }
      const grow = [...slots].sort((a, b) => a.sets - b.sets).find(s => s.sets < maxSetsFor(s.name, catalog));
      if (grow) { grow.sets++; continue; }
      if (finMin < 24) {
        finMin += Math.min(4, minAllowed - est);
        continue;
      }
      break;
    }
    return { slots, finMin, estimatedMinutes: estimateSlotListMinutes(slots, params, catalog, finMin, 1) };
  }

  function applySwap(program, blockIndex, sessionKey, slotIndex, newName, catalog, rules, fromWeek = null) {
    if (!program || !program.blocks || !program.blocks[blockIndex]) return { ok: false, error: 'invalid-block' };
    const effWeek = Math.max(1, Number(fromWeek) || (blockIndex * 8 + 1));
    const { block: blk } = effectiveBlockForWeek(program, blockIndex, effWeek);
    if (!blk || !blk.sessions || !blk.sessions[sessionKey]) return { ok: false, error: 'invalid-session' };
    const { rawSlots, finisherMin } = effectiveSlotsForWeek(program, blockIndex, sessionKey, effWeek, catalog);
    const curSlot = rawSlots[slotIndex];
    if (!curSlot || curSlot._removed) return { ok: false, error: 'invalid-slot' };
    const entry = catalog[newName];
    if (!entry) return { ok: false, error: 'unknown-exercise' };

    // Không cho tạo 2 bài trùng tên trong cùng 1 buổi
    if (rawSlots.some((s, i) => i !== slotIndex && s && !s._removed && s.name === newName)) {
      return { ok: false, error: 'duplicate-in-session' };
    }

    const p = basePrescription(newName, program.params, catalog, rules);
    const keepSets = Math.max(1, Math.min(maxSetsFor(newName, catalog), Number(curSlot.sets) || p.sets));
    const newSlot = {
      name: newName,
      pattern: entry.pattern,
      slotPattern: curSlot.slotPattern || curSlot.pattern,
      sets: keepSets,
      reps_min: p.reps_min,
      reps_max: p.reps_max,
      reps_mode: p.reps_mode,
      restSec: isGym(program.params) && (catalog[curSlot.name] || {}).kind === entry.kind ? Math.max(p.restSec, Number(curSlot.restSec) || 0) : p.restSec,
      origIdx: curSlot.origIdx,
    };

    // Chạy cân thời gian trên bản sao, KHÔNG sửa blk.sessions gốc
    const testRaw = rawSlots.map((s, i) => (i === slotIndex ? newSlot : Object.assign({}, s)));
    const activeCopy = testRaw.filter(s => s && !s._removed).map(({ _removed, ...rest }) => rest);
    const activeIdx = testRaw.slice(0, slotIndex).filter(s => s && !s._removed).length;
    const tuned = tuneSessionCopy(activeCopy, program.params, catalog, finisherMin);
    if (tuned.slots[activeIdx]) newSlot.sets = tuned.slots[activeIdx].sets;

    program.slotChanges = Array.isArray(program.slotChanges) ? program.slotChanges : [];
    // Xóa change cũ trùng khóa cùng hoặc sau fromWeek nếu có
    program.slotChanges = program.slotChanges.filter(sc =>
      !(sc.blockIndex === blockIndex && sc.sessionKey === sessionKey && sc.slotIndex === slotIndex && (Number(sc.fromWeek) || 1) === effWeek)
    );
    program.slotChanges.push({ fromWeek: effWeek, blockIndex, sessionKey, slotIndex, slot: newSlot });

    // Nếu các slot khác cần chỉnh số hiệp để khớp thời gian, ghi thêm slotChanges tương ứng từ effWeek
    let ai = 0;
    for (let i = 0; i < testRaw.length; i++) {
      if (!testRaw[i] || testRaw[i]._removed) continue;
      const tSlot = tuned.slots[ai++];
      if (i !== slotIndex && tSlot && tSlot.sets !== testRaw[i].sets) {
        const adj = Object.assign({}, testRaw[i], { sets: tSlot.sets });
        delete adj._removed;
        program.slotChanges = program.slotChanges.filter(sc =>
          !(sc.blockIndex === blockIndex && sc.sessionKey === sessionKey && sc.slotIndex === i && (Number(sc.fromWeek) || 1) === effWeek)
        );
        program.slotChanges.push({ fromWeek: effWeek, blockIndex, sessionKey, slotIndex: i, slot: adj });
      }
    }

    if (tuned.finMin !== finisherMin) {
      program.finisherChanges = Array.isArray(program.finisherChanges) ? program.finisherChanges : [];
      program.finisherChanges = program.finisherChanges.filter(fc =>
        !(fc.blockIndex === blockIndex && fc.sessionKey === sessionKey && (Number(fc.fromWeek) || 1) === effWeek)
      );
      program.finisherChanges.push({ fromWeek: effWeek, blockIndex, sessionKey, minutes: tuned.finMin });
    }

    // Lưu thêm overrides nhẹ để tương thích khi người dùng tạo lại toàn khối (đổi dụng cụ)
    program.overrides = program.overrides || {};
    program.overrides[blockIndex] = program.overrides[blockIndex] || {};
    program.overrides[blockIndex][sessionKey] = program.overrides[blockIndex][sessionKey] || {};
    program.overrides[blockIndex][sessionKey][slotIndex] = newName;

    return { ok: true, slot: newSlot, estimatedMinutes: tuned.estimatedMinutes };
  }

  function excludeExerciseFromProgram(program, name, fromWeek, catalog, rules) {
    if (!program || !program.params || !Array.isArray(program.blocks)) return { replaced: 0, removed: 0 };
    const startWeek = Math.max(1, Number(fromWeek) || 1);
    program.params.excluded = Array.isArray(program.params.excluded) ? [...new Set([...program.params.excluded, name])] : [name];
    program.finisherExclusions = Array.isArray(program.finisherExclusions) ? program.finisherExclusions : [];
    const existingFe = program.finisherExclusions.find(fe => fe && fe.name === name);
    if (existingFe) existingFe.fromWeek = Math.min(Number(existingFe.fromWeek) || startWeek, startWeek);
    else program.finisherExclusions.push({ fromWeek: startWeek, name });

    let replaced = 0;
    let removed = 0;
    const startBi = Math.min(program.blocks.length - 1, Math.floor((startWeek - 1) / 8));
    for (let bi = startBi; bi < program.blocks.length; bi++) {
      const effFromWeek = Math.max(startWeek, bi * 8 + 1);
      const { block: blk, equipment: effEq } = effectiveBlockForWeek(program, bi, effFromWeek);
      if (!blk || !blk.sessions) continue;
      for (const sk of Object.keys(blk.sessions)) {
        const { rawSlots } = effectiveSlotsForWeek(program, bi, sk, effFromWeek, catalog);
        for (let si = rawSlots.length - 1; si >= 0; si--) {
          const cur = rawSlots[si];
          if (!cur || cur._removed || cur.name !== name) continue;
          const cands = swapCandidates(program, bi, sk, si, catalog, rules, { excluded: program.params.excluded }, effFromWeek);
          if (cands.length) {
            const res = applySwap(program, bi, sk, si, cands[0].name, catalog, rules, effFromWeek);
            if (res.ok) { replaced++; continue; }
          }
          // Thử bài dự phòng hợp lệ chưa trùng trong buổi ở effFromWeek
          const latest = effectiveSlotsForWeek(program, bi, sk, effFromWeek, catalog).rawSlots;
          const curEntry = catalog[name];
          const eqSet = normalizeEquipment(effEq);
          const exclSet = new Set(program.params.excluded);
          const inSess = new Set(latest.filter((s, i) => i !== si && s && !s._removed).map(s => s.name));
          const gymAlt = isGym(program.params) && pickForGym(cur.slotPattern || cur.pattern, program.params, catalog, rules, eqSet, exclSet, bi, inSess, null, null, () => 0, null);
          const fallback = (gymAlt ? [gymAlt.name] : null) || Object.entries(catalog).find(([k, e]) =>
            k !== name && !inSess.has(k) && isEligible(k, e, null, program.params, eqSet, exclSet, bi, false) &&
            curEntry && e.kind === curEntry.kind
          ) || Object.entries(catalog).find(([k, e]) =>
            k !== name && !inSess.has(k) && isEligible(k, e, null, program.params, eqSet, exclSet, bi, false)
          );
          if (fallback) {
            const res2 = applySwap(program, bi, sk, si, fallback[0], catalog, rules, effFromWeek);
            if (res2.ok) { replaced++; continue; }
          }
          program.slotChanges = Array.isArray(program.slotChanges) ? program.slotChanges : [];
          program.slotChanges.push({ fromWeek: effFromWeek, blockIndex: bi, sessionKey: sk, slotIndex: si, removed: true });
          removed++;
        }
      }
    }
    return { replaced, removed };
  }

  // ===================== Dựng lại khối từ tuần hiện tại (v3.0.3: blockRevisions) =====================
  function rebuildProgramFromWeek(program, fromWeek, patch, catalog, rules, logs = {}) {
    if (!program || !program.params || !Array.isArray(program.blocks)) {
      return { ok: false, error: 'invalid-program' };
    }
    const effFrom = Math.max(1, Number(fromWeek) || 1);
    if (effFrom > 1 && !Array.isArray(program.baseEquipment)) {
      program.baseEquipment = Array.isArray(program.params.equipment) ? [...program.params.equipment] : ['bodyweight'];
    }
    if (patch && typeof patch === 'object') {
      if (Array.isArray(patch.equipment)) {
        program.params.equipment = isGym(program.params) ? gymEquipment(patch.equipment) : [...new Set(['bodyweight', ...patch.equipment])];
      }
      if (Array.isArray(patch.focus)) {
        program.params.focus = [...patch.focus];
      }
      if (Array.isArray(patch.excluded)) {
        program.params.excluded = [...new Set(patch.excluded)];
      }
    }
    const eqSet = normalizeEquipment(program.params.equipment);
    const exclSet = new Set(Array.isArray(program.params.excluded) ? program.params.excluded : []);

    // Lọc overrides còn hợp lệ với dụng cụ mới và danh sách loại trừ
    const validOverrides = {};
    const rawOv = program.overrides || {};
    for (const [biStr, sessMap] of Object.entries(rawOv)) {
      if (!sessMap || typeof sessMap !== 'object') continue;
      for (const [sk, slotMap] of Object.entries(sessMap)) {
        if (!slotMap || typeof slotMap !== 'object') continue;
        for (const [siStr, exName] of Object.entries(slotMap)) {
          const e = catalog[exName];
          if (!e) continue;
          if (exclSet.has(exName)) continue;
          if (!e.requires.every(r => eqSet.has(r))) continue;
          validOverrides[biStr] = validOverrides[biStr] || {};
          validOverrides[biStr][sk] = validOverrides[biStr][sk] || {};
          validOverrides[biStr][sk][siStr] = exName;
        }
      }
    }

    const rebuilt = createProgram(program.params, catalog, rules, logs, validOverrides);
    const startBlk = effFrom <= 1 ? 0 : Math.min(program.blocks.length - 1, Math.floor((effFrom - 1) / 8));

    if (effFrom <= 1) {
      program.blocks = rebuilt.blocks;
      program.blockRevisions = [];
      program.baseEquipment = [...program.params.equipment];
      if (Array.isArray(program.slotChanges)) {
        program.slotChanges = program.slotChanges.filter(sc => {
          if (!sc || sc.removed) return true;
          const e = sc.slot && catalog[sc.slot.name];
          if (!e) return false;
          return !exclSet.has(sc.slot.name) && e.requires.every(r => eqSet.has(r));
        });
      }
    } else {
      program.blockRevisions = Array.isArray(program.blockRevisions) ? program.blockRevisions : [];
      program.blockRevisions = program.blockRevisions.filter(r =>
        !(r && r.blockIndex >= startBlk && (Number(r.fromWeek) || 1) >= effFrom)
      );
      for (let bi = startBlk; bi < program.blocks.length; bi++) {
        if (rebuilt.blocks[bi]) {
          program.blockRevisions.push({
            fromWeek: Math.max(effFrom, bi * 8 + 1),
            blockIndex: bi,
            block: rebuilt.blocks[bi],
            equipment: [...program.params.equipment],
          });
        }
      }
      if (Array.isArray(program.slotChanges)) {
        program.slotChanges = program.slotChanges.filter(sc =>
          sc && (sc.blockIndex < startBlk || (Number(sc.fromWeek) || 1) < effFrom)
        );
      }
      if (Array.isArray(program.finisherChanges)) {
        program.finisherChanges = program.finisherChanges.filter(fc =>
          fc && (fc.blockIndex < startBlk || (Number(fc.fromWeek) || 1) < effFrom)
        );
      }
    }

    program.warnings = rebuilt.warnings;
    return { ok: true, fromWeek: effFrom, startBlk };
  }

  window.Generator = {
    mulberry32,
    snapToMonday,
    endDateOf,
    calcBMI,
    nutritionTargets,
    goalWeightTarget,
    checkGoalWeightPace,
    stepsTargetFor,
    formatSteps,
    startingPushup,
    startingPullup,
    startWeightHint,
    weightStep,
    estimateSessionMinutes,
    scheduleSessionsToDays,
    computeWeeklyVolume,
    createProgram,
    generateBlock,
    buildDay,
    effectiveBlockForWeek,
    effectiveSlotsForWeek,
    swapCandidates,
    applySwap,
    excludeExerciseFromProgram,
    rebuildProgramFromWeek,
    maxSetsFor,
    normalizeParams,
    maxConsecutiveDays,
  };
})();
