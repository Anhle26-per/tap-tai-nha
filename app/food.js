/* Gợi ý món ăn cho đủ đạm: thuần hàm. Số gam đạm là ước tính cho một phần thường ăn, đã làm tròn xuống. */
(function (root) {
  'use strict';
  // tags: meat, sea, egg, milk, soy. when: m bữa chính, s bữa phụ, l ăn nhẹ buổi tối, b bữa sáng
  const FOODS = [
    { id: 'uc-ga', name: 'Ức gà', serve: '100 g đã chín', p: 28, tags: ['meat'], when: 'm' },
    { id: 'heo-nac', name: 'Thịt heo nạc', serve: '100 g đã chín', p: 25, tags: ['meat'], when: 'm' },
    { id: 'bo', name: 'Thịt bò nạc', serve: '100 g đã chín', p: 25, tags: ['meat'], when: 'mb' },
    { id: 'ca', name: 'Cá', serve: 'khúc 100 g đã chín', p: 20, tags: ['sea'], when: 'm' },
    { id: 'tom', name: 'Tôm', serve: '100 g đã luộc', p: 20, tags: ['sea'], when: 'm' },
    { id: 'ca-ngu', name: 'Cá ngừ hộp', serve: '100 g đã ráo nước', p: 24, tags: ['sea'], when: 'msb' },
    { id: 'trung', name: 'Trứng gà', serve: '1 quả', p: 6, max: 3, tags: ['egg'], when: 'mslb' },
    { id: 'dau-hu', name: 'Đậu hũ', serve: '150 g', p: 15, tags: ['soy'], when: 'ml' },
    { id: 'tempeh', name: 'Tempeh (đậu nành lên men)', serve: '100 g', p: 18, tags: ['soy'], when: 'm' },
    { id: 'dau-hat', name: 'Đậu đỏ, đậu đen', serve: '1 chén đã nấu', p: 12, tags: [], when: 'ms' },
    { id: 'sua', name: 'Sữa tươi', serve: '1 ly 250 ml', p: 8, drink: 1, tags: ['milk'], when: 'slb' },
    { id: 'sua-dau', name: 'Sữa đậu nành', serve: '1 ly 250 ml', p: 7, drink: 1, tags: ['soy'], when: 'slb' },
    { id: 'sua-chua', name: 'Sữa chua', serve: '1 hũ 100 g', p: 3, tags: ['milk'], when: 'sl' },
    { id: 'dau-phong', name: 'Đậu phộng', serve: 'nắm nhỏ 30 g', p: 7, tags: [], when: 'sl' },
    { id: 'whey', name: 'Whey', serve: '1 muỗng', p: 24, drink: 1, tags: ['milk'], when: 'sb' },
  ];
  const AVOID = { veg: { label: 'Ăn chay', tags: ['meat', 'sea', 'egg', 'milk'] }, sea: { label: 'Không hải sản', tags: ['sea'] }, egg: { label: 'Không trứng', tags: ['egg'] }, milk: { label: 'Không sữa', tags: ['milk'] } };
  const slotOf = h => (h < 10 ? 'b' : h < 14 ? 'm' : h < 17 ? 's' : h < 21 ? 'm' : 'l');
  const SLOT = { b: 'bữa sáng', m: 'bữa chính', s: 'bữa phụ', l: 'ăn nhẹ buổi tối' }, CAP = { b: 30, m: 40, s: 25, l: 20 };
  const allowed = pref => { const no = new Set(Object.keys(AVOID).filter(k => pref && pref[k]).flatMap(k => AVOID[k].tags)); return FOODS.filter(f => !f.tags.some(t => no.has(t))); };

  /* gap: số gam còn thiếu hôm nay. Trả { slot, aim, split, sets: [{ items: [{ food, n }], p }] }.
   * Thiếu nhiều thì chỉ nhắm một phần vừa bữa này, phần còn lại để bữa sau. */
  function suggest(gap, hour, pref, seed) {
    const slot = slotOf(hour), aim = Math.min(Math.max(0, Math.round(gap)), CAP[slot]), out = { slot, label: SLOT[slot], aim, split: gap > CAP[slot], sets: [] };
    if (!aim) return out;
    const pool = allowed(pref).filter(f => f.when.includes(slot)), opts = pool.flatMap(f => Array.from({ length: f.max || 1 }, (_, k) => ({ food: f, n: k + 1 }))), all = [];
    const add = items => {
      if (items.filter(x => x.food.drink).length > 1) return;            // một bữa một ly thôi
      const p = items.reduce((t, x) => t + x.food.p * x.n, 0), miss = p < aim ? (aim - p) * 3 : (p - aim);
      all.push({ items, p, score: miss + items.length * 1.5 + (items.reduce((t, x) => t + x.food.id.length * 7 + x.n * 3, 0) * (seed || 1)) % 5 });
    };
    opts.forEach((a, i) => { add([a]); opts.slice(i + 1).forEach((b, j) => { if (b.food === a.food) return; add([a, b]); opts.slice(i + j + 2).forEach(c => { if (c.food !== a.food && c.food !== b.food) add([a, b, c]); }); }); });
    all.sort((x, y) => x.score - y.score);
    // Ba gợi ý phải khác nhau rõ: món nhiều đạm nhất không trùng
    const lead = x => x.items.reduce((m, y) => (y.food.p * y.n > m.food.p * m.n ? y : m)).food.id, seen = new Set();
    for (const x of all) { const k = lead(x); if (seen.has(k) || (out.sets.length && x.p > aim + 15)) continue; seen.add(k); out.sets.push({ items: [...x.items].sort((m, n) => n.food.p * n.n - m.food.p * m.n), p: x.p }); if (out.sets.length === 3) break; }
    return out;
  }
  const API = { FOODS, AVOID, allowed, suggest };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.FOOD = API;
})(typeof window !== 'undefined' ? window : globalThis);
