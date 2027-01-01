// Kiểm thử phần trò chuyện của linh thú: node tools/test_buddy_chat.js
const fs = require('fs'), path = require('path');
global.window = {};
const read = f => fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8');
new Function('window', read('buddy-chat.js'))(window);
const base = { name: 'Tin', call: '', h: 9, status: 'todo', title: 'Tay', leftItems: 6, canGo: true, next: '', tet: 43, water: 500, waterGoal: 2000, protein: 40, proteinGoal: 100, n: 3, level: 1, left: 1 };
let bad = 0, n = 0;
const ok = (cond, msg) => { n++; if (!cond) { bad++; console.log('LỖI:', msg); } };
// Mọi động tác Lân làm phải có thật
const src = read('buddy.js') + read('buddy-rig.js') + read('buddy-clips.js');
const anims = new Set();
const check = (r, from) => {
  ok(r && r.text && !/undefined|NaN|null/.test(r.text), `${from}: chữ hỏng "${r && r.text}"`);
  ok(r.chips.length && r.chips.every(c => c.t && (c.v || c.act)), `${from}: nút hỏng`);
  anims.add(r.anim);
};
const T = [
  ['mình mệt quá', /nghỉ|Uống|nhẹ/], ['minh met qua', /nghỉ|Uống|nhẹ/], ['tui buồn', /buồn|chuyện gì|đuôi/], ['buồn ngủ quá', /20 phút/], ['buon ngu', /20 phút/], ['bạn khoẻ không', /khỏe|chờ|vảy/], ['mình khoẻ', /nhảy|Vui/],
  ['đau ngực quá', /115/], ['muốn chết', /115/], ['mình muốn chết', /115/], ['mệt muốn chết', /nghỉ|Uống|nhẹ/], ['cười muốn chết', /Hí/], ['đau vai', /Đổi bài/], ['tập ở đâu', null], ['hôm nay tập gì?', /buổi Tay/], ['còn mấy ngày nữa tết', /43 ngày/],
  ['cảm ơn nha', /Có gì đâu/], ['mình bị cảm', /nghỉ tập/], ['bạn là ai', /kỳ lân/], ['uống nước', /1500 ml/], ['đói quá', /60 g/], ['có', /Rồi|Ok|Hihi/], ['bạn có biết lái máy bay hông', /hiểu|rành/], ['lộn nhào đi', /hấp/], ['', /hiểu|rành/],
  ['mình không buồn', /ngon lành|yên tâm|phong độ/], ['hết mệt rồi', /ngon lành|yên tâm|phong độ/], ['minh khong dau nua', /ngon lành|yên tâm|phong độ/], ['tui đâu có giận đâu', /ngon lành|yên tâm|phong độ/], ['mình không khoẻ', /Kể mình|Có mình/], ['mình không vui', /Kể mình|Có mình/],
  ['bạn có buồn không', /ổn hết|Hơi hơi|khỏe re/], ['Tin đói chưa', /ổn hết|Hơi hơi|khỏe re/], ['Tin là ai', /kỳ lân/], ['nhớ Tin quá', /./], ['Lân đói chưa', /ổn hết|Hơi hơi|khỏe re/], ['không ngủ được', /20 phút/], ['không muốn tập', /mục thôi|squat|buổi rồi/], ['không khó thở', /115/],
  ['<b>xin chào</b>', /buổi sáng/], ['lười quá', /mục thôi|squat|buổi rồi/], ['tên mình là gì', /chưa nói/],
];
T.forEach(([q, re]) => { for (let i = 0; i < 6; i++) { const r = window.BuddyChat.create(() => base).send(q); check(r, q); if (re) ok(re.test(r.text), `"${q}" → ${r.text}`); } });
[['gọi mình là Minh Anh nha', 'Minh Anh'], ['tui tên Bảo', 'Bảo'], ['toi ten la Nam', 'Nam'], ['mình tên là Nguyễn Hoàng Bảo Châu', 'Nguyễn Hoàng']].forEach(([q, w]) => { const r = window.BuddyChat.create(() => base).send(q); ok(r.set && r.set.call === w, `${q} → ${JSON.stringify(r.set)}`); });
// Bấm nút ngẫu nhiên thật lâu ở mọi trạng thái trong ngày: không được kẹt, không được rơi vào "chưa hiểu"
for (const status of ['todo', 'progress', 'done', 'rest', 'skipped', 'none']) for (const h of [2, 9, 12, 16, 21]) {
  const x = { ...base, status, h, canGo: status === 'todo' || status === 'progress', call: h > 12 ? 'Nam' : '', water: h === 21 ? 2100 : 500, protein: h === 21 ? 120 : 40, tet: h === 2 ? 0 : 43 };
  const chat = window.BuddyChat.create(() => x); let r = chat.open(); check(r, 'mở');
  for (let i = 0; i < 1500; i++) {
    const list = r.chips.filter(c => c.act !== 'go'), c = list[Math.floor(Math.random() * list.length)];
    r = chat.send(c.v); check(r, c.t);
    if (/chưa hiểu|chưa rành|chuyện quen thôi à/.test(r.text)) ok(false, `nút "${c.t}" không được hiểu`);
    const k = window.BuddyChat.chatter(x); anims.add(k.anim); if (!k.text) ok(false, 'chatter');
  }
}
// Đoán số: chia đôi thì luôn trúng trong 5 lần
for (let i = 0; i < 200; i++) { const chat = window.BuddyChat.create(() => base); chat.send('đoán số'); let lo = 1, hi = 20, k = 0, r; do { const m = (lo + hi) >> 1; r = chat.send(String(m)); if (/Lớn/.test(r.text)) lo = m + 1; else hi = m - 1; } while (!/Trúng/.test(r.text) && ++k < 9); ok(k < 5, `đoán số ${k}`); }
// Chạm và cho ăn
window.BuddyChat.ZONES.forEach(z => { for (let i = 0; i < 6; i++) { const r = window.BuddyChat.touch(z); ok(r.text, z); anims.add(r.anim); } });
Object.keys(window.BuddyChat.FOODS).forEach(f => { for (let n = 0; n < 8; n++) { const r = window.BuddyChat.feed(f, n); ok(r.text && r.ate === n < 6, `${f} ${n}`); anims.add(r.anim); if (r.then) anims.add(r.then); } });
['dizzy', 'sleepy', 'wake'].forEach(k => ok(window.BuddyChat.line(k), k));
anims.forEach(a => ok(new RegExp(`\\b${a}\\b\\s*[:(]`).test(src), `động tác "${a}" không tồn tại`));
console.log(`${n} kiểm tra, ${bad} lỗi`); process.exit(bad ? 1 : 0);
