/* Kiểm gợi ý món ăn, gợi ý lịch kế tiếp và nhóm tập (với Firebase giả). Chạy: node tools/test_social.js */
'use strict';
const F = require('../app/food.js'), W = require('../app/wins.js'), C = require('../app/circle.js'), A = require('../app/account.js'), fb = require('./fake_firebase').create();
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 20) console.log('LỖI ' + m); } };
const fails = async (p, t) => { try { await p; return false; } catch (e) { return !t || String(e.status) === String(t) || e.message.includes(t); } };
// ----- Món ăn
const keys = Object.keys(F.AVOID);
for (let m = 0; m < 16; m++) { const pref = Object.fromEntries(keys.map((k, i) => [k, !!(m >> i & 1)])), no = keys.filter(k => pref[k]).flatMap(k => F.AVOID[k].tags);
  for (let h = 0; h < 24; h++) for (let gap = -5; gap <= 160; gap += 5) for (let seed = 1; seed < 4; seed++) { const r = F.suggest(gap, h, pref, seed), t = `${JSON.stringify(pref)} ${h}h thiếu ${gap}`;
    ok(gap <= 0 ? !r.sets.length : r.sets.length >= 1, `${t}: ${r.sets.length} gợi ý`);
    r.sets.forEach(s => { ok(s.p === s.items.reduce((a, x) => a + x.food.p * x.n, 0) && s.items.length <= 3 && s.p <= r.aim + 16, `${t}: ${s.p} so với ${r.aim}`); ok(!s.items.some(x => x.food.tags.some(g => no.includes(g))), `${t}: có món cần tránh`); ok(s.items.filter(x => x.food.drink).length < 2, `${t}: nhiều ly`); });
    ok(r.aim <= 40, 'quá nhiều một bữa'); } }
// ----- Lịch kế tiếp
const P = o => W.nextPlan({ planned: 48, done: 40, weeks: 8, hard: 0, level: 'beginner', minutes: 45, ...o });
ok(P({}).days === 5 && P({}).level === 'novice' && P({}).minutes === 45, 'tập đều thì giữ nhịp, lên mức');
ok(P({ done: 16 }).days === 3 && P({ done: 16 }).minutes === 30 && P({ done: 16 }).level === 'beginner', 'bỏ nhiều thì nhẹ lại');
ok(P({ hard: .6 }).level === 'beginner' && P({ level: 'intermediate' }).level === 'intermediate', 'thấy nặng hoặc đã mức cao nhất thì giữ');
for (let p = 0; p <= 48; p += 3) for (let d = 0; d <= p; d++) { const r = P({ planned: p, done: d }); ok(r.days >= 3 && r.days <= 5 && r.why.length && r.why.every(x => /\.$/.test(x) && !/NaN|undefined/.test(x)), `gợi ý ${d}/${p}: ${r.why}`); }
const g = W.gains([{ date: '1', name: 'A', w: 5, r: 10 }, { date: '2', name: 'A', w: '7,5', r: 8 }, { date: '1', name: 'B', w: '', r: 10 }, { date: '3', name: 'B', w: '', r: 15 }, { date: '1', name: 'C', w: 9, r: 9 }]);
ok(g.map(x => x.name).join() === 'A,B' && g[0].to.w === 7.5 && g[0].pct === .5, 'bài tăng nhiều nhất');
// ----- Nhóm tập
ok(C.cleanName('  <b>An\n\u0007 </b>  ') === 'b An /b' && C.cleanName('🦄'.repeat(50)).length === 40, 'làm sạch tên');
ok(C.cleanCode('abcde-fghjk') === 'ABCDEFGHJK' && C.validCode('ABCDEFGHJK') && !C.validCode('ABCDEFGHI0') && !C.validCode('ABC'), 'mã');
const codes = new Set(Array.from({ length: 2000 }, () => C.newCode(a => require('crypto').randomFillSync(a)))); ok(codes.size === 2000 && [...codes].every(C.validCode), 'mã ngẫu nhiên');
const long = C.pack({ name: 'x'.repeat(99), days: Array.from({ length: 30 }, (_, i) => `2027-01-${String(i + 1).padStart(2, '0')}`), level: 1e9, cheers: Object.fromEntries(Array.from({ length: 99 }, (_, i) => [String(i).padStart(128, 'a'), '2027-01-01'])) }, 0).fields;
ok(long.name.stringValue.length <= 40 && long.days.stringValue.length <= 80 && long.cheers.stringValue.length <= 3000 && Object.keys(long).sort().join() === 'at,cheers,days,level,name', 'thẻ luôn vừa luật');
const person = async mail => { const mem = {}, st = { storage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } }, fetch: fb.fetch }; let S = { v: 1 }; const host = { getState: () => S, applyState: x => { S = x; }, defaultState: () => ({ v: 1 }), onChange() {}, movePhotos: async () => {} }, acc = A.create({ apiKey: 'k', projectId: 'p' }, host, st); await acc.signUp(mail, 'matkhau-thu', true); const c = C.create({ rest: acc.rest, uid: () => acc.user.uid, rand: a => require('crypto').randomFillSync(a) }); host.beforeDelete = async () => { if (c.code) await c.leave(c.code); }; return { acc, c, uid: acc.user.uid }; };
(async () => {
  const a = await person('a@example.com'), b = await person('b@example.com'), x = await person('x@example.com');
  const code = a.c.code = await a.c.make({ name: 'An', days: ['2027-01-01'], level: 3, cheers: {} });
  ok((await a.c.list(code)).length === 1, 'tạo nhóm');
  ok(await fails(b.c.list(code), 403), 'chưa vào thì không xem được'); ok(await fails(b.c.join('ABC', {}), '10 chữ'), 'mã thiếu'); ok(await fails(b.c.join('ZZZZZZZZZZ', { name: 'B' }), 'Không có nhóm'), 'mã sai');
  b.c.code = await b.c.join(C.showCode(code).toLowerCase(), { name: 'Bình', days: [], level: 1, cheers: { [a.uid]: '2027-01-01' } });
  const l = await a.c.list(code), B = l.find(m => m.uid === b.uid), me = l.find(m => m.uid === a.uid);
  ok(l.length === 2 && B.name === 'Bình' && B.cheers[a.uid] === '2027-01-01' && me.level === 3 && me.days.join() === '2027-01-01', 'hai người thấy nhau');
  ok(!/example\.com|@/.test(JSON.stringify(fb.circles)), 'không có email trong nhóm');
  ok(await fails(b.acc.rest('PATCH', `circles/${code}/members/${a.uid}`, '', C.pack({ name: 'Giả' }, 0)), 403) && await fails(b.acc.rest('DELETE', `circles/${code}/members/${a.uid}`), 403), 'không sửa, xóa được của người khác');
  ok(await fails(x.c.publish('YYYYYYYYYY', { name: 'X' }), 403), 'nhóm chưa có thì không ghi được');
  await b.c.leave(code); b.c.code = ''; ok((await a.c.list(code)).length === 1 && await fails(b.c.list(code), 403), 'rời nhóm là hết thấy');
  await a.acc.deleteAccount('matkhau-thu'); ok(!Object.keys(fb.circles[code].members).length, 'xóa tài khoản thì rút tên khỏi nhóm');
  fb.offline = true; ok(await fails(x.c.list(code)), 'mất mạng báo lỗi');
  console.log(`${n} kiểm tra, ${bad} lỗi`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
