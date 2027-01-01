// Thử tài khoản với Firebase THẬT (dự án trong app/account_config.js): node tools/live_account.js
// Tự tạo hai tài khoản thử @example.com, kiểm luồng đồng bộ và luật bảo vệ, rồi xóa sạch. Không chạy trong kiểm thử thường ngày.
global.window = {}; require('../app/account_config.js');
const cfg = global.window.ACCOUNT_CONFIG; delete global.window;
const A = require('../app/account.js'), crypto = require('crypto');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) bad++; console.log(c ? 'đạt ' : 'LỖI ', m); };
const J = x => JSON.parse(JSON.stringify(x));
const def = () => ({ v: 1, theme: 'auto', lastBackupAt: null, logs: {}, habits: {}, measures: {}, photos: {}, notes: {}, nutrition: {}, moves: {}, skipped: {}, extras: {}, modeByDate: {},
  goals: { protein: 100, water: 2000 }, profile: { gender: 'male', weightKg: null, heightCm: null }, programs: { activeId: 'tet-2027', items: {} }, buddy: { name: '' } });
let mails = 0;
// Chỉ cho gửi thật một thư xác nhận để biết đường gửi còn chạy
const net = (url, o) => (/sendOobCode/.test(url) && /VERIFY_EMAIL/.test(o.body) && mails++ ? Promise.resolve(new Response('{}')) : fetch(url, o));
function device() {
  const store = {}, d = { store, S: def() };
  d.acc = A.create(cfg, { getState: () => d.S, defaultState: def, onChange() {}, movePhotos: async () => {},
    applyState: s => { d.S = Object.assign({ ...def(), theme: d.S.theme, lastBackupAt: d.S.lastBackupAt }, J(s)); } },
  { storage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, fetch: net });
  d.ses = () => JSON.parse(store.tlt_account_v1);
  return d;
}
const fails = async (p, code) => { try { await p; return 'không báo lỗi'; } catch (e) { return e.code === code || e.code; } };
const DB = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents`;
const raw = async (method, path, tok, fields) => {
  const r = await fetch(`${DB}/${path}`, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: fields ? JSON.stringify({ fields }) : undefined });
  await r.text(); return r.status;
};
const good = () => ({ v: { integerValue: '1' }, enc: { stringValue: 'raw' }, data: { stringValue: '{}' }, savedAt: { timestampValue: new Date().toISOString() } });
const id = crypto.randomBytes(6).toString('hex'), pw = crypto.randomBytes(12).toString('base64url');
const mail = x => `thu-${id}-${x}@example.com`;

(async () => {
  const a = device(), a2 = device(), b = device();
  try {
    a.S.logs['2027-01-04'] = { src: 'x', ex: { 0: { sets: [{ w: 10, r: 10, ok: true }] } } };
    await a.acc.signUp(mail('a'), pw, true);
    ok(a.acc.state.status === 'ok', `đăng ký và gửi dữ liệu lên (${a.acc.state.status} ${a.acc.state.error})`);
    ok(await fails(device().acc.signUp(mail('a'), pw, false), 'EMAIL_EXISTS') === true, 'email trùng bị từ chối');
    let r = await fails(device().acc.signIn(mail('a'), 'sai-mat-khau-1', false), 'INVALID_LOGIN_CREDENTIALS'); ok(r === true, `sai mật khẩu bị từ chối ${r}`);
    await a2.acc.signIn(mail('a'), pw, false);
    ok(!!a2.S.logs['2027-01-04'], 'máy thứ hai nhận đủ dữ liệu');
    a.S.notes['2027-01-05'] = { text: 'máy một' }; a2.S.notes['2027-01-06'] = { text: 'máy hai' };
    await a.acc.sync(); await a2.acc.sync(); await a.acc.sync();
    ok(A.canon(A.strip(a.S)) === A.canon(A.strip(a2.S)) && Object.keys(a.S.notes).length === 2, 'hai máy cùng sửa thì gộp đủ');
    const s = a.ses(); s.exp = 0; a.store.tlt_account_v1 = JSON.stringify(s);
    const again = A.create(cfg, { getState: () => a.S, defaultState: def, onChange() {}, movePhotos: async () => {}, applyState: x => { a.S = x; } },
      { storage: { getItem: k => a.store[k] ?? null, setItem: (k, v) => { a.store[k] = v; }, removeItem: k => { delete a.store[k]; } }, fetch: net });
    ok(await again.sync() && a.ses().exp > Date.now(), 'phiên hết hạn thì tự gia hạn');
    for (let i = 0; i < 4000; i++) a2.S.notes[`big-${i}`] = { text: crypto.randomBytes(8).toString('hex') + ' ghi chú buổi tập khá dài để vượt mức nén '.repeat(2) };
    ok(await a2.acc.sync(), `dữ liệu lớn gửi được sau khi nén (${a2.acc.state.error})`);
    const a3 = device(); await a3.acc.signIn(mail('a'), pw, false);
    ok(Object.keys(a3.S.notes).length === 4002, 'dữ liệu nén đọc lại đủ');
    r = await fails(device().acc.resetPassword(mail('khong-co')), '-'); ok(r === 'không báo lỗi', `quên mật khẩu: không để lộ email chưa đăng ký ${r}`);

    await b.acc.signUp(mail('b'), pw, true);
    const ua = a.acc.user.uid, ub = b.acc.user.uid, ta = a.ses().idToken, tb = b.ses().idToken;
    const deny = async (what, ...args) => { const c = await raw(...args); ok(c === 403, `chặn: ${what} (${c})`); };
    ok(await raw('GET', `users/${ub}`, tb) === 200, 'đọc dữ liệu của chính mình');
    await deny('đọc dữ liệu người khác', 'GET', `users/${ua}`, tb);
    await deny('ghi vào dữ liệu người khác', 'PATCH', `users/${ua}`, tb, good());
    await deny('xóa dữ liệu người khác', 'DELETE', `users/${ua}`, tb);
    await deny('liệt kê mọi người dùng', 'GET', 'users', tb);
    await deny('chưa đăng nhập mà đọc', 'GET', `users/${ua}`);
    await deny('chưa đăng nhập mà ghi', 'PATCH', `users/${ua}`, null, good());
    await deny('ghi chỗ khác', 'PATCH', `khac/${ub}`, tb, good());
    await deny('ghi ngăn con', 'PATCH', `users/${ub}/con/x`, tb, good());
    await deny('thừa trường', 'PATCH', `users/${ub}`, tb, { ...good(), them: { stringValue: 'x' } });
    await deny('sai phiên bản', 'PATCH', `users/${ub}`, tb, { ...good(), v: { integerValue: '2' } });
    await deny('sai kiểu nén', 'PATCH', `users/${ub}`, tb, { ...good(), enc: { stringValue: 'x' } });
    await deny('sai kiểu dữ liệu', 'PATCH', `users/${ub}`, tb, { ...good(), data: { integerValue: '1' } });
    const { savedAt, ...miss } = good(); await deny('thiếu trường', 'PATCH', `users/${ub}`, tb, miss);
    await deny('quá lớn', 'PATCH', `users/${ub}`, tb, { ...good(), data: { stringValue: 'x'.repeat(1000001) } });
    ok(await raw('PATCH', `users/${ub}`, tb, good()) === 200 && ta !== tb, 'ghi dữ liệu của chính mình');

    // Nhóm tập: node tools/live_account.js nhom (chỉ chạy được khi đã đăng luật mới). Để lại một nhóm rỗng, không có tên ai.
    if (process.argv[2] === 'nhom') {
      const C = require('../app/circle.js'), mk = d => C.create({ rest: d.acc.rest, uid: () => d.acc.user.uid, rand: x => crypto.randomFillSync(x) }), ca = mk(a), cb = mk(b), card = { name: 'Thử', days: [], level: 1, cheers: {} }, f = C.pack(card, Date.now()).fields;
      const code = await ca.make(card), at = { at: f.at };
      await deny('chưa vào nhóm mà xem', 'GET', `circles/${code}/members`, tb);
      await cb.join(code, card); ok((await cb.list(code)).length === 2, 'vào nhóm thì thấy nhau');
      await deny('sửa thẻ người khác', 'PATCH', `circles/${code}/members/${ua}`, tb, f);
      await deny('xóa thẻ người khác', 'DELETE', `circles/${code}/members/${ua}`, tb);
      await deny('thẻ thừa trường', 'PATCH', `circles/${code}/members/${ub}`, tb, { ...f, weight: { stringValue: '1' } });
      await deny('tên quá dài', 'PATCH', `circles/${code}/members/${ub}`, tb, { ...f, name: { stringValue: 'x'.repeat(41) } });
      await deny('liệt kê các nhóm', 'GET', 'circles', tb);
      await deny('chưa đăng nhập mà xem nhóm', 'GET', `circles/${code}`);
      await deny('tạo nhóm mã ngắn', 'PATCH', 'circles/ABC', tb, at);
      await deny('xóa nhóm', 'DELETE', `circles/${code}`, tb);
      await ca.leave(code); await cb.leave(code); await deny('rời nhóm rồi mà xem', 'GET', `circles/${code}/members`, tb);
    }
  } catch (e) { ok(false, `dừng giữa chừng: ${e.code || ''} ${e.message}`); }
  finally {
    for (const [d, x] of [[a, 'a'], [b, 'b']]) {
      if (!d.acc.user) continue;
      const uid = d.acc.user.uid, tok = d.ses().idToken;
      const r = await fails(d.acc.deleteAccount(pw), '-'); ok(r === 'không báo lỗi', `xóa tài khoản thử ${x} ${r}`);
      const c = await raw('GET', `users/${uid}`, tok); ok(c === 404, `dữ liệu ${x} đã xóa trên máy chủ (${c})`);
      const l = await fails(device().acc.signIn(mail(x), pw, false), 'INVALID_LOGIN_CREDENTIALS'); ok(l === true, `tài khoản ${x} không còn đăng nhập được ${l}`);
    }
    console.log(`${n} kiểm tra, ${bad} lỗi`); process.exitCode = bad ? 1 : 0;
  }
})();
