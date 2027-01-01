/* Tài khoản và đồng bộ. Gọi thẳng REST của Firebase Authentication và Cloud Firestore, không cần thư viện.
 * Không đụng DOM: giao diện nằm ở app.js. Chạy được trong Node để kiểm thử (tools/test_account.js).
 *
 * Nơi lưu trên máy:
 *   tlt_state_v1        dữ liệu đang dùng (của khách hoặc của tài khoản đang đăng nhập)
 *   tlt_account_v1      phiên đăng nhập { uid, email, refreshToken, idToken, exp, updateTime }
 *   tlt_sync_base_v1    bản đã khớp với máy chủ lần cuối, làm gốc để gộp 3 chiều
 *   tlt_guest_v1        dữ liệu của khách, cất đi khi có người đăng nhập
 *   tlt_state_u_<uid>   dữ liệu chưa kịp đồng bộ của tài khoản đã đăng xuất
 * Trên máy chủ: users/{uid} = { v, enc: 'raw' | 'gz', data, savedAt }. Ảnh tiến độ KHÔNG gửi lên.
 */
(function (root) {
  'use strict';

  const K = { state: 'tlt_state_v1', session: 'tlt_account_v1', base: 'tlt_sync_base_v1', guest: 'tlt_guest_v1', stash: 'tlt_state_u_' };
  const LOCAL_ONLY = ['theme', 'lastBackupAt'];      // tùy chọn riêng của từng máy
  const GZ_FROM = 200 * 1024;                        // dài hơn mức này thì nén cho đỡ tốn 3G
  const MAX_BYTES = 900 * 1024;                      // Firestore giới hạn 1 MiB mỗi tài liệu
  const PUSH_DELAY = 8000;

  // ---------- Hàm thuần ----------
  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const clone = x => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  // Chuỗi không phụ thuộc thứ tự khóa, để so hai bản dữ liệu
  const canon = x => {
    if (Array.isArray(x)) return `[${x.map(v => canon(v === undefined ? null : v)).join(',')}]`;
    if (isObj(x)) return `{${Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${canon(x[k])}`).join(',')}}`;
    return JSON.stringify(x === undefined ? null : x);
  };
  const same = (a, b) => (a === undefined || b === undefined ? a === b : canon(a) === canon(b));

  // Những chỗ phải đi nguyên khối, trộn nửa này nửa kia sẽ sai nghĩa
  const isWhole = path => (path[0] === 'programs' && path[1] === 'items' && path.length === 3)
    || (path[0] === 'nutrition' && path.length === 2)
    || (path[0] === 'measures' && path.length === 3)
    || (path[0] === 'logs' && path[4] === 'sets' && path.length === 6);   // một hiệp: số ký đi cùng số lần
  // Danh sách mà mỗi vị trí là một việc riêng: ba thói quen trong ngày, các hiệp của một bài
  const bySlot = path => (path[0] === 'habits' && path.length === 2) || (path[0] === 'logs' && path[4] === 'sets' && path.length === 5);

  /* Gộp 3 chiều. base: bản khớp lần cuối; prefer: bên thắng khi cả hai cùng sửa một chỗ. */
  function merge3(base, local, remote, prefer = 'local', path = []) {
    if (same(local, remote)) return clone(local);
    if (same(local, base)) return clone(remote);
    if (same(remote, base)) return clone(local);
    // Cả hai bên cùng đổi. Một bên xóa, một bên sửa: giữ bên còn dữ liệu
    if (local === undefined) return clone(remote);
    if (remote === undefined) return clone(local);
    const pick = () => clone(prefer === 'local' ? local : remote);
    // Máy chưa chọn lịch không được đè lên lịch mà máy kia đang dùng
    if (path[0] === 'programs' && path[1] === 'activeId' && (local === 'none' || remote === 'none')) return local === 'none' ? remote : local;
    if (path[0] === 'programs' && path[1] === 'items' && path.length === 3) {
      const l = +local.updatedAt || 0, r = +remote.updatedAt || 0;
      return l === r ? pick() : clone(l > r ? local : remote);
    }
    if (Array.isArray(local) && Array.isArray(remote) && bySlot(path)) {
      const b = Array.isArray(base) ? base : [];
      return Array.from({ length: Math.max(local.length, remote.length) }, (_, k) => merge3(b[k], local[k], remote[k], prefer, [...path, k]));
    }
    if (!isObj(local) || !isObj(remote) || isWhole(path)) return pick();
    // Nhật ký một ngày mà hai máy tập hai buổi khác nhau thì không trộn hiệp của buổi này sang buổi kia
    if (path[0] === 'logs' && path.length === 2 && local.src !== remote.src) return pick();
    // Cùng một ô mà hai máy tập hai bài khác tên (đổi dụng cụ, đổi bài) cũng vậy
    if (path[0] === 'logs' && path[2] === 'ex' && path.length === 4 && local.name !== remote.name) return pick();
    const b = isObj(base) ? base : {}, out = {};
    new Set([...Object.keys(remote), ...Object.keys(local)]).forEach(k => {
      const v = merge3(b[k], local[k], remote[k], prefer, [...path, k]);
      if (v !== undefined) out[k] = v;
    });
    return out;
  }

  const strip = st => { const o = clone(st) || {}; LOCAL_ONLY.forEach(k => delete o[k]); return o; };
  const DATA_KEYS = ['logs', 'habits', 'measures', 'photos', 'notes', 'nutrition', 'moves', 'skipped', 'extras', 'modeByDate'];
  const hasData = st => !!st && (DATA_KEYS.some(k => st[k] && Object.keys(st[k]).length > 0)
    || Object.keys((st.programs && st.programs.items) || {}).length > 0
    || !!(st.profile && (st.profile.weightKg || st.profile.heightCm)));

  const MSG = {
    EMAIL_EXISTS: 'Email này đã có tài khoản. Hãy đăng nhập, hoặc bấm Quên mật khẩu.',
    INVALID_EMAIL: 'Email chưa đúng. Kiểm tra lại giúp mình.',
    MISSING_EMAIL: 'Bạn chưa nhập email.',
    WEAK_PASSWORD: 'Mật khẩu cần ít nhất 8 ký tự.',
    PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'Mật khẩu chưa đủ mạnh. Thử dài hơn, có cả chữ và số.',
    MISSING_PASSWORD: 'Bạn chưa nhập mật khẩu.',
    INVALID_LOGIN_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
    INVALID_PASSWORD: 'Email hoặc mật khẩu không đúng.',
    EMAIL_NOT_FOUND: 'Email hoặc mật khẩu không đúng.',
    USER_DISABLED: 'Tài khoản này đang bị khóa.',
    TOO_MANY_ATTEMPTS_TRY_LATER: 'Thử sai nhiều lần quá. Đợi vài phút rồi thử lại.',
    OFFLINE: 'Không có mạng. Kiểm tra kết nối rồi thử lại.',
    TOO_BIG: 'Dữ liệu đã quá lớn để lưu lên tài khoản. Dữ liệu trên máy vẫn còn đủ.',
    NEWER: 'Tài khoản đang dùng bản app mới hơn. Đóng app rồi mở lại để cập nhật.',
    NO_GZ: 'Trình duyệt này quá cũ để đọc dữ liệu trong tài khoản. Hãy cập nhật hệ điều hành.',
    EXPIRED: 'Phiên đăng nhập đã hết hạn. Đăng nhập lại để đồng bộ tiếp.',
  };
  class AccountError extends Error {
    constructor(code, status) { super(MSG[code] || 'Có trục trặc khi nối với máy chủ. Thử lại sau ít phút.'); this.code = code; this.status = status || 0; }
  }
  const DEAD = ['TOKEN_EXPIRED', 'USER_DISABLED', 'USER_NOT_FOUND', 'INVALID_REFRESH_TOKEN', 'INVALID_GRANT', 'INVALID_ID_TOKEN'];

  // ---------- Nén ----------
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const pipe = async (bytes, tr) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(tr)).arrayBuffer());
  async function encode(st) {
    const json = JSON.stringify(st), bytes = new TextEncoder().encode(json);
    if (bytes.length > GZ_FROM && typeof CompressionStream !== 'undefined') {
      const data = b64(await pipe(bytes, new CompressionStream('gzip')));
      if (data.length > MAX_BYTES) throw new AccountError('TOO_BIG');
      return { enc: 'gz', data };
    }
    if (bytes.length > MAX_BYTES) throw new AccountError('TOO_BIG');
    return { enc: 'raw', data: json };
  }
  async function decode(enc, data) {
    if (enc !== 'gz') return JSON.parse(data);
    if (typeof DecompressionStream === 'undefined') throw new AccountError('NO_GZ');
    return JSON.parse(new TextDecoder().decode(await pipe(unb64(data), new DecompressionStream('gzip'))));
  }

  /* host: { getState(), applyState(st), defaultState(), onChange(), movePhotos(fromUid, toUid) } */
  function create(cfg, host, env) {
    const E = env || {};
    const store = E.storage || root.localStorage;
    const net = E.fetch || ((...a) => root.fetch(...a));
    const now = E.now || (() => Date.now());
    const enabled = !!(cfg && cfg.apiKey && cfg.projectId);
    const AUTH = (cfg && cfg.authUrl) || 'https://identitytoolkit.googleapis.com/v1';
    const TOKEN = (cfg && cfg.tokenUrl) || 'https://securetoken.googleapis.com/v1';
    const FS = (cfg && cfg.firestoreUrl) || 'https://firestore.googleapis.com/v1';

    const read = k => { try { return JSON.parse(store.getItem(k)); } catch (e) { return null; } };
    const write = (k, v) => { if (v === null || v === undefined) store.removeItem(k); else store.setItem(k, JSON.stringify(v)); };

    let ses = enabled ? read(K.session) : null;
    if (ses && !ses.uid) ses = null;
    const st = { status: ses ? (ses.expired ? 'expired' : 'idle') : 'out', error: '', syncedAt: (ses && ses.syncedAt) || null };
    let timer = 0, running = null, again = false, gen = 0;

    const saveSes = () => write(K.session, ses);
    const set = (status, error = '') => { st.status = status; st.error = error; host.onChange(); };

    async function call(url, opt, tag) {
      let res;
      try { res = await net(url, opt); } catch (e) { throw new AccountError('OFFLINE'); }
      let body = null;
      try { body = await res.json(); } catch (e) { /* thân rỗng */ }
      if (res.ok) return body;
      const err = (body && body.error) || {};
      const raw = typeof err === 'string' ? err : (tag === 'fs' ? err.status : err.message) || '';
      throw new AccountError(String(raw).split(/[ :]/)[0] || `HTTP_${res.status}`, res.status);
    }
    const auth = (method, data) => call(`${AUTH}/accounts:${method}?key=${encodeURIComponent(cfg.apiKey)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Firebase-Locale': 'vi' }, body: JSON.stringify(data),
    });

    async function token() {
      if (ses.idToken && ses.exp - now() > 60000) return ses.idToken;
      const g = gen;
      const r = await call(`${TOKEN}/token?key=${encodeURIComponent(cfg.apiKey)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(ses.refreshToken)}`,
      });
      if (g !== gen) throw new AccountError('CANCELLED');
      Object.assign(ses, { idToken: r.id_token, refreshToken: r.refresh_token, exp: now() + (+r.expires_in) * 1000 });
      saveSes();
      return ses.idToken;
    }
    const docUrl = uid => `${FS}/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;
    const fs = async (method, query, data) => call(docUrl(ses.uid) + (query ? `?${query}` : ''), {
      method, headers: Object.assign({ Authorization: `Bearer ${await token()}` }, data ? { 'Content-Type': 'application/json' } : {}),
      body: data ? JSON.stringify(data) : undefined,
    }, 'fs');

    // Gọi một tài liệu khác ngoài dữ liệu của mình (nhóm tập, xem circle.js)
    const rest = async (method, path, query, data) => {
      if (!ses || ses.expired) throw new AccountError('EXPIRED');
      return call(`${FS}/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/${path}${query ? `?${query}` : ''}`, {
        method, headers: Object.assign({ Authorization: `Bearer ${await token()}` }, data ? { 'Content-Type': 'application/json' } : {}), body: data ? JSON.stringify(data) : undefined,
      }, 'fs');
    };

    // Trả { updateTime, state } hoặc null khi tài khoản chưa có dữ liệu. known trùng thì khỏi tải thân
    async function pull(known) {
      try {
        if (known) {
          const head = await fs('GET', 'mask.fieldPaths=savedAt');
          if (head.updateTime === known) return { updateTime: known, state: undefined };
        }
        const d = await fs('GET');
        const f = d.fields || {};
        if (+((f.v || {}).integerValue || 1) > 1) throw new AccountError('NEWER');
        return { updateTime: d.updateTime, state: await decode((f.enc || {}).stringValue, (f.data || {}).stringValue || '{}') };
      } catch (e) {
        if (e.status === 404) return null;
        throw e;
      }
    }
    async function push(state, updateTime) {
      const p = await encode(state);
      const cond = 'mask.fieldPaths=savedAt&' + (updateTime ? `currentDocument.updateTime=${encodeURIComponent(updateTime)}` : 'currentDocument.exists=false');
      const d = await fs('PATCH', cond, { fields: {
        v: { integerValue: '1' }, enc: { stringValue: p.enc }, data: { stringValue: p.data }, savedAt: { timestampValue: new Date(now()).toISOString() },
      } });
      return d.updateTime;
    }
    const isConflict = e => e.code === 'FAILED_PRECONDITION' || e.code === 'ALREADY_EXISTS' || e.code === 'ABORTED' || e.status === 409 || e.status === 404;

    async function syncOnce() {
      const g = gen;
      const alive = () => { if (g !== gen) throw new AccountError('CANCELLED'); };
      for (let i = 0; i < 4; i++) {
        const remote = await pull(read(K.base) ? ses.updateTime : null); alive();   // mất bản gốc thì phải tải lại đủ, không đoán
        const base = read(K.base);
        // Từ đây tới khi áp dụng không có await, nên không mất thay đổi người dùng vừa bấm
        const local = strip(host.getState());
        let next = local;
        if (remote && remote.state !== undefined) {
          const rs = strip(remote.state);
          next = merge3(base || strip(host.defaultState()), local, rs, base ? 'local' : 'remote');
          if (!same(next, local)) host.applyState(next);
          write(K.base, rs);
          ses.updateTime = remote.updateTime; saveSes();
          if (same(next, rs)) return;
        } else if (remote && base && same(local, base)) return;
        if (!remote) ses.updateTime = null;
        const sent = clone(next);
        try {
          const t = await push(sent, ses.updateTime); alive();
          write(K.base, sent); ses.updateTime = t; saveSes();
          return;
        } catch (e) { alive(); if (!isConflict(e)) throw e; }
      }
      throw new AccountError('ABORTED');
    }

    function sync() {
      if (!enabled || !ses || ses.expired) return Promise.resolve(false);
      if (running) { again = true; return running; }
      clearTimeout(timer); timer = 0;
      set('syncing');
      const g = gen;
      running = syncOnce().then(() => {
        if (g !== gen) return false;
        st.syncedAt = ses.syncedAt = now(); saveSes(); set('ok'); return true;
      }).catch(e => {
        if (g !== gen) return false;
        if (DEAD.includes(e.code) || e.status === 401) { ses.expired = true; saveSes(); set('expired', MSG.EXPIRED); }
        else if (e.code === 'OFFLINE') set('offline');
        else set('error', e.message);
        return false;
      }).then(ok => {
        if (g !== gen) return ok;
        running = null;
        if (again) { again = false; if (ok && g === gen) schedule(); }
        return ok;
      });
      return running;
    }
    function schedule() {
      if (!enabled || !ses || ses.expired || timer) return;
      timer = setTimeout(() => { timer = 0; sync(); }, PUSH_DELAY);
    }
    const dirty = () => !!ses && !same(strip(host.getState()), read(K.base) || {});

    function startSession(r) {
      gen++;
      ses = { uid: r.localId, email: r.email, refreshToken: r.refreshToken, idToken: r.idToken, exp: now() + (+r.expiresIn) * 1000, updateTime: null };
    }
    const email = v => String(v || '').trim();
    function checkForm(mail, pw, isNew) {
      if (!mail) throw new AccountError('MISSING_EMAIL');
      if (!/^\S+@\S+\.\S+$/.test(mail)) throw new AccountError('INVALID_EMAIL');
      if (!pw) throw new AccountError('MISSING_PASSWORD');
      if (isNew && pw.length < 8) throw new AccountError('WEAK_PASSWORD');
    }

    /* Vào tài khoản. keepGuest = true: đưa dữ liệu đang có trên máy vào tài khoản; false: cất riêng cho khách. */
    async function enter(r, keepGuest) {
      if (ses && ses.expired && ses.uid === r.localId) {       // đăng nhập lại đúng người: dữ liệu trên máy vẫn là của họ
        const t = ses.updateTime; startSession(r); ses.updateTime = t; saveSes();
        await sync(); return;
      }
      if (ses) leave();                                          // phiên cũ của người khác: cất dữ liệu của họ trước
      const guest = host.getState();
      const stash = read(K.stash + r.localId);
      const keepLocal = {}; LOCAL_ONLY.forEach(k => { keepLocal[k] = guest[k]; });
      startSession(r);
      if (stash) {
        // Lần trước đăng xuất khi chưa đồng bộ xong
        write(K.guest, guest);
        write(K.base, stash.base); ses.updateTime = stash.base ? stash.updateTime : null; saveSes();
        host.applyState(Object.assign(stash.state, keepLocal));
        if (keepGuest) { const m = merge3(strip(host.defaultState()), strip(host.getState()), strip(guest), 'local'); host.applyState(m); write(K.guest, null); }
        write(K.stash + r.localId, null);
      } else {
        write(K.base, null);
        if (keepGuest) { write(K.guest, null); saveSes(); }
        else { write(K.guest, guest); saveSes(); host.applyState(Object.assign(host.defaultState(), keepLocal)); }
      }
      if (keepGuest) await host.movePhotos(null, r.localId).catch(() => {});
      await sync();
    }

    // Rời tài khoản trên máy này: dữ liệu chưa gửi thì cất lại, trả máy về dữ liệu của khách
    function leave() {
      const cur = host.getState(), base = read(K.base);
      if (!same(strip(cur), base || {})) write(K.stash + ses.uid, { state: strip(cur), base, updateTime: ses.updateTime });
      const keep = {}; LOCAL_ONLY.forEach(k => { keep[k] = cur[k]; });
      gen++; clearTimeout(timer); timer = 0; running = null; again = false;
      ses = null; write(K.session, null); write(K.base, null);
      const guest = read(K.guest); write(K.guest, null);
      host.applyState(Object.assign(host.defaultState(), guest || {}, keep));
      st.syncedAt = null; set('out');
    }

    return {
      enabled, state: st, MSG,
      get user() { return ses ? { uid: ses.uid, email: ses.email } : null; },
      dirty, sync, touch: schedule, rest,
      async signUp(mail, pw, keepGuest) {
        mail = email(mail); checkForm(mail, pw, true);
        const r = await auth('signUp', { email: mail, password: pw, returnSecureToken: true });
        auth('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: r.idToken }).catch(() => {});
        await enter(r, keepGuest);
      },
      async signIn(mail, pw, keepGuest) {
        mail = email(mail); checkForm(mail, pw, false);
        await enter(await auth('signInWithPassword', { email: mail, password: pw, returnSecureToken: true }), keepGuest);
      },
      async resetPassword(mail) {
        mail = email(mail);
        if (!/^\S+@\S+\.\S+$/.test(mail)) throw new AccountError(mail ? 'INVALID_EMAIL' : 'MISSING_EMAIL');
        try { await auth('sendOobCode', { requestType: 'PASSWORD_RESET', email: mail }); }
        catch (e) { if (e.code !== 'EMAIL_NOT_FOUND') throw e; }   // không để lộ email nào đã đăng ký
      },
      async signOut() { if (!ses) return true; const ok = ses.expired ? false : await sync(); leave(); return ok; },
      // Xóa hẳn: nhập lại mật khẩu, xóa dữ liệu trên máy chủ rồi mới xóa tài khoản
      async deleteAccount(pw) {
        if (!pw) throw new AccountError('MISSING_PASSWORD');
        const r = await auth('signInWithPassword', { email: ses.email, password: pw, returnSecureToken: true });
        if (running) await running;                       // để lần gửi dở không tạo lại dữ liệu vừa xóa
        gen++; clearTimeout(timer); timer = 0; running = null; again = false;
        Object.assign(ses, { idToken: r.idToken, refreshToken: r.refreshToken, exp: now() + (+r.expiresIn) * 1000 }); delete ses.expired; saveSes();
        if (host.beforeDelete) await host.beforeDelete();        // rút khỏi nhóm tập trước, để không còn tên nằm lại
        try { await fs('DELETE'); } catch (e) { if (e.status !== 404) throw e; }
        ses.updateTime = null; write(K.base, null); saveSes();
        await auth('delete', { idToken: r.idToken });
        const uid = ses.uid;
        leave(); write(K.stash + uid, null);
        return uid;
      },
    };
  }

  const api = { create, merge3, hasData, strip, canon, encode, decode, AccountError };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Account = api;
})(typeof window !== 'undefined' ? window : globalThis);
