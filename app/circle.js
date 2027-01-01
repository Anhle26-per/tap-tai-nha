/* Nhóm tập cùng bạn bè. Chỉ gửi: tên tự đặt, những ngày đã tập trong 7 ngày gần nhất, cấp của linh thú, lời cổ vũ.
 * Không gửi cân nặng, số đo, ảnh, email hay bài tập. Ai có mã nhóm mới vào được; luật ở firebase/firestore.rules.
 * rest(method, path, query, data): gọi Firestore bằng phiên đăng nhập hiện tại (account.js). */
(function (root) {
  'use strict';
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', LEN = 10, MAX = 20;
  const cleanCode = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const validCode = c => c.length === LEN && [...c].every(x => ABC.includes(x));
  const showCode = c => `${c.slice(0, 5)}-${c.slice(5)}`;
  const cleanName = v => [...String(v || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, MAX).join('');
  const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d);
  const str = v => ({ stringValue: String(v) }), get = (f, k) => (f && f[k] && (f[k].stringValue !== undefined ? f[k].stringValue : f[k].integerValue)) || '';
  function newCode(rand) {
    const u = new Uint8Array(LEN); (rand || (a => root.crypto.getRandomValues(a)))(u);
    return [...u].map(x => ABC[x % ABC.length]).join('');            // 256 chia hết cho 32 nên không lệch
  }
  // cheers: { uid: ngày } các bạn mình cổ vũ
  const pack = (c, now) => ({ fields: {
    name: str(cleanName(c.name) || 'Bạn tập'), days: str([...new Set(c.days || [])].filter(isDay).sort().slice(-7).join(',')), level: { integerValue: String(Math.max(1, Math.min(999, Math.round(c.level) || 1))) },
    cheers: str(Object.entries(c.cheers || {}).filter(([u, d]) => /^[\w-]{1,128}$/.test(u) && isDay(d)).slice(0, 20).map(x => x.join(':')).join(',')), at: { timestampValue: new Date(now).toISOString() },
  } });
  function unpack(doc) {
    const f = doc.fields || {}, cheers = {};
    String(get(f, 'cheers')).split(',').forEach(x => { const i = x.lastIndexOf(':'); if (i > 0 && isDay(x.slice(i + 1))) cheers[x.slice(0, i)] = x.slice(i + 1); });
    return { uid: String(doc.name || '').split('/').pop(), name: cleanName(get(f, 'name')) || 'Bạn tập', days: String(get(f, 'days')).split(',').filter(isDay), level: +get(f, 'level') || 1, cheers };
  }
  function create(env) {
    const now = env.now || (() => Date.now()), mine = code => `circles/${code}/members/${env.uid()}`;
    const publish = (code, card) => env.rest('PATCH', mine(code), '', pack(card, now()));
    return {
      publish,
      async make(card) {
        const code = newCode(env.rand);
        await env.rest('PATCH', `circles/${code}`, 'currentDocument.exists=false', { fields: { at: { timestampValue: new Date(now()).toISOString() } } });
        await publish(code, card); return code;
      },
      async join(raw, card) {
        const code = cleanCode(raw), no = m => Object.assign(new Error(m), { user: true });
        if (!validCode(code)) throw no('Mã nhóm có 10 chữ và số. Kiểm tra lại giúp mình.');
        try { await env.rest('GET', `circles/${code}`); } catch (e) { throw e.status === 404 ? no('Không có nhóm nào với mã này.') : e; }
        await publish(code, card); return code;
      },
      async list(code) { const r = await env.rest('GET', `circles/${code}/members`, 'pageSize=30'); return ((r && r.documents) || []).map(unpack); },
      async leave(code) { try { await env.rest('DELETE', mine(code)); } catch (e) { if (e.status !== 404) throw e; } },
    };
  }
  const API = { create, cleanCode, validCode, showCode, cleanName, newCode, pack, unpack, MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CIRCLE = API;
})(typeof window !== 'undefined' ? window : globalThis);
