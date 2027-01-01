/* Kiểm nhạc nền bằng Web Audio giả: đúng loại nhạc, nối bài, hạ tiếng khi huấn luyện viên nói, tạm dừng, mất mạng. */
const fs = require('fs'), path = require('path');
global.btoa = global.btoa || (s => Buffer.from(s, 'binary').toString('base64'));
URL.createObjectURL = b => `blob:${b.name}`; URL.revokeObjectURL = () => {};
const MUSIC = require('../app/music.js'), dir = path.join(__dirname, '../app/audio/music');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('LỖI ' + m); } }, sleep = ms => new Promise(r => setTimeout(r, ms));
const t0 = Date.now(), now = () => (Date.now() - t0) / 1000;
// Giá trị thay đổi dần như AudioParam thật
const param = v => { let a = v, b = v, s = 0, e = 0; return { get value() { const t = now(); return t >= e ? b : a + (b - a) * (t - s) / (e - s); }, set value(x) { a = b = x; e = 0; }, cancelScheduledValues() {}, setValueAtTime(x, t) { a = x; s = t; }, linearRampToValueAtTime(x, t) { b = x; e = t; } }; };
const node = () => ({ gain: param(1), connect(x) { return x; } });
const ctx = { get currentTime() { return now(); }, destination: {}, createGain: node, createMediaElementSource: node };
function rig(prefs, o = {}) {
  const els = [], asked = [];
  const env = { ctx: () => ctx, prefs: () => prefs, coach: () => o.coach !== false, onFail() { rigOut.failed = true; },
    audio() { const h = {}, el = { paused: true, currentTime: 0, duration: 180, src: '', addEventListener: (k, f) => { h[k] = f; }, fire: k => h[k](), play() { el.paused = false; return Promise.resolve(); }, pause() { el.paused = true; } }; els.push(el); return el; },
    fetch: async u => { asked.push(u); if (o.offline) throw new Error('offline'); return { ok: true, blob: async () => ({ type: 'audio/mp4', name: u.replace(/^.*\/|\.m4a/g, '') }) }; } };
  const rigOut = { m: MUSIC.create(env), els, asked, prefs, live: () => els.filter(e => !e.paused && e.src.startsWith('blob:')) };
  return rigOut;
}
(async () => {
  const all = Object.values(MUSIC.LISTS).flat();
  all.forEach(f => { const p = path.join(dir, f + '.m4a'); ok(fs.existsSync(p) && fs.statSync(p).size > 5e5 && fs.statSync(p).size < 3e6, 'tệp ' + f); });
  ok(fs.readdirSync(dir).length === all.length, 'không có tệp nhạc thừa');

  const base = { calm: true, train: true, style: 'drive', vol: 'mid' };
  let r = rig({ ...base }); r.m.play('calm'); await sleep(30);
  ok(/^calm/.test(r.m.track()) && r.live().length === 1, 'yoga phát nhạc thiền');
  const first = r.m.track();
  r.m.play('calm'); await sleep(20); ok(r.m.track() === first, 'gọi lại không đổi bài');
  const d = r.els.find(e => e.src === `blob:${first}`); d.currentTime = 175; d.fire('timeupdate'); await sleep(30);
  ok(r.m.track() !== first && /^calm/.test(r.m.track()) && r.live().length === 2, 'gần hết bài thì nối bài kế, hai bài chồng nhau');
  r.m.play('train'); await sleep(30); ok(/^drive/.test(r.m.track()), 'sang tập tạ thì đổi nhạc');
  r.prefs.style = 'soft'; r.m.apply(); await sleep(30); ok(/^soft/.test(r.m.track()), 'đổi kiểu nhạc giữa buổi');
  r.prefs.train = false; r.m.apply(); await sleep(950); ok(!r.m.kind() && !r.live().length, 'tắt thì im hẳn');
  ok(!r.m.play('train') && !r.live().length, 'đã tắt thì không tự bật');
  ok(r.m.play('train', { trial: true }), 'vẫn nghe thử được');

  r = rig({ ...base }); r.m.play('train'); await sleep(1300);
  const full = r.m.level(); ok(Math.abs(full - MUSIC.VOL.mid) < .01, 'mức vừa ' + full);
  r.m.duck(300); await sleep(50); ok(r.m.level() > full * .95, 'tiếng đếm ngắn không hạ nhạc');
  r.m.duck(800); await sleep(250); ok(r.m.level() < full * .6, 'huấn luyện viên nói thì nhạc nhỏ lại');
  await sleep(1800); ok(r.m.level() > full * .95, 'nói xong nhạc trở lại');
  r.m.hold(true); await sleep(550); ok(!r.live().length && r.m.level() < .01 && r.m.kind() === 'train', 'tạm dừng');
  r.m.hold(false); await sleep(1100); ok(r.live().length === 1 && r.m.level() > full * .9, 'tiếp tục');
  r.m.setHidden(true); await sleep(550); ok(!r.live().length, 'rời app thì dừng');
  r.m.setHidden(false); await sleep(20); ok(r.live().length === 1, 'quay lại thì phát tiếp');
  const seen = new Set(); for (let i = 0; i < 9; i++) { const a = r.m.track(); r.m.next(); await sleep(5); ok(r.m.track() !== a, 'đổi bài không lặp bài vừa nghe'); seen.add(r.m.track()); }
  ok(seen.size === 4, 'đủ bốn bài');

  r = rig({ ...base }, { coach: false }); r.m.play('calm'); await sleep(3100); ok(r.m.level() > MUSIC.VOL.mid * 1.5, 'không có huấn luyện viên thì to hơn');
  r = rig({ ...base }, { offline: true }); r.m.play('calm'); await sleep(40); ok(!r.m.kind() && !r.live().length && r.asked.length === 4, 'mất mạng thì thử hết rồi thôi');
  console.log(`${n} kiểm tra, ${bad} lỗi`); process.exit(bad ? 1 : 0);
})();
