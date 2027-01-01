/* Kỷ lục, huy hiệu và thử thách tuần: thuần hàm, mọi con số tính từ nhật ký đã lưu. */
(function (root) {
  'use strict';
  const num = v => { const n = parseFloat(String(v === undefined || v === null ? '' : v).replace(',', '.')); return Number.isFinite(n) ? n : 0; };

  /* rows: [{ date, name, w, r, hold }], mỗi dòng một hiệp đã xong.
   * Kỷ lục là vượt mức tốt nhất của những NGÀY TRƯỚC: nặng hơn, hoặc cùng mức tạ mà nhiều lần hơn.
   * Buổi đầu tiên của một bài chỉ làm mốc, không tính là kỷ lục. Mỗi bài một ngày nhiều nhất một kỷ lục. */
  const better = (a, b) => !b || a.w > b.w || (a.w === b.w && a.r > b.r);
  function dayBests(rows) {
    const by = {};
    rows.forEach(x => {
      const c = { date: x.date, name: x.name, w: num(x.w), r: num(x.r), hold: !!x.hold };
      if (!c.name || c.r <= 0) return;
      const d = by[c.name] || (by[c.name] = {});
      if (better(c, d[c.date])) d[c.date] = c;
    });
    return by;
  }
  function records(rows) {
    const by = dayBests(rows), out = [];
    Object.keys(by).forEach(name => {
      let best = null;
      Object.keys(by[name]).sort().forEach(d => {
        const c = by[name][d];
        if (best && better(c, best)) out.push({ date: d, name, hold: c.hold, kind: c.w > best.w ? 'w' : 'r', w: c.w, r: c.r, from: { w: best.w, r: best.r } });
        if (better(c, best)) best = c;
      });
    });
    return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.name < b.name ? -1 : 1));
  }

  // stats: { sessions, streak, records, quick, challenges, yogaMin, volume }
  const BADGES = [
    { id: 's1', name: 'Buổi đầu tiên', icon: 'flame', stat: 'sessions', need: 1 },
    { id: 's10', name: '10 buổi tập', icon: 'flame', stat: 'sessions', need: 10 },
    { id: 's25', name: '25 buổi tập', icon: 'flame', stat: 'sessions', need: 25 },
    { id: 's50', name: '50 buổi tập', icon: 'flame', stat: 'sessions', need: 50 },
    { id: 'st7', name: '7 ngày không bỏ', icon: 'calendar', stat: 'streak', need: 7 },
    { id: 'st21', name: '21 ngày không bỏ', icon: 'calendar', stat: 'streak', need: 21 },
    { id: 'pr1', name: 'Kỷ lục đầu tiên', icon: 'trophy', stat: 'records', need: 1 },
    { id: 'pr10', name: '10 kỷ lục', icon: 'trophy', stat: 'records', need: 10 },
    { id: 'q5', name: '5 buổi tập nhanh', icon: 'bolt', stat: 'quick', need: 5 },
    { id: 'ch3', name: '3 thử thách tuần', icon: 'target', stat: 'challenges', need: 3 },
    { id: 'yo60', name: '60 phút yoga', icon: 'lotus', stat: 'yogaMin', need: 60 },
    { id: 'v10', name: 'Nâng đủ 10 tấn', icon: 'today', stat: 'volume', need: 10000 },
  ];
  function badges(stats, owned) {
    const own = owned || {};
    return BADGES.map((b, n) => { const have = Math.max(0, num(stats && stats[b.stat])); return { ...b, n, have: Math.min(b.need, have), on: !!own[b.id] || have >= b.need, at: own[b.id] || 0 }; });
  }

  // Thử thách tuần. unit chỉ để hiện chữ; ctx quyết định thử thách nào hợp với lịch đang dùng
  const CHALLENGES = {
    sessions: { title: 'Tập xong 3 buổi trong lịch', need: 3, unit: 'buổi', when: c => c.planned >= 3 },
    sets: { title: 'Làm xong 40 hiệp', need: 40, unit: 'hiệp', when: c => c.place !== 'yoga' && c.planned >= 3 },
    quick: { title: 'Tập nhanh 2 buổi', need: 2, unit: 'buổi', when: () => true },
    yoga: { title: 'Tập yoga 30 phút', need: 30, unit: 'phút', when: () => true },
    protein: { title: 'Ăn đủ đạm 4 ngày', need: 4, unit: 'ngày', when: () => true },
    water: { title: 'Uống đủ nước 5 ngày', need: 5, unit: 'ngày', when: () => true },
  };
  const weekNo = monday => Math.round((Date.UTC(+monday.slice(0, 4), +monday.slice(5, 7) - 1, +monday.slice(8, 10)) - Date.UTC(2026, 11, 28)) / 6048e5);
  // Cùng tuần, cùng lịch thì máy nào cũng ra cùng một thử thách. Hai tuần liền không trùng nhau
  function pickChallenge(monday, ctx, skip) {
    const ids = Object.keys(CHALLENGES).filter(k => CHALLENGES[k].when(ctx || {}));
    const n = ids.length, i = ((weekNo(monday) % n) + n) % n;
    return skip ? ids[(ids.indexOf(skip) + 1) % n] : ids[i];
  }
  /* Gợi ý lịch kế tiếp từ chặng vừa qua.
   * x: { planned, done, weeks, hard, level, minutes } (hard: tỉ lệ buổi người tập ghi là Nặng) */
  function nextPlan(x) {
    const rate = x.planned ? x.done / x.planned : 0, per = x.weeks ? x.done / x.weeks : 0, want = x.weeks ? x.planned / x.weeks : 4, why = [];
    const clamp = n => Math.max(3, Math.min(5, Math.round(n)));
    let days = clamp(want), minutes = x.minutes || 45, level = x.level || 'beginner';
    if (rate >= .8) why.push(`Bạn giữ được ${Math.round(rate * 100)}% số buổi, nên giữ nhịp ${days} buổi một tuần.`);
    else { days = clamp(per); why.push(`Thực tế bạn tập khoảng ${String(Math.round(per * 10) / 10).replace('.', ',')} buổi một tuần, nên lịch mới xếp ${days} buổi cho dễ theo.`); }
    if (rate < .5) { minutes = 30; why.push('Mỗi buổi rút còn 30 phút để dễ bắt đầu lại.'); }
    const up = { beginner: 'novice', novice: 'intermediate' }[level];
    if (up && x.done >= 20 && rate >= .7 && (x.hard || 0) < .5) { level = up; why.push('Đã tập đều hơn 20 buổi, có thể lên một mức.'); }
    else if ((x.hard || 0) >= .5) why.push('Nhiều buổi bạn ghi là nặng, nên giữ nguyên mức.');
    return { days, minutes, level, why, rate };
  }
  // Bài nào tăng nhiều nhất từ lần đầu tới nay
  function gains(rows) {
    const by = dayBests(rows);
    return Object.keys(by).map(name => {
      const d = Object.keys(by[name]).sort(), a = by[name][d[0]], b = d.map(k => by[name][k]).reduce((m, c) => (better(c, m) ? c : m), null);
      return { name, hold: a.hold, from: a, to: b, kind: b.w > a.w ? 'w' : 'r', pct: a.w ? (b.w - a.w) / a.w : 0, more: b.r - a.r };
    }).filter(x => x.pct > 0 || (x.to.w === x.from.w && x.more > 0)).sort((p, q) => q.pct - p.pct || q.more - p.more);
  }
  const API = { nextPlan, gains, records, badges, BADGES, CHALLENGES, pickChallenge };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.WINS = API;
})(typeof window !== 'undefined' ? window : globalThis);
