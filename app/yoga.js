/* Bộ tạo lịch Yoga: chỉ hàm thuần, không đụng DOM hay localStorage. Chạy được cả trong Node (tools/test_yoga.js).
 * Cùng params + cùng ngày luôn ra cùng một buổi (ngẫu nhiên có seed).
 * Khuôn dữ liệu: docs/HOP_DONG_GYM_YOGA.md. Nội dung tư thế và chủ đề: data/yoga.json.
 *
 * Cách xếp một buổi:
 *   1. Lọc tư thế theo trình độ, chỗ đau, tuổi, buổi nhẹ.
 *   2. Chọn chủ đề của ngày, rồi tư thế chính (peak) theo chủ đề.
 *   3. Mỗi tư thế có số `order` (đứng → sấp → quỳ → ngồi → nằm). Đứng trước peak thì vào chuỗi chính,
 *      đứng sau thì vào phần giãn, nên người tập chỉ đi từ cao xuống thấp một lần.
 *   4. Thêm dần tư thế vào phần đang thiếu giờ nhất, hết tư thế mới lặp vòng, cuối cùng co giãn số giây cho đúng `minutes`.
 */
(() => {
  'use strict';
  const LEVELS = ['beginner', 'novice', 'intermediate', 'advanced'];         // Dễ, Trung bình, Khó, Chuyên nghiệp
  const GOALS = ['flexibility', 'strength', 'relax', 'back_care'];
  const PROPS = ['mat', 'block', 'strap', 'bolster', 'chair'];
  const LIMITS = ['knee', 'lower_back', 'shoulder', 'wrist', 'neck'];
  const DEFAULT_DAYS = { 2: [2, 5], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] };
  const LIGHT_MAX_MINUTES = 30;

  // ===================== Ngày tháng (thuần) =====================
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parse(s)) === s;
  const snapToMonday = s => addDays(s, (8 - parse(s).getDay()) % 7);      // giống Generator.snapToMonday

  // ===================== Ngẫu nhiên có seed =====================
  function hash(...parts) {
    let h = 2166136261;
    for (const c of parts.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return h >>> 0;
  }
  const rand = (...parts) => hash(...parts) / 4294967296;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const round5 = v => Math.round(v / 5) * 5;
  const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);

  // ===================== Thông số =====================
  function normalizeParams(raw) {
    raw = raw || {};
    const oneOf = (list, v, def) => (list.includes(v) ? v : def);
    const subset = (list, v, def) => (Array.isArray(v) ? list.filter(x => v.includes(x)) : def);
    const num = v => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
    const days = Array.isArray(raw.trainingDays)
      ? [...new Set(raw.trainingDays.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))].sort((a, b) => a - b) : [];
    const daysPerWeek = oneOf([2, 3, 4, 5, 6], Number(raw.daysPerWeek), DEFAULT_DAYS[days.length] ? days.length : 3);
    const gender = raw.gender === 'female' ? 'female' : 'male';
    return {
      kind: 'yoga',
      name: String(raw.name || 'Lịch Yoga').trim() || 'Lịch Yoga',
      startDate: snapToMonday(isDate(raw.startDate) ? raw.startDate : '2027-02-08'),
      weeks: oneOf([4, 13, 26, 52], Number(raw.weeks), 4),
      gender,
      level: oneOf(LEVELS, raw.level, 'beginner'),
      goal: oneOf(GOALS, raw.goal, 'flexibility'),
      daysPerWeek,
      trainingDays: days.length === daysPerWeek ? days : DEFAULT_DAYS[daysPerWeek].slice(),
      minutes: oneOf([15, 20, 30, 45, 60], Number(raw.minutes), 20),
      props: subset(PROPS, raw.props, ['mat']),
      limitations: subset(LIMITS, raw.limitations, []),
      cycleCare: gender === 'female' && raw.cycleCare === true,
      pregnant: raw.pregnant === true,
      lightDates: Array.isArray(raw.lightDates) ? [...new Set(raw.lightDates.filter(isDate))].sort() : [],
      age: num(raw.age),
      weightKg: num(raw.weightKg),
      heightCm: num(raw.heightCm),
      seed: num(raw.seed) === null ? 1 : Number(raw.seed),
    };
  }

  // ===================== Giai đoạn =====================
  function phaseList(weeks, data) {
    const learn = clamp(Math.round(weeks * 0.2), 1, 4);
    const base = Math.round(weeks * 0.55);
    const deepen = weeks - (weeks >= 26 ? 4 : 1);
    const ends = [learn, base, deepen, weeks];
    return data.phases.map((ph, i) => ({ index: i, id: ph.id, label: ph.label, text: ph.text, fromWeek: i ? ends[i - 1] + 1 : 1, toWeek: ends[i] }));
  }

  // ===================== Tư thế nào tập được =====================
  // Tập đều một thời gian thì mở thêm tư thế khó hơn một bậc
  function maxLevel(params, week) {
    const base = LEVELS.indexOf(params.level) + 1;
    if (base === 1) return week > 8 ? 2 : 1;
    if (base === 2) return week > 13 && !(params.age >= 55) ? 3 : 2;
    return base === 4 && canBearLoad(params) ? 4 : 3;
  }
  // Trồng chuối, thăng bằng trên tay: cổ, vai và cổ tay gánh gần hết sức nặng, nên xét thêm tuổi và cân nặng
  function canBearLoad(params) {
    const bmi = params.weightKg && params.heightCm ? params.weightKg / Math.pow(params.heightCm / 100, 2) : 0;
    return !(params.age !== null && (params.age >= 55 || params.age < 16)) && bmi < 30;
  }
  const canInvert = params => LEVELS.indexOf(params.level) >= 2 && canBearLoad(params);
  function isEligible(name, params, data, opts = {}) {
    const x = data.poses[name];
    if (!x || x.level > (opts.maxLevel || maxLevel(params, opts.week || 1))) return false;
    if (x.stress.some(s => params.limitations.includes(s))) return false;
    if (x.strict_level && !canInvert(params)) return false;
    if (opts.light && (!x.gentle || x.inversion || x.deep_twist)) return false;
    return true;
  }
  // Tư thế dễ hơn mà người này tập được (đi tiếp xuống nếu tư thế gợi ý lại dính chỗ đau)
  function easierPose(name, raw, data, opts = {}) {
    const params = normalizeParams(raw);
    let cur = data.poses[name] && data.poses[name].easier;
    while (cur && !isEligible(cur, params, data, { maxLevel: 4, light: opts.light })) cur = data.poses[cur].easier;
    return cur || null;
  }

  // ===================== Điểm chọn tư thế =====================
  const GOAL_AREAS = {
    flexibility: ['hips', 'hamstrings', 'spine', 'chest', 'sides'],
    strength: ['legs', 'core', 'balance', 'back_strength'],
    relax: ['calm', 'hips', 'spine'],
    back_care: ['spine', 'hips', 'back_strength', 'hamstrings'],
  };
  // Khuynh hướng mặc định, chỉ cộng điểm nhẹ chứ không loại tư thế nào: nam hay cứng hông và đùi sau,
  // nữ thường dẻo sẵn nên được thêm phần giữ vững và khỏe. Tập lâu rồi thì khác biệt này giảm một nửa.
  const GENDER_AREAS = {
    male: { areas: ['hips', 'hamstrings'], bonus: 1 },
    female: { areas: ['legs', 'core', 'back_strength', 'balance'], bonus: 0.6 },
  };
  function scorePose(name, ctx) {
    const { params, theme, data } = ctx, x = data.poses[name];
    const has = areas => x.areas.some(a => areas.includes(a));
    let s = rand(ctx.key, name) * 1.6;
    if (has(theme.areas)) s += 2;
    if (has(GOAL_AREAS[params.goal])) s += 0.5;
    const g = GENDER_AREAS[params.gender];
    if (has(g.areas)) s += g.bonus * (LEVELS.indexOf(params.level) >= 2 ? 0.5 : 1);
    if (params.goal === 'strength' && x.hold === 'active') s += 0.6;
    if (params.goal === 'relax' || ctx.light) s += x.hold === 'active' ? -1.5 : 0.8;
    if (x.level > 1) s += 0.7 * Math.max(ctx.progress, LEVELS.indexOf(params.level) >= 2 ? 0.7 : 0);
    if (name === 'Tư thế núi' || name === 'Gác chân lên tường') s -= 1.5;      // chỉ lấp chỗ trống
    return s;
  }

  // ===================== Số giây giữ =====================
  // { t: mong muốn, lo, hi }: phần co giãn cuối cùng không bao giờ ra ngoài khoảng lo..hi
  function holdRange(name, ctx, role) {
    const x = ctx.data.poses[name], b = x.secs, lv = LEVELS.indexOf(ctx.params.level), h = 0.88 + 0.3 * ctx.progress;
    const T = ctx.T;
    if (name === 'Thư giãn nằm ngửa') {
      return { t: round5(clamp(T * ctx.shares.rest, 90, 540)), lo: Math.max(60, round5(T * 0.06)), hi: clamp(round5(T * 0.2), 180, 720) };
    }
    if (name === 'Ngồi thở') return { t: round5(clamp(T * ctx.shares.breath, 60, 240)), lo: 45, hi: 360 };
    if (role === 'round') return { t: x.flow_secs, lo: Math.max(10, round5(x.flow_secs * 0.7)), hi: round5(x.flow_secs * 1.4) };
    if (x.hold === 'rest') return { t: round5(b * (T >= 2700 ? 1.8 : 1.2)), lo: 90, hi: 480 };
    if (x.hold === 'move') return { t: b, lo: 10, hi: round5(b * 1.5) };
    if (x.hold === 'dynamic') return { t: b, lo: 30, hi: 90 };
    // Buổi dài thì giữ lâu hơn chứ không nhồi thêm tư thế
    const peak = (role === 'peak' ? 1.2 : 1) * { 15: 0.95, 20: 1, 30: 1.05, 45: 1.2, 60: 1.3 }[ctx.minutes];
    if (x.hold === 'active') {
      const most = x.level === 4 ? 1.5 : [1.5, 1.8, 2.1, 2.2][lv];           // tư thế khó nhất thì giữ ngắn, đẹp rồi xuống
      return { t: b * h * peak * [1, 1.1, 1.25, 1.3][lv], lo: round5(Math.max(Math.min(15, b), b * 0.65)), hi: round5(Math.min(75, b * most)) };
    }
    const stiff = ctx.params.gender === 'male' && lv < 2 && x.areas.some(a => a === 'hips' || a === 'hamstrings') ? 1.12 : 1;
    const slow = ctx.params.goal === 'relax' || ctx.light ? 1.6 : 1;
    return { t: b * h * peak * stiff * slow * [1, 1.08, 1.15, 1.2][lv], lo: round5(b * 0.65), hi: round5(Math.min(150, b * 2.5)) };
  }

  // ===================== Chuyển tư thế =====================
  function restSecs(prev, next, ctx) {
    const a = ctx.data.poses[prev.pose], b = ctx.data.poses[next.pose];
    const extra = ctx.params.age >= 55 ? 3 : 0;
    if (prev.pose === next.pose) return (next.side === 'right' ? 5 : 10) + extra;
    if (prev.role === 'round' && next.role === 'round') return 5 + extra;
    if ((b.needs && b.needs.length) || next.pose === 'Gác chân lên tường') return 15 + extra;
    if (a.position === b.position) return (ctx.params.level === 'beginner' ? 8 : 5) + extra;
    if (a.position === 'stand' && (b.position === 'seated' || b.position === 'supine')) return 15 + extra;
    return 10 + extra;
  }
  function restMeta(prev, next, ctx) {
    const t = ctx.data.transitions;
    if (prev.pose === next.pose) return next.side === 'right' ? t.side : t.repeat;
    if (next.side && prev.side && prev.side !== next.side && prev.chain && prev.chain === next.chain) return t.side;
    const a = ctx.data.poses[prev.pose].position, b = ctx.data.poses[next.pose].position;
    return a === b ? t.same : (t[`${a}>${b}`] || t.same);
  }

  // ===================== Dụng cụ =====================
  function propFor(name, params, data) {
    const x = data.poses[name];
    const id = x.props.find(p => params.props.includes(p));
    if (id) return { id, text: id === x.props[0] ? x.prop_cue : x.prop_alt[id] };
    const need = (x.needs || [])[0];                                        // tư thế bắt buộc có dụng cụ: chỉ cách thay
    return need ? { id: need, text: `${data.propSwaps[need]} ${x.prop_cue}`, swap: true } : null;
  }

  // ===================== Xếp một buổi =====================
  // Phần thời gian cho từng khúc của buổi
  const SHARES = {
    flexibility: { breath: 0.06, warm: 0.14, rounds: 0.14, stand: 0.2, active: 0.07, cool: 0.24, rest: 0.09 },
    strength: { breath: 0.05, warm: 0.11, rounds: 0.18, stand: 0.27, active: 0.14, cool: 0.13, rest: 0.08 },
    relax: { breath: 0.09, warm: 0.17, rounds: 0, stand: 0.09, active: 0, cool: 0.4, rest: 0.16 },
    back_care: { breath: 0.06, warm: 0.17, rounds: 0.05, stand: 0.14, active: 0.13, cool: 0.28, rest: 0.1 },
    light: { breath: 0.1, warm: 0.2, rounds: 0, stand: 0.03, active: 0, cool: 0.4, rest: 0.17 },
  };
  const MAX_ROUNDS = { 15: 1, 20: 2, 30: 3, 45: 4, 60: 5 };
  // Số tư thế khác nhau tối đa của từng khúc, để mỗi ngày có trọng tâm riêng thay vì dùng hết thư viện
  const MAX_POSES = {
    15: { warm: 2, stand: 3, active: 1, cool: 3 },
    20: { warm: 2, stand: 4, active: 1, cool: 3 },
    30: { warm: 3, stand: 4, active: 2, cool: 5 },
    45: { warm: 4, stand: 5, active: 2, cool: 6 },
    60: { warm: 4, stand: 6, active: 3, cool: 7 },
  };
  const CHAIN = ['Chiến binh 1', 'Chiến binh 2', 'Góc nghiêng duỗi dài', 'Tam giác'];

  function salutation(ok, ctx) {
    const has = names => names.filter(ok);
    if (['Gập người về trước', 'Plank cao', 'Chó úp mặt'].every(ok)) {
      const strong = ctx.params.level !== 'beginner' && ok('Hạ người bốn điểm');
      const back = strong && ok('Chó ngửa mặt') ? 'Chó ngửa mặt' : 'Rắn hổ mang';
      return has(['Vươn tay lên cao', 'Gập người về trước', 'Nâng nửa lưng', 'Plank cao', strong ? 'Hạ người bốn điểm' : '', back, 'Chó úp mặt']);
    }
    const standing = has(['Vươn tay lên cao', 'Gập người về trước', 'Nâng nửa lưng', 'Ghế']);
    return standing.length >= 3 ? standing : [];
  }

  function composeSteps(ctx) {
    const { params, data, theme, T } = ctx, poses = data.poses;
    const ok = n => isEligible(n, params, data, { maxLevel: ctx.maxLevel, light: ctx.light });
    const all = Object.keys(poses).filter(ok);
    // Mỗi buổi tạm cất đi vài tư thế để các ngày trong tuần khác nhau (chỉ khi còn nhiều lựa chọn)
    const keep = new Set(theme.peaks.filter(n => ok(n) && poses[n].level >= 3).flatMap(n => poses[n].prep || []));      // bước chuẩn bị của tư thế khó thì không cất
    const names = all.length < 13 ? all : all.filter(n => theme.peaks.includes(n) || keep.has(n) || poses[n].hold === 'rest' || (all.length < 20 && poses[n].position === 'stand') || rand(ctx.key, 'skip', n) >= 0.18);
    const score = {};
    names.forEach(n => { score[n] = scorePose(n, ctx); });
    const byScore = list => list.sort((a, b) => score[b] - score[a]);
    const ord = n => poses[n].order;
    const sortKey = {};                                                      // xáo nhẹ hai tư thế sát nhau, ít tư thế thì xáo nhiều hơn cho đỡ giống
    names.concat(all).forEach(n => { sortKey[n] = ord(n) + ((ord(n) >= 2 && ord(n) <= 9) || (ord(n) >= 41 && ord(n) <= 46) ? rand(ctx.key, 'order', n) * (ord(n) > 40 ? 5 : all.length < 20 ? 6 : 1.6) : 0); });

    // --- Tư thế chính: xoay vòng trong danh sách của chủ đề, miễn là trước và sau nó còn tư thế để xếp
    const flowBefore = pk => names.filter(n => n !== pk && ord(n) >= 0 && ord(n) < ord(pk) && n !== 'Tư thế núi');
    const coolAfter = pk => names.filter(n => n !== pk && ord(n) > ord(pk) && ord(n) < 99 && poses[n].hold === 'passive');
    let peaks = theme.peaks.filter(ok);
    peaks = [...peaks, ...names.filter(n => poses[n].peak_soft && !peaks.includes(n))].map((n, i) => ({ n, first: i < peaks.length }));
    const fits = peaks.filter(p => flowBefore(p.n).length && coolAfter(p.n).length);
    // Ít tư thế quá thì ưu tiên tư thế chính còn chừa lại từ 2 tư thế giãn để lặp vòng
    if (names.length < 14) { const roomy = fits.filter(p => coolAfter(p.n).length >= 2); if (roomy.length) fits.splice(0, fits.length, ...roomy); }
    let pool = fits.some(p => p.first) ? fits.filter(p => p.first) : (fits.length ? fits : peaks);
    // Mức Khó và Chuyên nghiệp: tư thế chính phải xứng tầm, miễn là còn từ 2 lựa chọn
    const lv = LEVELS.indexOf(params.level), hard = lv >= 2 && !ctx.light ? pool.filter(p => poses[p.n].level >= lv) : [];
    if (hard.length >= 2) pool = hard;
    const peak = pool[ctx.turn % pool.length].n;

    const used = new Set([peak, 'Ngồi thở', 'Thư giãn nằm ngửa']);
    const rest = (poses[peak].counter || []).find(ok) || null;               // tư thế thả lỏng ngay sau tư thế chính
    const counter = rest && poses[rest].position !== 'supine' ? rest : null; // tư thế nằm thì gộp luôn vào phần giãn
    if (rest) used.add(rest);
    const coolFrom = Math.max(ord(peak), counter ? ord(counter) : -1);

    // --- Chuỗi chào mặt trời (hoặc bản chỉ đứng khi đau cổ tay, vai)
    const round = ctx.shares.rounds ? salutation(n => ok(n) && n !== peak && n !== counter, ctx) : [];
    let maxRounds = round.length ? Math.min(MAX_ROUNDS[ctx.minutes], params.goal === 'back_care' ? (ctx.minutes >= 30 ? 1 : 0) : 9) : 0;
    if (ctx.progress < 0.15) maxRounds = Math.min(maxRounds, 3);
    const flowParts = { rounds: 0, stand: [], active: [], pre: [] };
    if (maxRounds) round.forEach(n => used.add(n));                          // đã có trong chuỗi thì không xếp lẻ nữa
    const warm = [], cool = rest && !counter ? [rest] : [];
    const caps = Object.assign({}, MAX_POSES[ctx.minutes]);
    const isStand = n => poses[n].position === 'stand';
    const floorOnly = ctx.light && names.filter(n => !isStand(n)).length >= 7;     // buổi nhẹ: ở luôn dưới thảm
    const repeat = { stand: 1, cool: 1, pre: 1 };

    // Tư thế cần khởi động đúng vùng thì chỉ làm tư thế chính, không dùng để lấp chỗ trống
    const prep = (poses[peak].prep || []).filter(ok);
    const names0 = names.filter(n => prep.includes(n) || !(poses[n].level === 4 || (poses[n].level === 3 && poses[n].peak && !isStand(n))));
    const cands = {
      warm: () => names0.filter(n => poses[n].warm && !used.has(n) && !(isStand(n) && (floorOnly || maxRounds))),
      stand: () => names0.filter(n => !used.has(n) && ord(n) >= 0 && ord(n) <= 12 && ord(n) < ord(peak)
        && !(floorOnly && isStand(n))
        && !(poses[n].hold === 'passive' && isStand(n) && flowParts.stand.some(k => isStand(k) && poses[k].hold === 'passive'))   // một thế gập người đứng là đủ
        && !(n === 'Lunge thấp' && warm.some(isStand))                                              // đang đứng thì không quỳ xuống rồi đứng lại
        && !(params.goal === 'relax' && poses[n].hold === 'active' && poses[n].areas.includes('legs') && n !== 'Tam giác')),
      active: () => names0.filter(n => ctx.shares.active && !used.has(n) && ord(n) >= 20 && ord(n) < ord(peak) && poses[n].hold === 'active' && !poses[n].inversion),
      pre: () => names0.filter(n => !used.has(n) && ord(n) >= 20 && ord(n) < ord(peak) && poses[n].hold !== 'active'),
      cool: () => names0.filter(n => !used.has(n) && ord(n) > coolFrom && ord(n) < 99 && (poses[n].hold === 'passive' || poses[n].hold === 'rest')),
    };
    const lists = { warm, stand: flowParts.stand, active: flowParts.active, pre: flowParts.pre, cool };
    const put = (part, n) => { lists[part].push(n); used.add(n); };

    // --- Khung tối thiểu
    const hipFirst = params.gender === 'male' && lv < 2 && !ctx.light
      ? byScore(cands.warm().filter(n => poses[n].areas.includes('hips') && n !== 'Em bé'))[0] : null;
    const firstWarm = hipFirst || byScore(cands.warm())[0] || 'Tư thế núi';
    put('warm', firstWarm);
    if (maxRounds && (ctx.minutes >= 20 || round.some(n => (poses[peak].prep || []).includes(n)))) flowParts.rounds = 1;
    const addPrep = () => {
      const part = ['stand', 'active', 'pre', 'warm'].find(p => cands[p]().some(n => prep.includes(n)));
      if (part) put(part, prep.find(n => cands[part]().includes(n)));
    };
    const ready = () => prep.some(n => used.has(n) && n !== counter);
    if (prep.length && !ready() && (!flowParts.rounds || poses[peak].level >= 3)) addPrep();
    if (poses[peak].level === 4 && ctx.minutes >= 20) addPrep();             // tư thế khó nhất: chuẩn bị thêm một bậc nữa
    if (!cool.length) { const c = byScore(cands.cool().filter(n => poses[n].hold === 'passive'))[0]; if (c) put('cool', c); }
    if ((params.goal === 'relax' || theme.id === 'sleep') && ctx.minutes >= 20 && !ctx.light && !used.has('Gác chân lên tường')
      && cands.cool().includes('Gác chân lên tường')) put('cool', 'Gác chân lên tường');

    // --- Trải thành danh sách tư thế (chưa có bước chuyển)
    const expand = (list, role, times = 1) => {
      const out = [], sorted = list.slice().sort((a, b) => sortKey[a] - sortKey[b]);
      const units = [];
      const chainMax = ctx.light || params.goal === 'relax' ? 1 : [1, 2, 3, 3][lv];
      sorted.forEach(n => {                                                  // nối vài thế đứng một bên thành chuỗi: hết bên trái rồi mới sang phải
        const last = units[units.length - 1];
        if (role === 'stand' && last && CHAIN.includes(n) && CHAIN.includes(last[0]) && last.length < chainMax) last.push(n); else units.push([n]);
      });
      for (let r = 0; r < times; r++) {
        units.forEach((u, ui) => (poses[u[0]].per_side ? ['left', 'right'] : [null]).forEach(side => u.forEach(pose => out.push({
          pose, side, role, tag: times > 1 ? `Vòng ${r + 1}/${times}` : '', chain: u.length > 1 ? `${role}${r}${ui}` : null,
        }))));
      }
      return out;
    };
    const peakTimes = poses[peak].hold !== 'active' ? 1 : poses[peak].per_side ? (ctx.minutes >= 30 ? 2 : 1) : (ctx.minutes >= 45 && params.goal === 'strength' ? 3 : ctx.minutes >= 20 ? 2 : 1);
    const layout = () => {
      const roundItems = [];
      for (let r = 0; r < flowParts.rounds; r++) {
        if (r === 0 && !warm.includes('Tư thế núi')) roundItems.push({ pose: 'Tư thế núi', side: null, role: 'round', tag: '' });
        round.forEach(pose => roundItems.push({ pose, side: null, role: 'round', tag: `Vòng ${r + 1}/${flowParts.rounds}` }));
      }
      const preAll = [...flowParts.active, ...flowParts.pre];
      const warmSorted = warm.slice().sort((a, b) => poses[a].warm - poses[b].warm);
      const warmItems = [];
      warmSorted.forEach(n => (poses[n].per_side ? ['left', 'right'] : [null]).forEach(side => warmItems.push({ pose: n, side, role: 'warm', tag: '' })));
      const wall = cool.includes('Gác chân lên tường');
      const coolSet = cool.filter(n => n !== 'Gác chân lên tường');
      // Lặp vòng chỉ ở nhóm nằm (hoặc ngồi) để không phải ngồi dậy rồi nằm xuống nhiều lần
      const supine = coolSet.filter(n => poses[n].position === 'supine'), high = coolSet.filter(n => poses[n].position !== 'supine');
      const repSupine = supine.length >= 2;
      return {
        breath: [{ pose: 'Ngồi thở', side: null, role: 'breath', tag: '' }],
        warmup: warmItems,
        flow: [...roundItems, ...expand(flowParts.stand, 'stand', repeat.stand), ...expand(preAll, 'pre', repeat.pre)],
        peak: expand([peak], 'peak', 1).concat(...Array.from({ length: peakTimes - 1 }, () => expand([peak], 'peak', 1)))
          .map((it, i, all) => (peakTimes > 1 ? Object.assign(it, { tag: `Lượt ${Math.floor(i * peakTimes / all.length) + 1}/${peakTimes}` }) : it)),
        cooldown: [
          ...(counter ? expand([counter], 'cool') : []),
          ...expand(high, 'cool', repSupine ? 1 : repeat.cool), ...expand(supine, 'cool', repSupine ? repeat.cool : 1),
          ...(wall ? expand(['Gác chân lên tường'], 'cool') : []),
          { pose: 'Thư giãn nằm ngửa', side: null, role: 'rest', tag: '' },
        ],
      };
    };
    // Trải phẳng, gắn khoảng giây, tính tổng (kèm bước chuyển)
    const cache = {};
    const range = it => { const c = cache[it.role] || (cache[it.role] = {}); return c[it.pose] || (c[it.pose] = holdRange(it.pose, ctx, it.role)); };
    const measure = () => {
      const parts = layout();
      const items = ['breath', 'warmup', 'flow', 'peak', 'cooldown'].flatMap(p => parts[p].map(it => Object.assign(it, { part: p, r: range(it) })));
      let rests = 0;
      items.forEach((it, i) => { it.rest = i ? restSecs(items[i - 1], it, ctx) : 0; rests += it.rest; });
      return { items, rests, t: rests + sum(items, x => x.r.t), hi: rests + sum(items, x => x.r.hi) };
    };

    // --- Lấp dần: phần nào đang thiếu giờ nhất so với tỷ lệ thì thêm trước
    const spent = part => {
      const cost = (n, role) => holdRange(n, ctx, role).t * (poses[n].per_side ? 2 : 1) + 10;
      if (part === 'rounds') return flowParts.rounds * sum(round, n => poses[n].flow_secs + 5);
      if (part === 'cool') return sum([...cool, ...flowParts.pre, ...(counter ? [counter] : [])], n => cost(n, 'cool'));
      return sum(lists[part], n => cost(n, part));
    };
    let m = measure();
    const fill = () => { const closed = new Set(); for (let guard = 0; guard < 60 && m.t < T * 0.97; guard++) {
      const open = ['warm', 'rounds', 'stand', 'active', 'cool'].filter(p => !closed.has(p))
        .map(p => ({ p, ratio: spent(p) / Math.max(1, T * ctx.shares[p]) - (ctx.shares[p] ? 0 : -50) }))
        .sort((a, b) => a.ratio - b.ratio);
      if (!open.length) break;
      const { p, ratio } = open[0];
      let undo = null;
      const count = p === 'cool' ? cool.length + flowParts.pre.length : (lists[p] || []).length;
      if (count >= caps[p]) { closed.add(p); continue; }
      if (p === 'rounds') {
        if (flowParts.rounds < maxRounds && ratio < 1) { flowParts.rounds++; undo = () => { flowParts.rounds--; }; }
      } else {
        // Phần giãn của buổi có tư thế chính nằm sâu (ngồi, ngửa) thì trải cả trước lẫn sau tư thế chính
        const at = p === 'cool' && spentPre() < spentCool() && cands.pre().length ? 'pre' : (p === 'cool' && !cands.cool().length ? 'pre' : p);
        const n = byScore(cands[at]())[0];
        if (n) { put(at, n); undo = () => { lists[at].pop(); used.delete(n); }; }
      }
      if (!undo) { closed.add(p); continue; }
      const next = measure();
      if (next.t > T * 1.1) { undo(); closed.add(p); } else m = next;
    } };
    fill();
    // Còn thiếu nhiều: lặp vòng hai chuỗi đứng, rồi mới nới số tư thế
    if (m.t < T * 0.88 && flowParts.stand.length >= 2 && params.goal !== 'relax') {
      repeat.stand = 2;
      const next = measure();
      if (next.t > T * 1.1) repeat.stand = 1; else m = next;
    }
    for (let i = 0; i < 4 && m.t < T * 0.88; i++) { Object.keys(caps).forEach(k => { caps[k]++; }); fill(); }
    function spentPre() { return sum(flowParts.pre, n => poses[n].secs * (poses[n].per_side ? 2 : 1)); }
    function spentCool() { return sum(cool, n => poses[n].secs * (poses[n].per_side ? 2 : 1)); }
    // Chuỗi chính luôn có ít nhất một tư thế
    if (!m.items.some(x => x.part === 'flow')) {
      const n = byScore([...cands.stand(), ...cands.pre(), ...cands.active()])[0];
      if (n) put(ord(n) <= 12 ? 'stand' : (poses[n].hold === 'active' ? 'active' : 'pre'), n);
      else if (warm.length > 1) flowParts.stand.push(warm.pop());
      else flowParts.stand.push('Tư thế núi');
      m = measure();
    }
    // --- Quá ít tư thế giãn: cho tập lại thế nằm đã dùng ở chuỗi chính, để có cặp mà lặp vòng
    if ((m.t * 1.35 < T || m.hi < T) && cool.filter(n => poses[n].hold === 'passive' && poses[n].position === 'supine').length < 2) {
      all.filter(n => n !== peak && poses[n].hold === 'passive' && poses[n].position === 'supine' && !cool.includes(n)).slice(0, 2).forEach(n => cool.push(n));
      m = measure();
    }
    // --- Hết tư thế hợp mà vẫn thiếu giờ: lặp vòng nhóm có từ 2 tư thế, nhóm lặp ít nhất trước
    for (let guard = 0; guard < 12 && (m.t * 1.35 < T || m.hi < T); guard++) {
      const supine = cool.filter(n => poses[n].position === 'supine' && n !== 'Gác chân lên tường').length;
      const high = cool.filter(n => poses[n].position !== 'supine').length;
      const can = [
        ['stand', flowParts.stand.length >= 2 ? 4 : 1],
        ['cool', supine >= 2 || (supine < 2 && high >= 2) ? 4 : 1],
        ['pre', samePosition([...flowParts.pre, ...flowParts.active]) ? 4 : 1],
      ].filter(([k, max]) => repeat[k] < max).sort((a, b) => repeat[a[0]] - repeat[b[0]]);
      if (!can.length) break;
      repeat[can[0][0]]++;
      m = measure();
    }
    function samePosition(list) { return list.length >= 2 && list.every(n => poses[n].position === poses[list[0]].position); }

    // --- Co giãn số giây cho đúng tổng thời gian, hai bên trái phải luôn bằng nhau
    const secsAt = (it, k) => clamp(round5(it.r.t * k), it.r.lo, it.r.hi);
    let lo = 0.2, hi = 5;
    for (let i = 0; i < 24; i++) { const k = (lo + hi) / 2; if (m.rests + sum(m.items, x => secsAt(x, k)) > T) hi = k; else lo = k; }
    m.items.forEach(it => { it.secs = secsAt(it, lo); });
    let left = round5(T - m.rests - sum(m.items, x => x.secs));
    [m.items[m.items.length - 1], m.items[0]].forEach(it => {
      const s = clamp(it.secs + left, it.r.lo, it.r.hi); left -= s - it.secs; it.secs = s;
    });
    return { items: m.items, peak };
  }

  function toBlocks(items, ctx) {
    const { params, data } = ctx, poses = data.poses;
    const guides = data.breathGuides.filter(g => g.goals.includes(ctx.light ? 'relax' : params.goal));
    const guide = guides[ctx.turn % guides.length];
    const breathOf = it => {
      if (it.role === 'breath') return { in: guide.in, out: guide.out };
      const hold = poses[it.pose].hold;
      if (it.role === 'round' || hold === 'move') return { in: 3, out: 3 };
      if (hold === 'active' || hold === 'dynamic') return { in: 4, out: 4 };
      return { in: 4, out: params.level === 'beginner' && hold === 'passive' ? 5 : 6 };
    };
    const blocks = [];
    items.forEach((it, i) => {
      const x = poses[it.pose];
      let b = blocks[blocks.length - 1];
      if (!b || b.part !== it.part) { b = { type: 'yoga_flow', part: it.part, title: data.partLabels[it.part], text: '', minutes: 0, steps: [] }; blocks.push(b); }
      const base = {
        pose: it.pose, side: it.side,
        name: it.side ? `${it.pose} · Bên ${it.side === 'left' ? 'trái' : 'phải'}` : it.pose,
        cue: x.cue, breath: breathOf(it), prop: propFor(it.pose, params, data),
      };
      if (it.rest) b.steps.push(Object.assign({ kind: 'rest', secs: it.rest, meta: restMeta(items[i - 1], it, ctx) }, base));
      const say = it.role === 'breath' ? guide.text : x.breath_cue;
      b.steps.push(Object.assign({ kind: 'work', secs: it.secs, meta: it.tag ? `${it.tag} · ${say}` : say }, base));
    });
    const childOk = isEligible('Em bé', params, data, { maxLevel: 1 });
    blocks.forEach(b => {
      const work = b.steps.filter(s => s.kind === 'work');
      const n = new Set(work.map(s => s.pose)).size;
      const txt = (!childOk && data.partTextsNoKnee[b.part]) || data.partTexts[b.part];
      b.text = b.part === 'peak' ? `${work[0].pose}. ${txt}${poses[work[0].pose].caution ? ` ${poses[work[0].pose].caution}` : ''}` : (n > 1 ? `${n} tư thế. ${txt}` : txt);
      b.minutes = Math.max(1, Math.round(sum(b.steps, s => s.secs) / 60));
    });
    return blocks;
  }

  // Chủ đề nào còn đủ tư thế hợp với người này
  function usableThemes(params, data, lvl) {
    const ok = n => isEligible(n, params, data, { maxLevel: lvl });
    return data.themes[params.goal].filter(t => t.peaks.some(ok)
      && Object.keys(data.poses).filter(n => ok(n) && data.poses[n].areas.some(a => t.areas.includes(a))).length >= 3);
  }

  function buildSession(params, data, o) {
    const lvl = maxLevel(params, o.week);
    const light = !!o.light;
    const themes = usableThemes(params, data, lvl);
    const theme = light ? data.lightTheme : (themes.find(t => t.id === o.theme) || themes[(params.seed + o.slot) % themes.length] || data.easyTheme);
    const minutes = light ? Math.min(params.minutes, LIGHT_MAX_MINUTES) : params.minutes;
    const key = hash(params.seed, o.chunk, o.slot, theme.id, params.goal, o.salt || 0);
    const ctx = {
      params, data, theme, light, minutes, T: minutes * 60, progress: o.progress, maxLevel: lvl, key,
      turn: o.slot + o.chunk + (o.salt || 0) + (hash(params.seed, theme.id) % 60), shares: light ? SHARES.light : SHARES[params.goal],
    };
    const { items, peak } = composeSteps(ctx);
    const blocks = toBlocks(items, ctx);
    const steps = blocks.flatMap(b => b.steps);
    return {
      title: `Yoga: ${theme.title}`, theme: theme.id, peak, light,
      minutes: Math.round(sum(steps, s => s.secs) / 60),
      props: [...new Set(steps.filter(s => s.prop && !s.prop.swap).map(s => s.prop.id))],
      blocks,
    };
  }

  // Các buổi trong cùng một tuần phải khác nhau: xếp lần lượt từ đầu tuần, trùng thì xếp lại (tối đa vài lần, vì
  // người đau nhiều chỗ có thể không còn đủ tư thế để khác nhau). Nhớ lại chuỗi tư thế của tuần vừa tính cho nhanh.
  const signature = s => s.blocks.map(b => b.steps.map(x => x.pose + (x.side || '')).join()).join();
  const weekMemo = new WeakMap();
  function buildWeekSession(params, data, o, index) {
    if (o.light) return buildSession(params, data, o);
    if (!weekMemo.has(data)) weekMemo.set(data, new Map());
    const memo = weekMemo.get(data), id = JSON.stringify([Object.assign({}, params, { lightDates: 0, name: 0, startDate: 0 }), o.week]);
    if (!memo.has(id)) { if (memo.size > 60) memo.clear(); memo.set(id, []); }
    const done = memo.get(id);                                               // [{ salt, sig }] theo thứ tự buổi
    const at = (i, salt) => buildSession(params, data, Object.assign({}, o, { slot: o.slot - index + i, salt }));
    for (let i = done.length; i <= index; i++) {
      let salt = 0, s = at(i, 0), sig = signature(s);
      while (salt < 6 && done.some(x => x.sig === sig)) { s = at(i, ++salt); sig = signature(s); }
      done.push({ salt, sig });
      if (i === index) return s;
    }
    return at(index, done[index].salt);
  }

  // ===================== Lịch =====================
  const PREGNANT_WARNING = 'Đang mang thai thì app không xếp lịch yoga thường. Bạn nên hỏi bác sĩ và tập với người hướng dẫn yoga bầu nhé.';

  function warningsFor(params, data) {
    if (params.pregnant) return [PREGNANT_WARNING];
    const out = [];
    if (params.limitations.length) {
      out.push(`Lịch đã bỏ các tư thế dồn lực vào ${params.limitations.map(l => data.limitationLabels[l]).join(', ')}. Đau tăng khi tập thì dừng lại, đau kéo dài thì nên đi khám.`);
      const left = Object.keys(data.poses).filter(n => isEligible(n, params, data, { week: 1 })).length;
      if (left < 14 && params.minutes >= 30) out.push('Với những chỗ đau bạn chọn, số tư thế phù hợp còn ít nên buổi dài sẽ có vài vòng lặp lại. Buổi 15 đến 20 phút sẽ đỡ chán hơn.');
    }
    if (!params.props.includes('mat')) out.push(data.propSwaps.mat);
    if (params.age >= 55) out.push('Lịch để thêm thời gian chuyển tư thế và không có tư thế lộn ngược. Đứng lên, ngồi xuống cứ thong thả nhé.');
    const peaks = [...new Set(data.themes[params.goal].flatMap(t => t.peaks))].filter(n => isEligible(n, params, data, { week: 1 }));
    const inverts = peaks.filter(n => data.poses[n].inversion);
    if (inverts.length) out.push(`Lịch có tư thế lộn ngược (${inverts.join(', ')}). Bỏ qua các tư thế này nếu bạn bị huyết áp cao, tăng nhãn áp, bệnh võng mạc, hay chóng mặt hoặc thấy căng cổ.`);
    if (peaks.some(n => data.poses[n].level === 4)) out.push('Mức Chuyên nghiệp dành cho người đã giữ vững các tư thế mức Khó. Chưa quen tư thế nào thì bấm vào hình để xem bản dễ hơn, lần đầu nên có người hướng dẫn đứng cạnh.');
    else if (params.level === 'advanced' && !canBearLoad(params)) out.push('Với tuổi hoặc cân nặng đã khai, lịch chỉ xếp tới mức Khó và không có tư thế lộn ngược, để giữ cổ, vai và cổ tay.');
    return out;
  }
  function createProgram(raw, data) {
    const params = normalizeParams(raw);
    return {
      kind: 'yoga', params, endDate: addDays(params.startDate, params.weeks * 7 - 1),
      blocks: params.pregnant ? [] : phaseList(params.weeks, data),
      warnings: warningsFor(params, data),
    };
  }
  function buildDay(program, date, data, opts = {}) {
    const p = normalizeParams(program.params);
    const offset = isDate(date) ? diffDays(p.startDate, date) : -1;
    if (offset < 0 || offset >= p.weeks * 7) return null;
    const week = Math.floor(offset / 7) + 1;
    const phase = phaseList(p.weeks, data).find(x => week <= x.toWeek);
    const day = { date, week, phase: phase.label, kind: 'yoga' };
    if (p.pregnant || !p.trainingDays.includes(parse(date).getDay())) return Object.assign(day, { session: 'Nghỉ', title: 'Nghỉ', blocks: [] });
    // Thứ tự buổi trong tuần (tuần bắt đầu từ thứ Hai). Hai tuần liền giữ cùng nội dung để quen tư thế, rồi đổi.
    const index = p.trainingDays.map(d => (d + 6) % 7).sort((a, b) => a - b).indexOf(offset % 7);
    const chunk = Math.floor((week - 1) / 2);
    return Object.assign(day, { session: 'Yoga', canLight: p.cycleCare }, buildWeekSession(p, data, {
      week, chunk, slot: chunk * p.daysPerWeek + index, progress: p.weeks > 1 ? (week - 1) / (p.weeks - 1) : 0,
      light: opts.light === undefined ? p.lightDates.includes(date) : opts.light,
    }, index));
  }
  // Một buổi lẻ. raw nhận thêm: date, light (buổi nhẹ), theme (id chủ đề trong data.themes[goal])
  function quickSession(raw, data) {
    raw = raw || {};
    const p = normalizeParams(raw);
    const date = isDate(raw.date) ? raw.date : (isDate(raw.startDate) ? raw.startDate : p.startDate);
    const day = { date, week: 1, phase: 'Buổi lẻ', kind: 'yoga' };
    if (p.pregnant) return Object.assign(day, { session: 'Nghỉ', title: 'Nghỉ', blocks: [], warnings: warningsFor(p, data) });
    return Object.assign(day, { session: 'Yoga', canLight: p.cycleCare }, buildSession(p, data, {
      week: 1, chunk: 0, slot: hash(p.seed) % 997, progress: 0.3, light: raw.light === true, theme: raw.theme,
    }), { warnings: warningsFor(p, data) });
  }

  window.Yoga = { normalizeParams, createProgram, buildDay, quickSession, isEligible, easierPose, usableThemes, maxLevel };
})();
