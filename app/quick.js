/* Buổi tập nhanh 5, 10, 15 phút ngoài lịch: thuần hàm, không đụng giao diện.
 * QUICK.build(tuỳ chọn, catalog) trả về danh sách động tác và chuỗi bước cho đồng hồ dẫn bài.
 * Mỗi động tác chiếm đúng 60 giây (tập + nghỉ hoặc đổi bên) nên tổng thời gian luôn khớp số phút đã chọn. */
(function (root) {
  'use strict';
  const MINUTES = [5, 10, 15];
  // moves: số động tác, rounds: số vòng, stretch: số lượt giãn cơ cuối buổi. 1 phút đầu luôn là khởi động nhẹ
  const SHAPE = { 5: { moves: 4, rounds: 1, stretch: 0 }, 10: { moves: 4, rounds: 2, stretch: 1 }, 15: { moves: 6, rounds: 2, stretch: 2 } };
  const WORK = { beginner: 30, novice: 35, intermediate: 40 };
  const MAX_LEVEL = { beginner: 1, novice: 2, intermediate: 3 };
  const FOCUS = {
    full: { label: 'Toàn thân', sub: 'Mỗi nhóm cơ một chút', slots: [['squat', 'lunge'], ['horizontal_push', 'vertical_push'], ['core_anti_ext', 'core_flex', 'core_anti_rot'], ['hinge', 'glute_bridge'], ['rear_delt', 'back_ext', 'horizontal_pull'], ['conditioning']], stretch: ['Đùi sau (ngồi duỗi chân gập người)', 'Tư thế em bé (thả lỏng lưng)'] },
    abs: { label: 'Bụng', sub: 'Bụng trên, dưới và eo', slots: [['core_flex'], ['core_anti_ext'], ['core_rot', 'core_anti_lat'], ['core_anti_rot', 'core_flex'], ['core_flex'], ['core_anti_ext', 'core_anti_lat']], stretch: ['Tư thế rắn hổ mang (giãn bụng)', 'Tư thế em bé (thả lỏng lưng)'] },
    upper: { label: 'Tay, vai, ngực', sub: 'Đẩy, kéo và bắp tay', slots: [['horizontal_push'], ['rear_delt', 'horizontal_pull'], ['triceps', 'vertical_push'], ['biceps', 'lateral_delt', 'back_ext'], ['vertical_push', 'horizontal_push'], ['core_anti_rot', 'rear_delt']], stretch: ['Giãn vai (kéo tay ngang ngực)', 'Tư thế em bé (thả lỏng lưng)'] },
    lower: { label: 'Mông và chân', sub: 'Mông, đùi, bắp chân', slots: [['squat'], ['glute_bridge'], ['lunge', 'hip_abduction'], ['glute_iso', 'hip_abduction'], ['hinge', 'lunge'], ['calf']], stretch: ['Đùi trước (kéo gót về mông)', 'Đùi sau (ngồi duỗi chân gập người)'] },
  };
  // Một bên mỗi lượt nhưng đổi bên liên tục trong lúc làm, không cần chia hai nửa
  const ALTERNATE = ['Dead bug', 'Bird dog', 'Russian twist', 'Plank chạm vai', 'Đạp xe trên không', 'Đá chân luân phiên', 'Lunge lùi', 'Lunge lùi ôm tạ', 'Lunge chéo sau', 'Lunge ngang'];
  // Cần chỗ rộng, bàn ghế hoặc quá khó khi đang chạy đồng hồ
  const AVOID = ['Xách tạ đi bộ 1 bên', 'Hít đất tựa bàn', 'RDL 1 chân tạ đơn'];
  const WARM = ['Bước nâng gối tại chỗ', 'Bước chân sang ngang'];
  const STRETCH_STRESS = { 'Tư thế rắn hổ mang (giãn bụng)': ['lower_back', 'wrist'], 'Đùi sau (ngồi duỗi chân gập người)': ['lower_back'], 'Tư thế em bé (thả lỏng lưng)': ['knee'], 'Đùi trước (kéo gót về mông)': ['knee'], 'Giãn vai (kéo tay ngang ngực)': ['shoulder'] };

  const rng = seed => { let a = (Number(seed) || 1) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  function settings(raw) {
    const o = raw || {}, age = Number(o.age) || 0;
    const list = k => (Array.isArray(o[k]) ? o[k] : []);
    const out = {
      minutes: MINUTES.includes(+o.minutes) ? +o.minutes : 10, focus: FOCUS[o.focus] ? o.focus : 'full', equip: o.equip === 'dumbbell' ? 'dumbbell' : 'none',
      level: WORK[o.level] ? o.level : 'beginner', quiet: !!o.quiet, limitations: list('limitations'), excluded: list('excluded'), recent: list('recent'), seed: Number(o.seed) || 1,
    };
    // Lớn tuổi hoặc còn nhỏ thì không bật nhảy và không lên mức khó nhất
    if (age >= 55 || (age && age < 16)) { out.quiet = true; if (out.level === 'intermediate') out.level = 'novice'; }
    return out;
  }
  function allowed(name, e, o) {
    if (!e || e.place === 'gym' || AVOID.includes(name) || o.excluded.includes(name)) return false;
    if ((e.level || 1) > MAX_LEVEL[o.level]) return false;
    const has = o.equip === 'dumbbell' ? ['bodyweight', 'mat', 'dumbbell'] : ['bodyweight', 'mat'];
    if (!(e.requires || []).every(r => has.includes(r))) return false;
    if (o.quiet && e.impact !== 'low') return false;
    return !(e.stress || []).some(s => o.limitations.includes(s));
  }
  function pickMoves(o, catalog, n) {
    const rnd = rng(o.seed), names = Object.keys(catalog).filter(k => allowed(k, catalog[k], o)), out = [];
    const slots = FOCUS[o.focus].slots, every = slots.flat();
    const take = pool => {
      const left = pool.filter(k => !out.includes(k));
      if (!left.length) return false;
      // Bài vừa tập lần trước ít được chọn lại; có tạ thì ưu tiên bài dùng tạ
      const w = left.map(k => (o.recent.includes(k) ? .15 : 1) * (o.equip === 'dumbbell' && catalog[k].requires.includes('dumbbell') ? 2.5 : 1));
      let r = rnd() * w.reduce((a, b) => a + b, 0), i = 0;
      while (i < left.length - 1 && (r -= w[i]) > 0) i++;
      out.push(left[i]); return true;
    };
    const by = pats => names.filter(k => pats.includes(catalog[k].pattern));
    for (let i = 0; i < n; i++) {
      // Nhóm cơ của ô này không còn bài hợp thì lấy bài cùng vùng, rồi mới tới bài bất kỳ
      if (take(by(slots[i % slots.length])) || take(by(every)) || take(names)) continue;
      break;
    }
    return out;
  }
  const sided = (name, e) => !!(e && e.per_side) && !ALTERNATE.includes(name);

  function build(raw, catalog) {
    const o = settings(raw), shape = SHAPE[o.minutes], work = WORK[o.level];
    const moves = pickMoves(o, catalog, shape.moves);
    const warm = WARM.find(k => !o.excluded.includes(k)) || WARM[0];
    const free = k => !(STRETCH_STRESS[k] || []).some(s => o.limitations.includes(s));
    const pool = [...FOCUS[o.focus].stretch, 'Tư thế em bé (thả lỏng lưng)', 'Giãn vai (kéo tay ngang ngực)', 'Đùi trước (kéo gót về mông)', 'Đùi sau (ngồi duỗi chân gập người)'].filter((k, i, a) => a.indexOf(k) === i && free(k));
    // Đau nhiều chỗ tới mức không còn tư thế giãn cơ nào hợp thì đi lại nhẹ cho hạ nhịp tim
    const stretches = [...pool, ...[...WARM].reverse()].slice(0, shape.stretch);
    if (!moves.length) return { ...o, moves, stretches, warm, steps: [], secs: 0, work };
    const items = [{ name: warm, tag: 'Khởi động', secs: 40 }];
    for (let r = 1; r <= shape.rounds; r++) for (let k = 0; k < shape.moves; k++) items.push({ name: moves[k % moves.length], tag: `${shape.rounds > 1 ? `Vòng ${r}/${shape.rounds} · ` : ''}Bài ${k + 1}/${shape.moves}`, secs: work, side: sided(moves[k % moves.length], catalog[moves[k % moves.length]]) });
    stretches.forEach((name, k) => items.push({ name, tag: `${WARM.includes(name) ? 'Thả lỏng, chậm dần' : 'Giãn cơ'} ${k + 1}/${stretches.length}`, secs: 50 }));
    const steps = [{ kind: 'prep', secs: 10, name: items[0].name, meta: items[0].tag }];
    items.forEach((it, i) => {
      const nx = items[i + 1];
      let used = it.secs;
      if (it.side) {
        const half = Math.round(it.secs / 2); used = half * 2 + 5;
        steps.push({ kind: 'work', secs: half, name: `${it.name} · Bên trái`, meta: it.tag, item: i }, { kind: 'rest', secs: 5, name: `${it.name} · Bên phải`, meta: 'Đổi bên', item: i }, { kind: 'work', secs: half, name: `${it.name} · Bên phải`, meta: it.tag, item: i });
      } else steps.push({ kind: 'work', secs: it.secs, name: it.name, meta: it.tag, item: i });
      if (nx) steps.push({ kind: 'rest', secs: 60 - used, name: nx.side ? `${nx.name} · Bên trái` : nx.name, meta: nx.tag, item: i });
    });
    return { ...o, warm, moves, stretches, steps, work, secs: steps.reduce((t, s) => t + s.secs, 0) };
  }
  const API = { MINUTES, FOCUS, SHAPE, ALTERNATE, build, settings };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.QUICK = API;
})(typeof window !== 'undefined' ? window : globalThis);
