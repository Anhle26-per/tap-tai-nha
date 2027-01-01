// Kiểm thử tài khoản và đồng bộ bằng Firebase giả: node tools/test_account.js
const A = require('../app/account.js'), fake = require('./fake_firebase.js');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('LỖI:', m); } };
const J = x => JSON.parse(JSON.stringify(x));
const def = () => ({ v: 1, theme: 'auto', lastBackupAt: null, logs: {}, habits: {}, measures: {}, photos: {}, notes: {}, nutrition: {}, moves: {}, skipped: {}, extras: {}, modeByDate: {},
  goals: { protein: 100, water: 2000 }, profile: { gender: 'male', weightKg: null, heightCm: null }, programs: { activeId: 'tet-2027', items: {} }, buddy: { name: '' } });
function device(fb, store = {}) {
  const d = { store, moved: [], fb };
  const storage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  d.S = store.tlt_state_v1 ? JSON.parse(store.tlt_state_v1) : def();
  d.t = 1e12;
  d.acc = A.create({ apiKey: 'k', projectId: 'p' }, {
    getState: () => d.S, defaultState: def, onChange() {}, movePhotos: async (a, b) => { d.moved.push([a, b]); },
    applyState: s => { d.S = Object.assign({ ...def(), theme: d.S.theme, lastBackupAt: d.S.lastBackupAt }, J(s)); d.save(); },
  }, { storage, fetch: fb.fetch, now: () => d.t });
  d.save = () => { store.tlt_state_v1 = JSON.stringify(d.S); };
  d.edit = f => { f(d.S); d.save(); };
  return d;
}
const fails = async (p, code) => { try { await p; return false; } catch (e) { return e.code === code && /[a-zà-ỹ]/i.test(e.message); } };
const cloud = async (fb, uid) => { const f = fb.docs[uid].fields; return A.decode(f.enc.stringValue, f.data.stringValue); };
const day = (src, w) => ({ src, ex: { 0: { sets: [{ w, r: 10, ok: true }] } }, chk: {}, rounds: {}, done: false });
const M = 'a@example.com', P = 'matkhau-thu-1';

(async () => {
  // --- Hàm gộp ---
  const m = A.merge3;
  ok(A.canon(m({ a: 1 }, { a: 2, b: 1 }, { a: 1, c: 1 })) === A.canon({ a: 2, b: 1, c: 1 }), 'gộp hai bên khác chỗ');
  ok(!('x' in m({ x: 1, y: 1 }, { y: 1 }, { x: 1, y: 2 })), 'xóa ở máy này phải còn xóa');
  ok(m({ x: { a: 1 } }, {}, { x: { a: 2 } }).x.a === 2, 'một bên xóa một bên sửa thì giữ dữ liệu');
  ok(m({ a: 1 }, { a: 2 }, { a: 3 }).a === 2 && m({ a: 1 }, { a: 2 }, { a: 3 }, 'remote').a === 3, 'bên thắng');
  const pr = (u, w) => ({ programs: { items: { p: { updatedAt: u, params: { weeks: w }, blocks: [w] } } } });
  ok(A.canon(m(pr(1, 4), pr(5, 8), pr(9, 12))) === A.canon(pr(9, 12)), 'lịch lấy bản sửa sau, nguyên khối');
  const L = (src, k) => ({ logs: { d: { src, ex: { [k]: { sets: [1] } } } } });
  ok(Object.keys(m({}, L('a', 0), L('b', 1)).logs.d.ex).length === 1, 'không trộn hai buổi khác nhau');
  ok(Object.keys(m({}, L('a', 0), L('a', 1)).logs.d.ex).length === 2, 'cùng buổi thì gộp bài');
  // Ba thói quen và các hiệp của một bài gộp theo từng vị trí
  const H = (...x) => ({ habits: { d: x } });
  ok(A.canon(m(H(false, false, true), H(false, true, true), H(true, false, true)).habits.d) === A.canon([true, true, true]), 'hai máy tích hai thói quen khác nhau');
  ok(A.canon(m(H(true, false), H(false, false), H(true, true)).habits.d) === A.canon([false, true]), 'bỏ tích ở máy này, tích thêm ở máy kia');
  ok(A.canon(m({}, H(true, false, false), H(false, false, true)).habits.d) === A.canon([true, false, false]), 'chưa có bản gốc thì theo bên thắng');
  const E = (name, ...sets) => ({ logs: { d: { src: 'a', ex: { 1: { name, sets } } } } }), hs = (w, r) => ({ w, r, ok: !!w }), z = hs('', '');
  ok(A.canon(m(E('A', z, z), E('A', hs('10', '8'), z), E('A', z, hs('12', '6'))).logs.d.ex[1].sets) === A.canon([hs('10', '8'), hs('12', '6')]), 'hai máy ghi hai hiệp khác nhau');
  ok(A.canon(m(E('A', z), E('A', hs('10', '8')), E('A', hs('12', '6'))).logs.d.ex[1].sets) === A.canon([hs('10', '8')]), 'cùng một hiệp thì số ký đi cùng số lần');
  ok(A.canon(m(E('A', z, z), E('A', hs('10', '8'), z), E('B', z, hs('12', '6'))).logs.d.ex[1]) === A.canon(E('A', hs('10', '8'), z).logs.d.ex[1]), 'khác tên bài thì không trộn hiệp');
  // Ngẫu nhiên: máy không sửa gì thì kết quả đúng bằng máy kia; hai máy như nhau thì không đổi
  let seed = 7; const rnd = k => (seed = (seed * 16807) % 2147483647) % k;
  const tree = (d = 0) => { const o = {}; for (let i = 0; i < 4; i++) if (rnd(3)) o['k' + i] = d < 2 && rnd(2) ? tree(d + 1) : rnd(5); return o; };
  for (let i = 0; i < 3000; i++) {
    const b = tree(), x = tree();
    if (A.canon(m(b, J(b), x)) !== A.canon(x) || A.canon(m(b, x, J(b))) !== A.canon(x) || A.canon(m(b, x, J(x))) !== A.canon(x)) { ok(false, 'tính chất gộp'); break; }
    n++;
  }

  // --- Kiểm tra form ---
  let fb = fake.create(), a = device(fb);
  ok(await fails(a.acc.signUp('', P), 'MISSING_EMAIL') && await fails(a.acc.signUp('abc', P), 'INVALID_EMAIL'), 'email sai');
  ok(await fails(a.acc.signUp(M, '1234567'), 'WEAK_PASSWORD') && !fb.log.length, 'mật khẩu ngắn chặn từ máy');

  // --- Đăng ký, đưa dữ liệu trên máy vào ---
  a.edit(s => { s.logs['2027-01-04'] = day('2027-01-04', 10); s.theme = 'dark'; s.profile.weightKg = 60; });
  await a.acc.signUp(' A@Example.com ', P, true);
  const uid = a.acc.user.uid;
  ok(a.acc.state.status === 'ok' && a.S.logs['2027-01-04'], 'đăng ký xong dữ liệu còn nguyên');
  ok((await cloud(fb, uid)).logs['2027-01-04'] && !('theme' in await cloud(fb, uid)), 'lên máy chủ, không kèm giao diện sáng tối');
  ok(a.moved.length === 1 && a.moved[0][1] === uid && fb.mails.includes('VERIFY_EMAIL'), 'chuyển ảnh sang kho của tài khoản, gửi thư xác nhận');
  ok(await fails(device(fb).acc.signUp(M, P, false), 'EMAIL_EXISTS'), 'email trùng');

  // --- Máy thứ hai ---
  const b = device(fb);
  ok(await fails(b.acc.signIn(M, 'sai-mat-khau', false), 'INVALID_LOGIN_CREDENTIALS') && !b.acc.user, 'sai mật khẩu');
  await b.acc.signIn(M, P, false);
  ok(b.S.logs['2027-01-04'] && b.S.profile.weightKg === 60 && b.S.theme === 'auto', 'máy hai nhận đủ, giữ giao diện riêng');
  // cả hai cùng sửa, khác ngày và cùng ngày khác bài
  a.edit(s => { s.logs['2027-01-05'] = day('2027-01-05', 5); s.logs['2027-01-04'].ex[1] = { sets: [{ w: 7 }] }; });
  b.edit(s => { s.measures['2027-01-05'] = { weight: 59.5 }; s.logs['2027-01-04'].ex[2] = { sets: [{ w: 8 }] }; });
  await a.acc.sync(); await b.acc.sync(); await a.acc.sync();
  ok(A.canon(A.strip(a.S)) === A.canon(A.strip(b.S)) && Object.keys(a.S.logs['2027-01-04'].ex).length === 3 && a.S.measures['2027-01-05'], 'hai máy khớp nhau, không mất bài nào');
  // xóa lan sang máy kia
  b.edit(s => { delete s.logs['2027-01-05']; }); await b.acc.sync(); await a.acc.sync();
  ok(!a.S.logs['2027-01-05'], 'xóa ở máy này thì máy kia cũng xóa');
  // không đổi gì thì chỉ hỏi phiên bản, không tải và không gửi
  fb.log.length = 0; await a.acc.sync(); ok(fb.log.join() === `GET ${uid} mask`, `đồng bộ rỗng phải nhẹ: ${fb.log}`);
  // máy kia chen vào đúng lúc đang gửi
  const st = await cloud(fb, uid); st.notes['2027-01-06'] = { text: 'chen' };
  fb.beforePatch = id => { fb.docs[id] = { updateTime: '2027-02-01T00:00:00Z', fields: { ...fb.docs[id].fields, enc: { stringValue: 'raw' }, data: { stringValue: JSON.stringify(st) } } }; };
  a.edit(s => { s.notes['2027-01-07'] = { text: 'của a' }; }); await a.acc.sync();
  const c1 = await cloud(fb, uid); ok(c1.notes['2027-01-06'] && c1.notes['2027-01-07'] && a.S.notes['2027-01-06'], 'gửi trùng lúc vẫn giữ cả hai');
  // sửa trong lúc đang đồng bộ
  const p = a.acc.sync(); a.edit(s => { s.notes['2027-01-08'] = { text: 'đang gửi' }; }); await p; await a.acc.sync();
  ok((await cloud(fb, uid)).notes['2027-01-08'] && a.S.notes['2027-01-08'], 'sửa lúc đang đồng bộ không mất');

  // --- Mất mạng, tắt app rồi mở lại ---
  fb.offline = true; a.edit(s => { s.notes['2027-01-09'] = { text: 'offline' }; }); await a.acc.sync();
  ok(a.acc.state.status === 'offline' && a.acc.dirty(), 'báo mất mạng, còn chờ gửi');
  const a2 = device(fb, a.store); fb.offline = false; a2.t += 7200e3; await a2.acc.sync();
  ok((await cloud(fb, uid)).notes['2027-01-09'] && fb.log.includes('POST token'), 'mở lại có mạng thì gửi tiếp, tự gia hạn phiên');
  // mất bản gốc
  delete a2.store.tlt_sync_base_v1; delete a2.S.notes['2027-01-09']; b.edit(s => { s.notes['2027-01-10'] = { text: 'b' }; }); await b.acc.sync(); await a2.acc.sync();
  ok(a2.S.notes['2027-01-09'] && a2.S.notes['2027-01-10'], 'mất bản gốc thì không xóa dữ liệu trên máy chủ');

  // --- Hai người chung một máy ---
  const s = device(fb); s.edit(x => { x.notes.g = { text: 'của khách' }; x.theme = 'dark'; });
  await s.acc.signIn(M, P, false);
  ok(!s.S.notes.g && s.S.notes['2027-01-10'] && !(await cloud(fb, uid)).notes.g && !s.moved.length && s.S.theme === 'dark', 'dữ liệu của khách không lẫn vào tài khoản');
  ok(await s.acc.signOut(), 'đăng xuất'); ok(s.S.notes.g && Object.keys(s.S.notes).length === 1 && !s.acc.user, 'đăng xuất trả lại dữ liệu của khách, không lộ của tài khoản');
  ok(!JSON.stringify(s.store).includes('của a'), 'đã đồng bộ thì không để lại bản sao trên máy');
  await s.acc.signUp('c@example.com', P, false); const uc = s.acc.user.uid;
  ok(!Object.keys(s.S.notes).length && Object.keys((await cloud(fb, uc)).notes).length === 0, 'người thứ hai bắt đầu trống');
  // đăng xuất lúc mất mạng rồi người khác dùng, sau đó quay lại
  s.edit(x => { x.notes.c1 = { text: 'chưa gửi' }; }); fb.offline = true; ok(!(await s.acc.signOut()), 'báo chưa gửi hết'); fb.offline = false;
  ok(!s.S.notes.c1, 'không lộ phần chưa gửi'); await s.acc.signIn(M, P, false); ok(!s.S.notes.c1, 'không lẫn sang người khác'); await s.acc.signOut();
  await s.acc.signIn('c@example.com', P, false); ok(s.S.notes.c1 && (await cloud(fb, uc)).notes.c1, 'quay lại thì phần chưa gửi được gửi tiếp');
  ok(s.store.tlt_guest_v1 && JSON.parse(s.store.tlt_guest_v1).notes.g, 'dữ liệu của khách vẫn cất nguyên');

  // --- Phiên bị thu hồi ---
  fb.revoke(uid); b.edit(x => { x.notes.r = { text: 'giữ' }; }); await b.acc.sync();
  ok(b.acc.state.status === 'expired' && b.S.notes.r && b.acc.user, 'hết phiên vẫn giữ dữ liệu trên máy');
  await b.acc.signIn(M, P, false); ok(b.acc.state.status === 'ok' && (await cloud(fb, uid)).notes.r, 'đăng nhập lại thì gửi tiếp');

  // --- Dữ liệu lớn, bản mới hơn ---
  b.edit(x => { for (let i = 0; i < 3000; i++) x.logs['d' + i] = day('d' + i, i); }); await b.acc.sync();
  ok(fb.docs[uid].fields.enc.stringValue === 'gz' && Object.keys((await cloud(fb, uid)).logs).length >= 3000, 'nhật ký dài được nén và đọc lại đủ');
  console.log('3.000 buổi:', Math.round(JSON.stringify(b.S).length / 1024), 'KB, gửi lên', Math.round(fb.docs[uid].fields.data.stringValue.length / 1024), 'KB');
  const keep = fb.docs[uid]; fb.docs[uid] = { updateTime: 'z', fields: { ...keep.fields, v: { integerValue: '2' } } }; await b.acc.sync();
  ok(b.acc.state.status === 'error' && fb.docs[uid].updateTime === 'z', 'gặp dữ liệu của bản mới hơn thì không ghi đè'); fb.docs[uid] = keep;

  // --- Xóa tài khoản ---
  ok(await fails(b.acc.deleteAccount('sai'), 'INVALID_LOGIN_CREDENTIALS') && fb.docs[uid] && b.acc.user, 'xóa mà sai mật khẩu thì không mất gì');
  ok(await b.acc.deleteAccount(P) === uid && !fb.docs[uid] && !fb.users[M] && fb.docs[uc], 'xóa sạch của mình, không đụng người khác');
  ok(!b.acc.user && !Object.keys(b.S.logs).length && !Object.keys(b.store).some(k => k.includes(uid)), 'trên máy cũng sạch');
  await a2.acc.sync(); a2.t += 7200e3; await a2.acc.sync(); ok(!fb.docs[uid], 'máy khác không tạo lại dữ liệu đã xóa');
  await a2.acc.resetPassword(M); ok(fb.mails.includes('PASSWORD_RESET'), 'gửi thư đặt lại mật khẩu');

  // --- Chưa khai báo dự án ---
  const off = A.create({ apiKey: '', projectId: '' }, { getState: def, onChange() {} }, { storage: { getItem: () => null }, fetch: () => { throw new Error('không được gọi mạng'); } });
  ok(!off.enabled && await off.sync() === false, 'chưa khai báo thì tắt hẳn');
  console.log(`${n} kiểm tra, ${bad} lỗi`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
