/* Firebase giả để kiểm thử phần tài khoản, chỉ đủ các lệnh app dùng.
 * Trong test: const fb = require('./fake_firebase').create(); fb.fetch(url, opt)
 * Chạy thành máy chủ: node tools/fake_firebase.js 9700
 */
function create() {
  const users = {}, docs = {}, tokens = {}, mails = [], log = [];
  let n = 0, tick = 0;
  const fb = { circles: {}, users, docs, mails, log, offline: false, beforePatch: null };
  const bad = (status, error) => ({ status, body: { error } });
  const issue = uid => { const id = `id-${uid}-${++n}`, rf = `rf-${uid}-${n}`; tokens[id] = uid; tokens[rf] = uid; return { idToken: id, refreshToken: rf, expiresIn: '3600' }; };
  fb.revoke = uid => Object.keys(tokens).forEach(k => { if (tokens[k] === uid) delete tokens[k]; });
  fb.handle = (method, url, headers, body) => {
    const u = new URL(url), h = {}; Object.keys(headers || {}).forEach(k => { h[k.toLowerCase()] = headers[k]; });
    log.push(`${method} ${u.pathname.split('/').pop()}${u.searchParams.has('mask.fieldPaths') && method === 'GET' ? ' mask' : ''}`);
    const acc = u.pathname.match(/accounts:(\w+)$/);
    if (acc) {
      const d = JSON.parse(body), by = users[String(d.email || '').toLowerCase()];
      const E = m => bad(400, { code: 400, message: m });
      if (acc[1] === 'signUp') {
        if (by) return E('EMAIL_EXISTS');
        if (d.password.length < 6) return E('WEAK_PASSWORD : Password should be at least 6 characters');
        const uid = `u${++n}`; users[d.email.toLowerCase()] = { uid, email: d.email.toLowerCase(), password: d.password };
        return { status: 200, body: Object.assign({ localId: uid, email: d.email.toLowerCase() }, issue(uid)) };
      }
      if (acc[1] === 'signInWithPassword') return !by || by.password !== d.password ? E('INVALID_LOGIN_CREDENTIALS') : { status: 200, body: Object.assign({ localId: by.uid, email: by.email }, issue(by.uid)) };
      if (acc[1] === 'sendOobCode') { mails.push(d.requestType); return { status: 200, body: {} }; }
      if (acc[1] === 'delete') {
        const uid = tokens[d.idToken]; if (!uid) return E('INVALID_ID_TOKEN');
        Object.keys(users).forEach(k => { if (users[k].uid === uid) delete users[k]; }); fb.revoke(uid);
        return { status: 200, body: {} };
      }
    }
    if (/\/token$/.test(u.pathname)) {
      const uid = tokens[new URLSearchParams(body).get('refresh_token')];
      if (!uid) return bad(400, { code: 400, message: 'TOKEN_EXPIRED' });
      const t = issue(uid); return { status: 200, body: { id_token: t.idToken, refresh_token: t.refreshToken, expires_in: '3600' } };
    }
    // Nhóm tập: theo đúng firebase/firestore.rules
    const c = u.pathname.match(/\/documents\/circles\/([^/]+)(\/members(?:\/([^/]+))?)?$/);
    if (c) {
      const uid = tokens[(h.authorization || '').replace('Bearer ', '')], F = (s, st) => bad(s, { code: s, status: st, message: st }), C = fb.circles, [, code, mem, who] = c;
      const inside = C[code] && C[code].members[uid], doc = (k, f) => ({ name: `projects/x/databases/(default)/documents/circles/${code}/members/${k}`, fields: f });
      if (!uid) return F(401, 'UNAUTHENTICATED');
      if (!mem) {
        if (method === 'GET') return C[code] ? { status: 200, body: {} } : F(404, 'NOT_FOUND');
        if (method !== 'PATCH' || C[code] || !/^[A-HJ-NP-Z2-9]{10}$/.test(code)) return F(403, 'PERMISSION_DENIED');
        C[code] = { members: {} }; return { status: 200, body: {} };
      }
      if (method === 'GET') { if (!inside) return F(403, 'PERMISSION_DENIED'); return { status: 200, body: who ? doc(who, C[code].members[who]) : { documents: Object.entries(C[code].members).map(x => doc(...x)) } }; }
      if (who !== uid) return F(403, 'PERMISSION_DENIED');
      if (method === 'DELETE') { if (C[code]) delete C[code].members[uid]; return { status: 200, body: {} }; }
      const f = JSON.parse(body).fields;
      if (!C[code] || Object.keys(f).sort().join() !== 'at,cheers,days,level,name' || !f.name.stringValue || f.name.stringValue.length > 40 || f.days.stringValue.length > 80 || f.cheers.stringValue.length > 3000) return F(403, 'PERMISSION_DENIED');
      C[code].members[uid] = f; return { status: 200, body: doc(uid, f) };
    }
    const m = u.pathname.match(/\/documents\/users\/([^/]+)$/);
    if (m) {
      const uid = tokens[(h.authorization || '').replace('Bearer ', '')], F = (s, st) => bad(s, { code: s, status: st, message: st });
      if (!uid) return F(401, 'UNAUTHENTICATED');
      if (uid !== m[1]) return F(403, 'PERMISSION_DENIED');
      if (method === 'DELETE') { delete docs[uid]; return { status: 200, body: {} }; }
      const masked = d => (u.searchParams.has('mask.fieldPaths') ? { updateTime: d.updateTime, fields: { savedAt: d.fields.savedAt } } : d);
      if (method === 'GET') return docs[uid] ? { status: 200, body: masked(docs[uid]) } : F(404, 'NOT_FOUND');
      if (method === 'PATCH') {
        if (fb.beforePatch) { const f = fb.beforePatch; fb.beforePatch = null; f(uid); }
        const want = u.searchParams.get('currentDocument.updateTime'), f = JSON.parse(body).fields;
        if (want) { if (!docs[uid]) return F(404, 'NOT_FOUND'); if (docs[uid].updateTime !== want) return F(400, 'FAILED_PRECONDITION'); }
        else if (u.searchParams.get('currentDocument.exists') === 'false' && docs[uid]) return F(409, 'ALREADY_EXISTS');
        if (Object.keys(f).sort().join() !== 'data,enc,savedAt,v' || f.data.stringValue.length >= 1000000) return F(403, 'PERMISSION_DENIED');
        docs[uid] = { updateTime: `2027-01-01T00:00:00.${String(++tick).padStart(6, '0')}Z`, fields: f };
        return { status: 200, body: masked(docs[uid]) };
      }
    }
    return bad(404, { code: 404, message: 'NOT_FOUND', status: 'NOT_FOUND' });
  };
  fb.fetch = async (url, o = {}) => {
    await null;
    if (fb.offline) throw new TypeError('Failed to fetch');
    const r = fb.handle(o.method || 'GET', url, o.headers, o.body);
    return { ok: r.status < 300, status: r.status, json: async () => JSON.parse(JSON.stringify(r.body)) };
  };
  return fb;
}
module.exports = { create };
if (require.main === module) {
  const fb = create();
  require('http').createServer((q, s) => {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE' };
    if (q.method === 'OPTIONS') { s.writeHead(204, cors); return s.end(); }
    let b = ''; q.on('data', c => { b += c; }); q.on('end', () => {
      const r = fb.handle(q.method, `http://x${q.url}`, q.headers, b);
      s.writeHead(r.status, Object.assign({ 'Content-Type': 'application/json' }, cors)); s.end(JSON.stringify(r.body));
    });
  }).listen(+process.argv[2] || 9700, '127.0.0.1');
}
