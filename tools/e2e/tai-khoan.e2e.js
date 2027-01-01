// Tài khoản, nhóm bạn, mất mạng. Chạy: node tools/e2e/run.js tai-khoan
// Mỗi ca tự dựng một Firebase giả ngay trong tiến trình này (để soi được dữ liệu "trên máy chủ")
// rồi trỏ ACCOUNT_CONFIG của trang vào đó; máy thứ hai là app/account.js chạy trong Node.
// Không bao giờ gọi Firebase thật.
const http = require('http'), fs = require('fs'), path = require('path');
const A = require('../../app/account.js'), C = require('../../app/circle.js'), fake = require('../fake_firebase.js');
const APP = path.join(__dirname, '..', '..', 'app');
const PW = 'matkhau-thu-123', DAY = '2027-01-05';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE' };

// ---------- Hàm phụ ----------
function backend() {
  const fb = fake.create();
  return new Promise(res => {
    const s = http.createServer((q, a) => {
      if (q.method === 'OPTIONS') { a.writeHead(204, CORS); return a.end(); }
      let b = ''; q.on('data', c => { b += c; }); q.on('end', () => { const r = fb.handle(q.method, `http://x${q.url}`, q.headers, b); a.writeHead(r.status, { 'Content-Type': 'application/json', ...CORS }); a.end(JSON.stringify(r.body)); });
    }).listen(0, '127.0.0.1', () => { fb.url = `http://127.0.0.1:${s.address().port}`; fb.close = () => { s.closeAllConnections(); s.close(); }; res(fb); });
    s.unref();
  });
}
/* Bọc một ca: mở máy chủ giả, t.open rồi chèn địa chỉ giả, xong thì gỡ ra. o thêm: hash */
const withServer = fn => async t => {
  const fb = await backend(); let inj = null;
  const open = async (o = {}) => {
    if (inj) { await t.cmd('Page.removeScriptToEvaluateOnNewDocument', { identifier: inj }); inj = null; }
    await t.open({ day: DAY, ...o, hash: '' });
    inj = (await t.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `Object.assign(window.ACCOUNT_CONFIG,{authUrl:'${fb.url}',tokenUrl:'${fb.url}',firestoreUrl:'${fb.url}'});window.__confirms=[];window.confirm=m=>{window.__confirms.push(m);return true};` })).result.identifier;
    await t.reload();
    t.eq(await t.ev('window.ACCOUNT_CONFIG.authUrl'), fb.url, 'trang phải trỏ vào máy chủ giả');
  };
  try { await fn(t, fb, open); } finally { if (inj) await t.cmd('Page.removeScriptToEvaluateOnNewDocument', { identifier: inj }); fb.close(); }
};
// Máy thứ hai
function machine(fb) {
  const mem = {}, m = { S: { v: 1 } };
  const host = { getState: () => m.S, applyState: x => { m.S = x; }, defaultState: () => ({ v: 1 }), onChange() {}, movePhotos: async () => {} };
  m.acc = A.create({ apiKey: 'k', projectId: 'p', authUrl: fb.url, tokenUrl: fb.url, firestoreUrl: fb.url }, host,
    { storage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } } });
  m.circle = C.create({ rest: m.acc.rest, uid: () => m.acc.user.uid, rand: a => require('crypto').randomFillSync(a) });
  return m;
}
const uidOf = (fb, mail) => (fb.users[mail] || {}).uid;
const serverState = (fb, mail) => { const d = fb.docs[uidOf(fb, mail)]; return d ? JSON.parse(d.fields.data.stringValue) : null; };
async function waitFor(t, cond, msg, ms = 8000) { for (const end = Date.now() + ms; Date.now() < end; await t.sleep(150)) if (await cond()) return t.ok(true, msg); return t.ok(false, `${msg} (chờ quá ${ms} ms)`); }
const pageText = (t, sel) => t.ev(`document.querySelector(${JSON.stringify(sel)})?.textContent||''`);
const local = (t, k) => t.ev(`localStorage.getItem(${JSON.stringify(k)})`);

async function openForm(t, mode) {
  await t.tab('more');
  await t.click(`#view [data-action="acc-open"][data-mode="${mode}"]`);
  await t.until(`document.querySelector('#acc-form[data-mode="${mode}"]')`, 'biểu mẫu tài khoản');
}
const submit = t => t.click('#acc-form [type="submit"]');
async function fill(t, mail, pw) { if (mail) await t.type('#acc-form [name="mail"]', mail); if (pw) await t.type('#acc-form [name="pw"]', pw); }
async function enter(t, mode, mail, keep, pw = PW) {
  await openForm(t, mode); await fill(t, mail, pw);
  if (await t.count('#acc-form .acc-guest')) await t.click('#acc-form .acc-guest label', keep ? 0 : 1);
  await submit(t);
  await t.until(`(document.querySelector('#view .acc-mail')||{}).textContent===${JSON.stringify(mail)}`, `vào được tài khoản ${mail}`);
  await t.until(`/Đã đồng bộ/.test((document.querySelector('#acc-status')||{}).textContent)`, 'đồng bộ xong');
}
async function formError(t, want, label) {
  await submit(t);
  await t.until(`(e=>e&&!e.hidden&&e.textContent)(document.querySelector('#acc-err'))`, `lỗi của "${label}"`);
  t.eq(await pageText(t, '#acc-err'), want, label);
}
async function signOut(t) { await t.tab('more'); await t.click('#view [data-action="acc-out"]'); await t.until(`!document.querySelector('#view .acc-mail')`, 'đã đăng xuất'); }
async function tickHabit(t, k) {
  await t.tab('today');
  await t.until(`document.querySelector('[data-row="d-habit"]')`, 'hàng thói quen');
  if (!(await t.ev(`!!document.querySelector('[data-row="d-habit"]').closest('details[open]')||!!document.querySelector('[data-row="d-habit"]').open`))) await t.click('[data-row="d-habit"] summary');
  await t.click(`input[data-action="habit"][data-k="${k}"]`);
}
const guestData = { logs: { '2027-01-04': { src: '2027-01-04', ex: {}, done: true } }, measures: { '2027-01-04': { weight: 61.5, waist: 77 } }, notes: { '2027-01-04': { feel: 'ok', text: 'ghi-chu-cua-khach' } }, profile: { gender: 'male', weightKg: 61.5, heightCm: 171 } };

const cases = {};

// ---------- 1. Đăng ký và thông báo lỗi ----------
cases['1a đăng ký, mang dữ liệu khách vào tài khoản'] = withServer(async (t, fb, open) => {
  await open({ state: guestData });
  await openForm(t, 'up'); await fill(t, 'an@example.com', PW);
  t.eq(await t.count('#acc-form .acc-guest input:checked'), 0, 'không chọn sẵn hộ người dùng');
  await formError(t, 'Chọn giúp mình: dữ liệu đang có trên máy là của bạn hay của người khác.', 'chưa chọn dữ liệu của ai');
  t.eq(Object.keys(fb.users).length, 0, 'chưa chọn thì chưa tạo tài khoản');
  await t.click('#acc-form .acc-guest label', 0); await submit(t);
  await t.until(`/Đã đồng bộ/.test((document.querySelector('#acc-status')||{}).textContent)`, 'đồng bộ xong');
  const sv = serverState(fb, 'an@example.com');
  t.ok(sv && sv.logs['2027-01-04'] && sv.notes['2027-01-04'].text === 'ghi-chu-cua-khach', 'máy chủ có nhật ký của khách');
  t.ok((await t.state()).logs['2027-01-04'], 'máy vẫn còn nhật ký');
  t.ok(sv && !('theme' in sv), 'giao diện sáng tối không gửi lên');
  t.ok(!String(await local(t, 'tlt_account_v1')).includes(PW), 'mật khẩu không lưu trên máy');
});

cases['1b đăng ký, để riêng dữ liệu khách'] = withServer(async (t, fb, open) => {
  await open({ state: guestData });
  await enter(t, 'up', 'binh@example.com', false);
  t.eq(Object.keys((await t.state()).logs), [], 'tài khoản mới không có nhật ký của khách');
  const sv = serverState(fb, 'binh@example.com');
  t.ok(sv && !JSON.stringify(sv).includes('ghi-chu-cua-khach') && !JSON.stringify(sv.logs).includes('2027-01-04'), 'máy chủ không nhận dữ liệu khách');
  await signOut(t);
  const s = await t.state();
  t.ok(s.logs['2027-01-04'] && s.profile.weightKg === 61.5, 'đăng xuất thì dữ liệu khách trở lại đủ');
});

cases['1c email sai, mật khẩu ngắn, email đã có, sai mật khẩu'] = withServer(async (t, fb, open) => {
  await machine(fb).acc.signUp('co-roi@example.com', PW, false);
  await open();
  await openForm(t, 'up');
  await formError(t, 'Bạn chưa nhập email.', 'để trống email');
  await fill(t, 'sai-email', PW); await formError(t, 'Email chưa đúng. Kiểm tra lại giúp mình.', 'email sai');
  await t.type('#acc-form [name="mail"]', 'moi@example.com'); await t.type('#acc-form [name="pw"]', '1234567');
  await formError(t, 'Mật khẩu cần ít nhất 8 ký tự.', 'mật khẩu 7 ký tự');
  await t.type('#acc-form [name="mail"]', 'co-roi@example.com'); await t.type('#acc-form [name="pw"]', PW);
  await formError(t, 'Email này đã có tài khoản. Hãy đăng nhập, hoặc bấm Quên mật khẩu.', 'email đã có');
  t.ok(await t.ev(`!document.querySelector('#acc-form [type=submit]').disabled`), 'báo lỗi xong vẫn bấm lại được');
  await t.click('#acc-form [data-action="acc-open"][data-mode="in"]');
  t.eq(await t.ev(`document.querySelector('#acc-form [name=mail]').value`), 'co-roi@example.com', 'đổi sang đăng nhập giữ email đã gõ');
  await t.type('#acc-form [name="pw"]', 'sai-mat-khau'); await formError(t, 'Email hoặc mật khẩu không đúng.', 'sai mật khẩu');
  t.eq(await local(t, 'tlt_account_v1'), null, 'lỗi thì không có phiên');
  // Mất mạng lúc đăng nhập
  await t.offline(true); await t.type('#acc-form [name="pw"]', PW);
  await formError(t, 'Không có mạng. Kiểm tra kết nối rồi thử lại.', 'đăng nhập khi mất mạng');
});

// ---------- 2. Hai máy ----------
cases['2a hai máy cùng sửa rồi đồng bộ, không mất nhật ký'] = withServer(async (t, fb, open) => {
  await open({ state: guestData });
  await enter(t, 'up', 'hai@example.com', true);
  const b = machine(fb); await b.acc.signIn('hai@example.com', PW, false);
  t.ok(b.S.logs && b.S.logs['2027-01-04'], 'máy hai tải được nhật ký');
  // Máy hai ghi buổi khác và sửa ghi chú; máy một (chưa biết) ghi thói quen
  b.S = { ...b.S, logs: { ...b.S.logs, '2027-01-03': { src: '2027-01-03', ex: {}, done: true } }, notes: { ...b.S.notes, '2027-01-03': { feel: 'good', text: 'tu-may-hai' } } };
  await b.acc.sync();
  await tickHabit(t, 1);
  await t.tab('more'); await t.click('#view [data-action="acc-sync"]');
  await waitFor(t, async () => (serverState(fb, 'hai@example.com').habits[DAY] || [])[1] === true, 'máy chủ nhận thói quen của máy một');
  const s = await t.state(), sv = serverState(fb, 'hai@example.com');
  for (const [name, x] of [['máy một', s], ['máy chủ', sv]]) {
    t.ok(x.logs['2027-01-03'] && x.logs['2027-01-04'], `${name}: đủ hai buổi`);
    t.ok(x.notes['2027-01-03'] && x.notes['2027-01-04'], `${name}: đủ hai ghi chú`);
    t.ok((x.habits[DAY] || [])[1] === true, `${name}: còn thói quen vừa tích`);
  }
  await b.acc.sync();
  t.ok((b.S.habits[DAY] || [])[1] === true && b.S.logs['2027-01-03'] && b.S.logs['2027-01-04'], 'máy hai nhận lại đủ');
});

cases['2b cùng một ngày, hai máy tích hai thói quen khác nhau'] = withServer(async (t, fb, open) => {
  await open();
  await enter(t, 'up', 'cung-ngay@example.com', false);
  await tickHabit(t, 2);
  await t.tab('more'); await t.click('#view [data-action="acc-sync"]');
  await waitFor(t, async () => (serverState(fb, 'cung-ngay@example.com').habits[DAY] || [])[2] === true, 'gốc chung có thói quen 3');
  const b = machine(fb); await b.acc.signIn('cung-ngay@example.com', PW, false);
  b.S = { ...b.S, habits: { [DAY]: [true, false, true] } }; await b.acc.sync();     // máy hai tích thói quen 1
  await tickHabit(t, 1);                                                            // máy một tích thói quen 2
  await t.tab('more'); await t.click('#view [data-action="acc-sync"]');
  await waitFor(t, async () => (serverState(fb, 'cung-ngay@example.com').habits[DAY] || [])[1] === true, 'máy một đã gửi');
  await t.sleep(500);
  t.eq((await t.state()).habits[DAY], [true, true, true], 'gộp cả hai lần tích');
});

// ---------- 3. Đổi người, xóa tài khoản ----------
cases['3a đăng xuất, người khác đăng nhập, dữ liệu không lẫn'] = withServer(async (t, fb, open) => {
  await open({ state: guestData });
  await enter(t, 'up', 'chu@example.com', true);
  await signOut(t);
  t.ok(/vẫn còn trong tài khoản/.test((await t.ev('window.__confirms'))[0] || ''), 'có hỏi lại trước khi đăng xuất');
  let s = await t.state();
  t.ok(!JSON.stringify(s).includes('ghi-chu-cua-khach') && !s.profile.weightKg, 'đăng xuất xong máy không còn dữ liệu của người trước');
  t.eq(await local(t, 'tlt_sync_base_v1'), null, 'không còn bản gốc đồng bộ');
  await enter(t, 'up', 'khach-moi@example.com', false);
  await tickHabit(t, 0);
  await signOut(t);
  t.ok(!JSON.stringify(serverState(fb, 'khach-moi@example.com')).includes('ghi-chu-cua-khach'), 'người sau không nhận dữ liệu người trước');
  await enter(t, 'in', 'chu@example.com', false);
  s = await t.state();
  t.ok(s.notes['2027-01-04'] && s.profile.weightKg === 61.5, 'chủ cũ đăng nhập lại thấy đủ');
  t.ok(!(s.habits[DAY] || [])[0], 'không dính thói quen của người kia');
});

cases['3b xóa tài khoản: cảnh báo, sạch máy chủ'] = withServer(async (t, fb, open) => {
  await open({ state: guestData });
  await enter(t, 'up', 'xoa@example.com', true);
  const uid = uidOf(fb, 'xoa@example.com');
  await openForm(t, 'del');
  const note = await pageText(t, '#acc-form .acc-note');
  t.ok(/Xóa tài khoản cùng toàn bộ lịch, nhật ký và ảnh/.test(note) && /Không lấy lại được/.test(note) && /sao lưu/.test(note), `cảnh báo rõ: "${note}"`);
  await formError(t, 'Bạn chưa nhập mật khẩu.', 'xóa mà để trống mật khẩu');
  await t.type('#acc-form [name="pw"]', 'sai-mat-khau'); await formError(t, 'Email hoặc mật khẩu không đúng.', 'xóa mà sai mật khẩu');
  t.ok(fb.docs[uid] && uidOf(fb, 'xoa@example.com'), 'sai mật khẩu thì còn nguyên');
  await t.type('#acc-form [name="pw"]', PW); await submit(t);
  await t.until(`!document.querySelector('#view .acc-mail')`, 'về trạng thái khách');
  t.ok(!fb.docs[uid], 'máy chủ hết dữ liệu');
  t.ok(!uidOf(fb, 'xoa@example.com'), 'máy chủ hết tài khoản');
  t.eq(await t.ev(`Object.keys(localStorage).filter(k=>/tlt_account|tlt_sync|tlt_state_u|tlt_guest/.test(k))`), [], 'máy không còn dấu vết phiên');
  t.ok(!JSON.stringify(await t.state()).includes('ghi-chu-cua-khach'), 'máy hết nhật ký của tài khoản');
});

// ---------- 4. Mất mạng khi đang đăng nhập ----------
cases['4a mất mạng vẫn ghi buổi tập, có mạng lại tự đồng bộ'] = withServer(async (t, fb, open) => {
  await open();
  await enter(t, 'up', 'mat-mang@example.com', false);
  t.eq((await t.state()).programs.activeId, 'none', 'tài khoản mới để trống thì chưa có lịch');
  await t.click('#view [data-action="prog-activate"][data-prog="tet-2027"]');
  await t.tab('today');
  await t.offline(true);
  await t.click('#view [data-action="finish"]');
  await t.until(`(JSON.parse(localStorage.getItem('tlt_state_v1')).logs['${DAY}']||{}).done`, 'ghi buổi tập khi mất mạng');
  await t.reload();          // mở lại app lúc vẫn mất mạng
  t.ok(((await t.state()).logs[DAY] || {}).done, 'mở lại vẫn còn buổi tập');
  await t.tab('more');
  await waitFor(t, async () => /không có mạng/.test(await pageText(t, '#acc-status')), 'trang Thêm báo đang mất mạng');
  t.ok(!(serverState(fb, 'mat-mang@example.com').logs || {})[DAY], 'máy chủ chưa có gì');
  await t.offline(false);
  await waitFor(t, async () => ((serverState(fb, 'mat-mang@example.com').logs || {})[DAY] || {}).done, 'có mạng lại thì tự gửi, không phải bấm');
  await waitFor(t, async () => /Đã đồng bộ/.test(await pageText(t, '#acc-status')), 'dòng trạng thái đổi lại');
});

cases['4b đăng xuất lúc mất mạng, phần chưa gửi được giữ lại'] = withServer(async (t, fb, open) => {
  await open();
  await enter(t, 'up', 'giu@example.com', false);
  await t.offline(true);
  await tickHabit(t, 0);
  await signOut(t);
  await waitFor(t, async () => /chưa kịp gửi được giữ trên máy/.test(await t.ev('document.body.innerText')), 'báo phần chưa gửi được giữ lại', 3000);
  t.ok(!((await t.state()).habits[DAY] || [])[0], 'khách không thấy dữ liệu đó');
  await t.offline(false);
  await enter(t, 'in', 'giu@example.com', false);
  t.ok(((await t.state()).habits[DAY] || [])[0] === true, 'đăng nhập lại thấy đủ');
  await waitFor(t, async () => (serverState(fb, 'giu@example.com').habits[DAY] || [])[0] === true, 'và được gửi lên');
});

// ---------- 5. Nhóm bạn ----------
const memberKeys = m => Object.keys(m).sort().join();
const private_ = { ...guestData, buddy: { name: 'ten-lan', call: 'ten-goi' }, photos: { '2027-01-04': true } };

cases['5a tạo nhóm, chỉ gửi tên, ngày tập, cấp; cổ vũ; rời nhóm'] = withServer(async (t, fb, open) => {
  await open({ circles: true, state: private_ });
  await t.tab('progress');
  t.ok(await t.count('#circle-box [data-action="acc-open"]') === 2 && !(await t.count('#circle-box [data-action="cir-open"]')), 'chưa đăng nhập thì mời đăng ký');
  await enter(t, 'up', 'nhom-a@example.com', true);
  await t.tab('progress'); await t.click('#circle-box [data-action="cir-open"][data-mode="make"]');
  await t.click('[data-action="cir-do"]');
  t.eq(await pageText(t, '#cir-err'), 'Bạn chưa đặt tên.', 'để trống tên');
  await t.type('#cir-name', 'Chị An'); await t.click('[data-action="cir-do"]');
  await t.until(`document.querySelector('#circle-box .cir-row')`, 'nhóm hiện ra');
  const code = (await t.state()).circle.code, uid = uidOf(fb, 'nhom-a@example.com');
  t.ok(C.validCode(code) && fb.circles[code] && fb.circles[code].members[uid], 'nhóm có trên máy chủ');
  const card = fb.circles[code].members[uid];
  t.eq(memberKeys(card), 'at,cheers,days,level,name', 'đúng 5 trường');
  t.eq([card.name.stringValue, card.days.stringValue], ['Chị An', '2027-01-04'], 'tên và ngày tập');
  t.ok(!/example\.com|@|61\.5|171|77|ghi-chu|ten-lan|ten-goi/.test(JSON.stringify(card).replace(card.at.timestampValue, '')), 'không có email, số đo, ghi chú');
  t.ok((await pageText(t, '#circle-box')).includes(C.showCode(code)), 'thấy mã nhóm');
  // Bạn thứ hai vào bằng Node
  const b = machine(fb); await b.acc.signUp('nhom-b@example.com', PW, false);
  await b.circle.join(code, { name: 'Bình', days: [DAY], level: 2, cheers: {} });
  await t.click('#circle-box [data-action="cir-refresh"]');
  await t.until(`document.querySelectorAll('#circle-box .cir-row').length===2`, 'thấy bạn mới');
  await t.click('#circle-box [data-action="cir-cheer"]');
  await waitFor(t, async () => fb.circles[code].members[uid].cheers.stringValue === `${b.acc.user.uid}:${DAY}`, 'lời cổ vũ tới máy chủ', 12000);
  await waitFor(t, async () => /Đã cổ vũ/.test(await pageText(t, '#circle-box')), 'nút đổi thành Đã cổ vũ', 3000);
  await t.click('#circle-box [data-action="cir-leave"]');
  await t.click('[data-action="cir-leave-do"]');
  await waitFor(t, async () => !fb.circles[code].members[uid], 'rút tên khỏi máy chủ');
  await waitFor(t, async () => !(await t.state()).circle.code && (await t.count('#circle-box [data-action="cir-open"]')) === 2, 'về màn tạo hoặc nhập mã');
});

async function friendGroup(fb) {
  const b = machine(fb); await b.acc.signUp('chu-nhom@example.com', PW, false);
  const code = await b.circle.make({ name: 'Bình', days: [DAY], level: 2, cheers: {} });
  return { b, code };
}
const sheetHas = (t, sel) => t.ev(`!!document.querySelector(${JSON.stringify(sel)})`);

cases['5b mở lời mời #nhom=, sai mã, vào nhóm'] = withServer(async (t, fb, open) => {
  const { code } = await friendGroup(fb);
  await open({ circles: true });
  await enter(t, 'up', 'duoc-moi@example.com', false);
  // Mở link mời từ đầu, như bấm trong tin nhắn
  await t.cmd('Page.navigate', { url: 'about:blank' });
  await t.cmd('Page.navigate', { url: `${t.base}/index.html#nhom=${code}` });
  await t.until(`document.querySelector('#cir-code')`, 'tờ vào nhóm tự mở', 10000);
  t.eq(await t.ev(`document.querySelector('#cir-code').value`), C.showCode(code), 'điền sẵn mã');
  t.eq(await t.ev('location.hash'), '', 'xóa mã khỏi địa chỉ');
  t.eq(Object.keys(fb.circles[code].members).length, 1, 'chưa bấm thì chưa vào');
  await t.sleep(300);
  await t.type('#cir-name', 'Cường');
  await t.type('#cir-code', 'ABC'); await t.click('[data-action="cir-do"]');
  await waitFor(t, async () => (await pageText(t, '#cir-err')) === 'Mã nhóm có 10 chữ và số. Kiểm tra lại giúp mình.', 'báo mã thiếu', 3000);
  await t.type('#cir-code', 'ZZZZZ-ZZZZZ'); await t.click('[data-action="cir-do"]');
  await waitFor(t, async () => (await pageText(t, '#cir-err')) === 'Không có nhóm nào với mã này.', 'báo mã không có', 3000);
  await t.type('#cir-code', C.showCode(code).toLowerCase()); await t.click('[data-action="cir-do"]');
  await waitFor(t, async () => Object.keys(fb.circles[code].members).length === 2, 'vào được nhóm');
  await t.tab('progress');
  await t.until(`document.querySelectorAll('#circle-box .cir-row').length===2`, 'thấy nhau');
  await t.tab('today');
  await waitFor(t, async () => /1\/2 bạn đã tập hôm nay/.test(await pageText(t, '#circle-box')), 'trang Hôm nay có dòng tóm tắt', 4000);
  // Đang ở nhóm rồi mà mở lời mời khác
  await t.ev(`location.hash='nhom=ABCDEFGHJK'`); await t.sleep(400);
  t.ok(/Bạn đang ở một nhóm khác/.test(await t.ev('document.body.innerText')), 'nhắc rời nhóm cũ trước');
  // Xóa tài khoản thì tên rút khỏi nhóm
  await openForm(t, 'del'); await t.type('#acc-form [name="pw"]', PW); await submit(t);
  await t.until(`!document.querySelector('#view .acc-mail')`, 'đã xóa');
  t.eq(Object.keys(fb.circles[code].members).length, 1, 'xóa tài khoản thì hết tên trong nhóm');
});

cases['5c chưa đăng nhập mà mở lời mời, rồi mất mạng xem nhóm'] = withServer(async (t, fb, open) => {
  const { code } = await friendGroup(fb);
  await open({ circles: true });
  await t.ev(`location.hash='nhom=${code}'`); await t.sleep(400);
  t.ok((await t.ev('document.body.innerText')).includes(`Đăng nhập rồi nhập mã ${C.showCode(code)}`), 'nhắc đăng nhập kèm mã');
  t.ok(!(await sheetHas(t, '#cir-code')), 'không mở tờ vào nhóm khi chưa đăng nhập');
  await enter(t, 'up', 'sau-dang-ky@example.com', false);
  await t.tab('progress'); await t.click('#circle-box [data-action="cir-open"][data-mode="join"]');
  await t.type('#cir-name', 'Dũng'); await t.type('#cir-code', code); await t.click('[data-action="cir-do"]');
  await t.until(`document.querySelectorAll('#circle-box .cir-row').length===2`, 'vào được nhóm');
  await t.offline(true); await t.reload(); await t.tab('progress');
  await waitFor(t, async () => /Không có mạng nên chưa xem được nhóm/.test(await pageText(t, '#circle-box')), 'báo mất mạng thay vì lỗi');
});

cases['5d circles tắt thì không lộ gì của nhóm'] = withServer(async (t, fb, open) => {
  await open({ circles: false, state: { circle: { code: 'ABCDEFGHJK', name: 'cu' } } });
  const clean = async when => {
    for (const tab of ['today', 'calendar', 'library', 'progress', 'more']) {
      await t.tab(tab);
      t.eq(await t.count('#circle-box,[data-action^="cir-"],#cir-name,#cir-code'), 0, `${when}, ${tab}: phần tử nhóm`);
      t.ok(!/bạn bè|Mã nhóm|Tạo nhóm|Rời nhóm/.test(await t.ev('document.body.innerText')), `${when}, ${tab}: chữ về nhóm`);
    }
  };
  await clean('khách');
  await enter(t, 'up', 'tat-nhom@example.com', true);
  await clean('đã đăng nhập');
  await t.ev(`location.hash='nhom=ABCDEFGHJL'`); await t.sleep(500);
  t.ok(!(await sheetHas(t, '#cir-code')) && !/nhóm/i.test(await t.ev('document.body.innerText')), 'đổi hash: không có gì hiện ra');
  await t.cmd('Page.navigate', { url: 'about:blank' }); await t.cmd('Page.navigate', { url: `${t.base}/index.html#nhom=ABCDEFGHJL` });
  await t.until(`document.querySelector('#view')&&document.querySelector('#view').children.length`, 'app hiện ra'); await t.sleep(600);
  t.ok(!(await sheetHas(t, '#cir-code')) && !/nhóm/i.test(await t.ev('document.body.innerText')), 'mở thẳng link: không có gì hiện ra');
  t.ok(!fb.log.some(x => /circles|members/.test(x)) && !Object.keys(fb.circles).length, 'không gọi gì tới nhóm');
});
cases['5d circles tắt thì không lộ gì của nhóm'].ms = 90000;

// ---------- 6. Service worker ----------
const swSrc = () => fs.readFileSync(path.join(APP, 'sw.js'), 'utf8');
const shellList = () => [...swSrc().match(/const SHELL = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
const cacheName = () => swSrc().match(/const CACHE = '([^']+)'/)[1];

cases['6a SHELL đủ tệp, script đều có, tên cache khớp'] = async t => {
  const shell = shellList(), html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
  t.ok(shell.length > 30, `đọc được SHELL (${shell.length})`);
  t.eq(shell.filter(u => !fs.existsSync(path.join(APP, u))), [], 'tệp trong SHELL không tồn tại');
  const refs = [...html.matchAll(/<script[^>]+src="([^"]+)"|<link[^>]+href="([^"]+)"/g)].map(m => m[1] || m[2]).filter(u => !/^(https?:|data:|#)/.test(u));
  t.eq(refs.filter(u => !shell.includes(u.split('?')[0])), [], 'script, link trong index.html thiếu ở SHELL');
  t.eq(cacheName(), fs.readFileSync(path.join(APP, 'app.js'), 'utf8').match(/const CACHE_NAME = '([^']+)'/)[1], 'CACHE và CACHE_NAME');
};

const swReady = t => t.until(`navigator.serviceWorker.controller&&(async()=>0)`, 'service worker giữ trang', 15000)
  .then(() => t.until(`window.__shell===true||(caches.open('${cacheName()}').then(c=>c.keys()).then(k=>{window.__shell=k.length>=${shellList().length}}),false)`, 'tải xong vỏ app', 15000));

cases['6b tắt mạng tải lại, 5 trang vẫn mở được'] = async t => {
  await t.open({ day: DAY });
  await swReady(t);
  t.eq(await t.ev(`(async()=>{const c=await caches.open('${cacheName()}');const miss=[];for(const u of ${JSON.stringify(shellList())})if(!await c.match(u))miss.push(u);return miss})()`), [], 'tệp SHELL chưa vào cache');
  await t.offline(true); await t.reload();
  for (const tab of ['today', 'calendar', 'library', 'progress', 'more']) {
    await t.tab(tab);
    t.ok((await t.text()).trim().length > 40, `${tab}: có nội dung khi mất mạng`);
    t.ok(!/undefined|NaN|\[object/.test(await t.text()), `${tab}: chữ lạ`);
    await t.fits(`${tab} khi mất mạng`);
  }
  t.eq(await t.ev(`getComputedStyle(document.querySelector('.tabbar')).position`), 'fixed', 'CSS vẫn nạp');
};

cases['6c video đã xem rồi, mất mạng app không hỏng'] = async t => {
  await t.open({ day: DAY });
  await swReady(t);
  await t.tab('library'); await t.click('#view [data-action="open-ex"]');
  await t.until(`(v=>v&&v.readyState>=2)(document.querySelector('#lightbox video'))`, 'video chạy khi có mạng', 10000);
  const m = await t.ev(`(v=>({src:v.getAttribute('src'),poster:v.getAttribute('poster'),name:v.getAttribute('aria-label')}))(document.querySelector('#lightbox video'))`);
  await t.offline(true); await t.reload();
  await t.tab('library'); await t.click('#view [data-action="open-ex"]');
  await t.sleep(1500);
  t.ok((await pageText(t, '#lightbox')).includes(m.name), 'hộp bài tập vẫn mở, có tên bài');
  t.ok(await t.ev(`(async()=>{const v=document.querySelector('#lightbox video');if(v&&v.readyState>=2)return true;const i=new Image();i.src=${JSON.stringify(m.poster)};try{await i.decode();return true}catch(e){return false}})()`), 'còn video hoặc ảnh bìa để xem');
  await t.shot('tai-khoan-video-mat-mang');
  await t.click('#lightbox [data-action="close-lightbox"]');
  await t.tab('today');
  t.ok((await t.text()).trim().length > 40, 'vẫn dùng tiếp được');
};

cases['6d phản hồi 206 hoặc lỗi không ghi vào cache'] = async t => {
  await t.open({ day: DAY });
  await swReady(t);
  const dir = path.join(APP, 'video', 'exercises'), v = 'video/exercises/' + fs.readdirSync(dir).filter(f => f.endsWith('.mp4')).pop();
  t.eq(await t.ev(`fetch('${v}',{headers:{Range:'bytes=0-99'}}).then(r=>r.status)`), 206, 'máy chủ trả 206');
  t.eq(await t.ev(`fetch('khong-co-tep-nay.js').then(r=>r.status)`), 404, 'máy chủ trả 404');
  await t.ev(`fetch('manifest.webmanifest?moi=1').then(r=>r.text())`); await t.sleep(600);   // đối chứng: 200 thì được ghi
  const has = u => t.ev(`caches.match(new URL('${u}',location.href).href).then(r=>!!r)`);
  t.ok(await has('manifest.webmanifest?moi=1'), '200 được ghi (đối chứng)');
  t.ok(!(await has(v)), '206 không được ghi');
  t.ok(!(await has('khong-co-tep-nay.js')), '404 không được ghi');
};

module.exports = cases;
