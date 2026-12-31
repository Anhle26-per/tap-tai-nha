/* Huấn luyện viên giọng nói: đọc bằng giọng tiếng Việt có sẵn trên máy (Web Speech API), không cần mạng, không thư viện.
 * Gồm 3 phần: bộ đọc (một câu một lúc, có mức ưu tiên), lời nói, và các kịch bản cho từng đồng hồ.
 * Lời riêng từng động tác nằm ở coach_data.js; thiếu thì dùng `cue`, `mistakes` sẵn có và câu chung dưới đây.
 *
 * Những điều phải né (chi tiết: bugs.webkit.org 238189, 321436; readium.org/speech/docs/WebSpeech.html):
 *   - Safari: câu đọc ngay sau cancel() có thể không báo bắt đầu/kết thúc, nên phải chờ một nhịp và tự hỏi `speaking`.
 *   - iPhone chỉ cho nói lần đầu ngay trong thao tác chạm, nên câu đầu luôn được gọi thẳng, không hẹn giờ.
 *   - Chrome cắt câu dài khoảng 15 giây, nên bài hướng dẫn được tách thành từng câu ngắn.
 */
(root => {
  'use strict';

  const PRI = { CHEER: 0, TIP: 1, CUE: 2, COUNT: 3 };
  const TTL = [1, 6000, 5000, 600];                 // chờ lâu hơn mức này thì câu đã lỡ, bỏ luôn
  const CUT_GAP = 110;                              // nghỉ giữa cancel() và câu mới (ms)
  const VOICE_KEY = 'tlt_coach_voice_v1';           // giọng đã chọn, riêng từng máy
  const LEVELS = ['low', 'mid', 'high'];
  const RATES = { slow: .9, normal: 1, fast: 1.15 };
  const PACES = ['slow', 'mid', 'fast'];
  const REP_MS = { reps: [5200, 4000, 3000], both: [6000, 4600, 3400], loop: [2400, 1700, 1200], loopBoth: [3200, 2400, 1800] };

  // ===================== Lời dự phòng =====================
  const LINES = {
    ready: ['Chuẩn bị nhé.', 'Vào tư thế nào.'],
    go: ['Bắt đầu!', 'Vào hiệp!'],
    half: ['Được nửa hiệp rồi.', 'Nửa hiệp rồi, giữ nhịp này.'],
    last3: ['Còn ba lần, giữ dáng đẹp.', 'Ba lần nữa thôi.'],
    lastRep: ['Lần cuối.', 'Một lần nữa thôi.'],
    setDone: ['Xong hiệp. Nghỉ thôi.', 'Tốt lắm. Nghỉ nhé.'],
    rest: ['Nghỉ {secs} giây.', 'Nghỉ {secs} giây, thở đều.'],
    rest10: ['Còn mười giây, chuẩn bị.'],
    nextSet: ['Vào hiệp {set}!', 'Hiệp {set}, bắt đầu!'],
    swap: ['Đổi bên.'],
    loopStart: ['Bắt đầu!', 'Vào nào!'],
    loopHalf: ['Nửa chặng rồi.', 'Được nửa rồi, giữ nhịp.'],
    loop10: ['Còn mười giây.', 'Mười giây nữa thôi.'],
    workoutDone: ['Xong buổi tập rồi. Hôm nay bạn làm tốt lắm.', 'Hoàn thành buổi tập. Uống nước và nghỉ ngơi nhé.'],
    yogaStart: ['Bắt đầu nhẹ nhàng nhé. Thả lỏng vai và thở đều.'],
    yogaSwap: ['Từ từ đổi bên.', 'Mình làm bên còn lại.'],
    yogaEnd: ['Buổi tập kết thúc. Nằm nghỉ thêm một chút rồi hãy dậy.'],
  };
  const PLAIN = { rest: 'Nghỉ {secs} giây.', go: 'Vào hiệp!', loopStart: 'Bắt đầu!', loopHalf: 'Nửa chặng.', loop10: 'Còn mười giây.', rest10: 'Còn mười giây.', setDone: 'Xong hiệp.', swap: 'Đổi bên.', ready: 'Chuẩn bị.', workoutDone: 'Xong buổi tập.', yogaSwap: 'Đổi bên.', yogaEnd: 'Hết buổi.', yogaStart: 'Bắt đầu.' };
  const KEEP_GOING = ['Đều lắm, giữ nhịp này.', 'Tốt, thở đều nhé.', 'Vững rồi, giữ dáng đẹp.'];
  // Dành cho người mới hoặc bài đụng chỗ đang đau: không giục
  const GENTLE = ['Giữ dáng đẹp là được.', 'Mệt thì dừng sớm cũng tốt.', 'Làm vừa sức thôi nhé.'];
  const OPEN_REPS = ['Còn giữ được dáng thì làm tiếp.', 'Thấy sắp hết sức thì dừng nhé.'];
  const CALM = { go: 'Giữ nhẹ, thở đều.', half: 'Được nửa thời gian rồi.' };

  // Hai nhịp theo thứ tự thật của động tác (nhịp đầu là nhịp rời tư thế bắt đầu), dùng khi chưa có lời riêng
  const WORDS = [
    [/đẩy ngực máy/i, 'Đẩy', 'Về'], [/ép ngực/i, 'Ép', 'Mở'], [/đẩy vai|thruster/i, 'Đẩy', 'Hạ'], [/pike/i, 'Hạ', 'Đẩy'], [/chống đẩy/i, 'Hạ', 'Đẩy'],
    [/pullover|duỗi tay sau|duỗi cáp/i, 'Hạ', 'Duỗi'], [/kickback|đẩy cáp/i, 'Duỗi', 'Về'], [/cuốn đùi/i, 'Cuốn', 'Thả'], [/đá đùi/i, 'Duỗi', 'Hạ'], [/đạp đùi/i, 'Hạ', 'Đạp'],
    [/nhón/i, 'Nhón', 'Hạ'], [/xà âm/i, 'Hạ', 'Lên'], [/đá /i, 'Đá', 'Về'], [/dạng hông|mở hông|tách dây|bay vai/i, 'Mở', 'Về'], [/bước lên/i, 'Lên', 'Xuống'],
    [/chặt củi/i, 'Xoay', 'Về'], [/pallof/i, 'Đẩy', 'Về'], [/lăn bụng/i, 'Lăn ra', 'Về'], [/swing/i, 'Gập', 'Vung'], [/nâng/i, 'Nâng', 'Hạ'],
  ];
  const BY_PATTERN = {
    horizontal_push: ['Hạ', 'Đẩy'], vertical_push: ['Đẩy', 'Hạ'], horizontal_pull: ['Kéo', 'Thả'], vertical_pull: ['Kéo', 'Thả'], squat: ['Xuống', 'Lên'], lunge: ['Xuống', 'Lên'],
    hinge: ['Gập', 'Đứng lên'], glute_bridge: ['Nâng', 'Hạ'], biceps: ['Cuốn', 'Hạ'], triceps: ['Hạ', 'Duỗi'], core_flex: ['Cuộn', 'Hạ'], back_ext: ['Nâng', 'Hạ'],
  };
  const LOOPS = /luân phiên|đạp xe|russian|leo núi|chạm vai|chạy|bật nhảy|bước (nâng|chân)|đi (ngang|bộ)/i;
  const BOTH = /dead bug|bird dog|russian|renegade|chạm vai|luân phiên|đạp xe trên|leo núi|lunge đi bộ/i;      // trái phải xen kẽ: một lần đếm là đủ hai bên

  // ===================== Chữ thành lời =====================
  const ONES = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  function num(n) {
    n = Math.round(n);
    if (!(n >= 0) || n > 199) return String(n);
    if (n >= 100) return `một trăm${n % 100 ? ` ${n % 100 < 10 ? `lẻ ${ONES[n % 100]}` : num(n % 100)}` : ''}`;
    if (n < 10) return ONES[n];
    const t = Math.floor(n / 10), o = n % 10;
    return `${t === 1 ? 'mười' : `${ONES[t]} mươi`}${o ? ` ${o === 5 ? 'lăm' : (o === 1 && t > 1 ? 'mốt' : ONES[o])}` : ''}`;
  }
  const secsText = s => (s < 100 ? `${num(s)} giây` : `${num(Math.floor(s / 60))} phút${s % 60 ? ` ${num(s % 60)} giây` : ''}`);
  const plainName = n => String(n || '').replace(/\s*(·\s*Bên (trái|phải)|\(bên (trái|phải)\))$/, '');
  // Từ tiếng Anh hay gặp: đổi sang cách nói Việt để giọng máy không đọc vấp. Cụm dài đứng trước. Chữ trên màn hình giữ nguyên.
  const SAY = [
    ['bulgarian split squat', 'xì quát gác chân sau'], ['split squat', 'xì quát chân trước chân sau'], ['goblet squat', 'xì quát ôm tạ trước ngực'], ['sumo squat', 'xì quát dang rộng chân'], ['squat', 'xì quát'],
    ['rdl', 'gập hông'], ['deadlift', 'đét líp'], ['floor press', 'đẩy ngực nằm sàn'], ['hip thrust', 'đẩy hông'], ['hollow hold', 'giữ dáng con thuyền'], ['dead bug', 'con bọ nằm ngửa'], ['bird dog', 'duỗi tay chân đối diện'],
    ['russian twist', 'xoay người hai bên'], ['reverse crunch', 'cuộn bụng ngược'], ['crunch', 'gập bụng'], ['renegade row', 'chống tay chèo tạ'], ['thruster', 'xì quát đẩy vai'], ['swing', 'vung'],
    ['kickback tay sau', 'duỗi tay ra sau'], ['kickback', 'duỗi tay ra sau'], ['pullover', 'đưa tạ qua đầu'], ['superman', 'siêu nhân'], ['lunge', 'chùng chân'], ['plank', 'pờ lăng'], ['burpee', 'bơ pi'],
    ['pike', 'chữ V ngược'], ['arnold', 'xoay vòng'], ['smith', 'thanh trượt'], ['circuit', 'chuỗi bài'], ['elip', 'ê líp'],
  ].map(([en, vi]) => [new RegExp(`(^|[^a-zà-ỹ])${en}(?![a-zà-ỹ])`, 'gi'), `$1${vi}`]);
  const viWords = t => SAY.reduce((x, [re, vi]) => x.replace(re, vi), t);
  const spokenName = n => viWords(plainName(n).replace(/\s*\([^)]*\)/g, '').replace(/–/g, ', '));
  // Bỏ ký hiệu và biểu tượng để giọng máy không đọc vấp
  const clean = t => viWords(String(t || ''))
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/(\d)\s*[–-]\s*(\d)/g, '$1 đến $2').replace(/(\d)\s*°/g, '$1 độ').replace(/(\d)\s*s(?![a-zà-ỹ])/gi, '$1 giây').replace(/(\d)\s*kg/gi, '$1 ki lô')
    .replace(/\/bên/g, ' mỗi bên').replace(/\s*[→·;:]\s*/g, ', ').replace(/\s*[()]\s*/g, ', ').replace(/×/g, ' nhân ')
    .replace(/,\s*(?=[,.!?]|$)/g, '').replace(/\s+/g, ' ').trim();
  const words = t => t.split(/\s+/).filter(Boolean).length;
  const sentences = t => clean(t).replace(/([.!?])\s+/g, '$1\n').split('\n').map(s => s.trim()).filter(Boolean);

  /* host: { prefs() -> S.coach, info(name) -> {slug, cue, mistakes, pattern, bodyweight, gentle}, pose(name), data, onChange() }
     env (để kiểm thử): { synth, Utterance, now, setTimeout, clearTimeout, setInterval, clearInterval, storage, random } */
  function create(host, env) {
    const E = env || {};
    const synth = 'synth' in E ? E.synth : (root.speechSynthesis || null);
    const Utter = E.Utterance || root.SpeechSynthesisUtterance;
    const now = E.now || (() => Date.now());
    const later = E.setTimeout || ((f, ms) => root.setTimeout(f, ms)), cancelLater = E.clearTimeout || (t => root.clearTimeout(t));
    const every = E.setInterval || ((f, ms) => root.setInterval(f, ms)), stopEvery = E.clearInterval || (t => root.clearInterval(t));
    const store = 'storage' in E ? E.storage : (() => { try { return root.localStorage; } catch (e) { return null; } })();
    const rnd = E.random || Math.random;
    const DATA = Object.assign({ moves: {}, poses: {}, lines: {} }, host.data || {});
    const changed = () => { if (host.onChange) host.onChange(); };
    const prefs = () => Object.assign({ on: true, level: 'mid', rate: 'normal', pace: 'mid' }, host.prefs ? host.prefs() : {});
    const level = () => Math.max(0, LEVELS.indexOf(prefs().level));

    // ===================== Giọng đọc =====================
    let booted = false, voices = [], voice = null, hidden = false, unlocked = false, fails = 0;
    const saved = () => { try { return store && store.getItem(VOICE_KEY); } catch (e) { return null; } };
    const score = v => (v.localService ? 50 : 0) + (/premium|cao cấp/i.test(v.name) ? 40 : 0) + (/enhanced|nâng cao/i.test(v.name) ? 30 : 0) + (/natural|neural/i.test(v.name) ? 30 : 0) + (v.default ? 1 : 0);
    function loadVoices() {
      if (!synth || !synth.getVoices) return;
      const seen = {}, before = voices.map(v => v.voiceURI).join('|');
      voices = [...(synth.getVoices() || [])].filter(v => /^vi([-_]|$)/i.test(v.lang || '') && !seen[v.voiceURI] && (seen[v.voiceURI] = 1)).sort((a, b) => score(b) - score(a));
      const uri = saved();
      voice = voices.find(v => v.voiceURI === uri) || voices[0] || null;
      if (booted && before !== voices.map(v => v.voiceURI).join('|')) changed();
    }
    if (synth) {
      loadVoices(); booted = true;
      if (synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices); else synth.onvoiceschanged = loadVoices;
      // Safari có lúc không báo voiceschanged: hỏi lại vài lần trong 5 giây đầu
      let left = 10;
      const poll = () => { if (!voices.length && left-- > 0) { loadVoices(); later(poll, 500); } };
      later(poll, 300);
    }
    const voiceLabel = (v, i) => {
      const n = String(v.name || '').replace(/^Microsoft\s+/i, '').replace(/\s*Online\s*\(Natural\)/i, '').replace(/\s+-\s+.*$/, '').trim();
      return !n || /^vi[-_]|việt|vietnam/i.test(n) ? `Giọng ${i + 1}` : n;
    };
    function setVoice(uri) {
      hush();
      try { if (store) store.setItem(VOICE_KEY, uri); } catch (e) { /* bỏ qua */ }
      loadVoices();
    }

    // ===================== Bộ đọc: mỗi lúc chỉ một câu =====================
    // cur: câu đang đọc; q: câu đang chờ; gap: đang nghỉ sau khi ngắt câu trước
    let cur = null, q = [], gap = 0, watch = 0, perWord = 260, reading = null;
    const works = () => !!(synth && Utter && voice && !hidden && unlocked && fails < 2);
    const active = () => prefs().on && works();
    const busy = () => !!(cur || q.length || gap);
    const rateOf = o => RATES[prefs().rate] * (o.calm ? .88 : 1) * (o.pri === PRI.COUNT ? 1.08 : 1) || 1;
    const stops = t => (t.match(/[,.!?](?=\s)/g) || []).length * 200;      // giọng máy ngắt khá lâu ở dấu câu
    const est = (t, o = {}) => 260 + (words(t) * perWord + stops(t)) / rateOf(o);

    function finishItem(it, real) {
      if (cur !== it) return;
      const n = words(it.text);
      if (real && it.at && n >= 4) perWord = Math.max(150, Math.min(420, perWord * .7 + .3 * (((now() - it.at - 200) * rateOf(it) - stops(it.text)) / n)));
      cur = null; stopEvery(watch); watch = 0;
      if (reading && it.read && !q.some(x => x.read)) endReading();
      pump();
    }
    function endReading() { if (reading) { reading = null; changed(); } }
    function cut() {
      if (!cur) return;
      cur = null; stopEvery(watch); watch = 0;
      synth.cancel();
      cancelLater(gap);
      gap = later(() => { gap = 0; pump(); }, CUT_GAP);
    }
    function pump() {
      if (cur || gap) return;
      if (!works()) q = [];
      let it;
      while ((it = q.shift())) if (it.until >= now()) break;
      if (!it) { endReading(); return; }
      const u = new Utter(it.text);
      u.lang = 'vi-VN'; u.voice = voice; u.rate = rateOf(it); u.pitch = it.calm ? .95 : 1; u.volume = 1;
      it.u = u; it.asked = now(); it.quiet = 0;
      const started = () => { if (cur === it && !it.at) { it.at = now(); fails = 0; } };
      u.onstart = started;
      u.onend = () => finishItem(it, true);
      u.onerror = () => finishItem(it, false);
      cur = it;
      synth.speak(u);
      // Phòng khi máy quên báo bắt đầu hoặc kết thúc
      watch = every(() => {
        if (cur !== it) return;
        const t = now();
        if (synth.speaking && !synth.pending) started();
        if (!it.at) { if (t - it.asked > 3500) { fails++; synth.cancel(); finishItem(it, false); if (fails >= 2) changed(); } return; }
        it.quiet = synth.speaking || synth.pending ? 0 : it.quiet + 1;
        if (it.quiet >= 3) finishItem(it, false);
        else if (t - it.at > est(it.text, it) * 2.5 + 4000) { synth.cancel(); finishItem(it, false); }
      }, 120);
    }
    // Trả true nếu câu được nhận. fit: số ms còn trống, không đủ thì thôi. cut: ngắt cả câu cùng mức.
    function say(text, o = {}) {
      const opt = Object.assign({ pri: PRI.CUE }, o);
      if (!active()) return false;
      const list = [].concat(text).map(clean).map(t => (opt.calm ? t.replace(/!/g, '.') : t)).filter(Boolean);
      if (!list.length) return false;
      if (opt.fit !== undefined && list.reduce((s, t) => s + est(t, opt), 0) > opt.fit) return false;
      if (opt.pri === PRI.CHEER && busy()) return false;
      if (opt.pri >= PRI.CUE || opt.cut) q = opt.cut || opt.pri === PRI.COUNT ? [] : q.filter(x => x.pri >= opt.pri);
      if (cur && (opt.cut || cur.pri < opt.pri || opt.pri === PRI.COUNT)) cut();
      if (reading && !opt.read && !q.some(x => x.read) && !(cur && cur.read)) endReading();
      const until = now() + (opt.ttl || TTL[opt.pri]);
      let wait = 0;
      list.forEach(t => { q.push({ text: t, pri: opt.pri, until: until + wait, scope: opt.scope || '', calm: opt.calm, read: opt.read }); wait += est(t, opt) * 1.6; });
      pump();
      return true;
    }
    // Im ngay. Có scope thì chỉ im phần đó, để đóng một hộp không làm câm đồng hồ đang chạy.
    function hush(scope) {
      if (scope) {
        q = q.filter(x => x.scope !== scope);
        if (cur && cur.scope === scope) cut();
        if (reading && scope === 'read') endReading();
        return;
      }
      q = []; cut();
      if (synth && (synth.speaking || synth.pending)) synth.cancel();
      endReading();
    }
    // Gọi trong thao tác chạm của người dùng; cũng cho giọng từng bị lỗi một cơ hội mới
    function unlock() { unlocked = true; fails = 0; if (!voices.length) loadVoices(); }
    function setHidden(h) { hidden = h; if (h) { hush(); if (guiding) guiding.stop('hidden'); } }

    // ===================== Lấy lời =====================
    const last = {};
    const fill = (t, v) => { let miss = false; const out = String(t).replace(/\{(\w+)\}/g, (_, k) => { if (v[k] === undefined || v[k] === null || v[k] === '') { miss = true; return ''; } return typeof v[k] === 'number' ? num(v[k]) : v[k]; }); return miss ? null : out; };
    const choose = (key, list) => { if (!list.length) return ''; let i = Math.floor(rnd() * list.length); if (list.length > 1 && list[i] === last[key]) i = (i + 1) % list.length; last[key] = list[i]; return list[i]; };
    // Lời theo tình huống. Mức Ít dùng câu trơn. Câu cần chỗ thay mà thiếu dữ liệu thì bỏ.
  // o: bodyweight bỏ câu nhắc tới tạ, hold bỏ câu nói về nhịp, more (còn bên kia) bỏ câu báo sắp nghỉ
    function line(key, vars = {}, o = {}) {
      if (level() === 0 && PLAIN[key]) return fill(PLAIN[key], vars) || '';
      const ok = list => (Array.isArray(list) ? list : []).map(t => fill(t, vars)).filter(t => t && !(o.bodyweight && /(^|\s)tạ([\s.,!]|$)/i.test(t)) && !(o.hold && /nhịp(?! thở)|khởi động|đi tiếp/i.test(t)) && !(o.more && /nghỉ|phào|cuối cùng/i.test(t)));
      const own = ok(DATA.lines[key]);
      return choose(key, own.length ? own : ok(LINES[key]));
    }
    const withName = (t, name) => (t.includes(name) ? t : `${t} ${name}.`);
    const infoOf = name => (host.info && host.info(plainName(name))) || {};
    // Lời của một động tác: lời riêng nếu có, không thì rút từ cue và mistakes
    function move(name) {
      const base = plainName(name), info = infoOf(base), own = DATA.moves[info.slug] || {};
      const st = sentences(info.cue);
      const pair = (WORDS.find(([re]) => re.test(base)) || []).slice(1);
      const w = own.down || own.up ? [own.down, own.up] : (pair.length ? pair : (BY_PATTERN[info.pattern] || ['', '']));
      const cues = (own.cues || []).filter(Boolean);
      return {
        name: spokenName(base), base, info,
        kind: own.kind || (LOOPS.test(base) || (info.pattern === 'conditioning' && !w[0]) ? 'loop' : 'reps'),
        setup: own.setup || st[0] || '',
        cues: cues.length ? cues : st.slice(1).join(' ').split(/[.!?]|, rồi |, (?=không )/).map(s => s.trim()).filter(s => words(s) >= 3 && words(s) <= 12 && !/đổi (bên|chân|tay)/i.test(s)),
        fix: own.fix || info.mistakes || '', breath: own.breath || 'Thở đều, đừng nín hơi.',
        down: w[0] || '', up: w[1] || '',
      };
    }
    // cue: lời đã chỉnh cho người đang tập (chỗ đau, dụng cụ); khác lời gốc thì phải theo lời đã chỉnh
    function pose(name, cue) {
      const info = (host.pose && host.pose(name)) || {}, fit = cue && cue !== info.cue;
      const own = fit ? {} : DATA.poses[info.slug] || {}, st = sentences(cue || info.cue);
      return { setup: own.setup || st[0] || '', cues: (own.cues || []).length ? own.cues : st.slice(1), breath: own.breath || info.breath_cue || 'Hít vào sâu, thở ra chậm.', exit: own.exit || 'Thở ra, từ từ rời tư thế.', info };
    }

    // ===================== (a) Nghỉ giữa hiệp =====================
    // o: { secs, name, set, sets, reps } hiệp kế tiếp; hoặc { next } bài kế tiếp; hoặc { note } câu khác. first: câu nói trước tiên
    let rest = null;
    function restStart(o) {
      rest = { o, t10: o.secs > 16, n: 4, go: false };
      const m = o.name ? move(o.name) : null, lv = level();
      const time = `Nghỉ ${secsText(o.secs)}.`, next = o.next ? spokenName(o.next) : '';
      const how = o.secs < 100 || lv ? line('rest', { secs: o.secs < 100 ? o.secs : undefined, name: next || undefined }) : '';
      // Lúc nào cũng nói rõ nghỉ bao lâu và sắp tập gì
      const list = [o.first].concat(how.includes(num(o.secs)) ? [how] : (o.secs >= 45 && lv ? [time, how] : [time])).filter(Boolean);
      if (o.note) list.push(o.note);
      else if (next && !list.some(t => t.includes(next))) list.push(`Tiếp theo: ${next}.`);
      else if (m) list.push(lv ? `Tiếp theo: hiệp ${num(o.set)} trên ${num(o.sets)}, ${m.name}.` : `Tiếp theo: hiệp ${num(o.set)}, ${m.name}.`);
      const tips = m && lv ? [choose('tip' + m.name, m.cues.length ? m.cues : [m.fix].filter(Boolean))] : [];
      if (m && lv === 2 && o.secs >= 45) tips.push(m.fix);
      const room = (o.secs - 11) * 1000, scope = 'rest';
      const ok = say(list.filter(Boolean), { scope, cut: true });
      let used = list.reduce((s, t) => s + est(clean(t)), 0);
      tips.filter(Boolean).forEach(t => { if (used + est(clean(t)) < room) { used += est(clean(t)); say(t, { pri: PRI.TIP, scope, ttl: 20000 }); } });
      return ok;
    }
    const restVars = () => { const o = rest.o; return { name: o.name || o.next ? spokenName(o.name || o.next) : undefined, set: o.set, sets: o.sets, reps: o.reps || undefined }; };
    function restAdd() { if (rest) { rest.t10 = true; rest.n = 4; rest.go = false; hush('rest'); } }
    function restTick(left) {
      if (!rest) return;
      const c = Math.ceil(left);
      if (left <= 0) { if (!rest.go) { rest.go = true; if (left > -1.5) say(rest.o.set && level() ? line('nextSet', restVars()) : line('go'), { scope: 'rest', cut: true }); } return; }
      if (rest.t10 && c <= 10) { rest.t10 = false; if (c > 7) say(line('rest10', restVars()), { scope: 'rest', cut: true, fit: (left - 3) * 1000 }); }
      if (c <= 3 && c < rest.n) { rest.n = c; say(num(c), { pri: PRI.COUNT, scope: 'rest' }); }
    }

    // ===================== (b) Nhịp 3-2-1 =====================
    // Mỗi lần 6 giây: hạ 3, giữ 2, lên 1. sec âm là đang chuẩn bị.
    let tempo = null;
    const slowSecond = m => !!m.down && !/^(hạ|xuống|gập|ngồi|lùi|bước|lăn|chạm)/i.test(m.down);      // nhịp gắng sức đi trước, nhịp hạ nằm sau (cuốn tay, kéo xà)
    function tempoStart(o) {
      const m = move(o.name || '');
      const flip = slowSecond(m), low = (flip ? m.up : m.down) || 'Hạ', high = (flip ? m.down : m.up) || 'Đẩy';
      tempo = { reps: o.reps || 0, m, low, high, off: flip ? 5 : 0, n: 0, done: false };
      return { low, high, off: tempo.off };
    }
    function tempoTick(sec) {
      if (!tempo) return;
      const t = tempo, lv = level(), scope = 'tempo', s = ((sec + t.off) % 6 + 6) % 6;
      if (sec < 0) { say(num(-sec), { pri: PRI.COUNT, scope }); return; }
      if (sec > 0 && s === 0) t.n++;
      const left = t.reps - t.n;                                        // còn mấy lần, tính cả lần đang làm
      if (s === 0) {
        const over = t.reps && left === 0;
        const cmd = lv ? `${/chậm/i.test(t.low) ? t.low : `${t.low} chậm`}${t.n === 1 ? ', hít vào' : ''}` : '';
        if (over && !t.done) { t.done = true; say(`${num(t.n)}. Đủ rồi. Còn sức thì làm tiếp, không thì nghỉ.`, { scope, cut: true }); return; }
        const text = [t.n ? num(t.n) : '', cmd].filter(Boolean).join('. ');
        if (text) say(text, { pri: PRI.COUNT, scope });
      } else if (s === 3 && lv) {
        const near = t.reps >= 6 && left <= 3 && left >= 1;
        const cheer = near ? (left === 1 ? line('lastRep', {}, t.m.info) : (left === 3 ? line('last3', {}, t.m.info) : '')) : '';
        if (!(cheer && say(soft(cheer, t.m), { scope, fit: 1900 }))) say('Giữ', { scope });
      } else if (s === 5 && lv) say(`${t.high}${t.n === 1 ? ', thở ra' : ''}`, { pri: PRI.COUNT, scope });
    }
    const soft = (t, m) => (m.info.gentle ? choose('gentle', GENTLE) : t);

    // ===================== (c)(d) Đồng hồ chuỗi =====================
    // o: { yoga, calm, next } gọi mỗi khi vào một bước; seqTick gọi đều đều với số giây còn lại
    let seq = null;
    const seqStart = o => { seq = Object.assign({ ph: null, told: '' }, o); };
    function seqStep(ph, next) {
      if (!seq) seqStart({});
      const s = ph.secs, first = !seq.ph;
      Object.assign(seq, { ph, plan: [], n: 4 });
      if (seq.yoga) return yogaStep(ph, next, first);
      const m = move(ph.name), lv = level(), scope = 'seq', side = (/bên (trái|phải)/i.exec(ph.name) || [''])[0].toLowerCase();
      const at = (t, fn) => { if (t >= 0 && t < s) seq.plan.push({ t, fn }); };
      const nm = `${m.name}${side ? `, ${side}` : ''}`, V = { name: nm, secs: s }, H = { hold: m.kind === 'hold' || !!seq.calm };
      if (ph.kind !== 'work') {
        const swap = /đổi bên/i.test(ph.meta || '');
        const list = ph.kind === 'prep' ? [s < 8 ? `Chuẩn bị: ${nm}.` : withName(line('ready', V), nm)] : (swap ? [line('swap', V)] : [s >= 8 ? `Nghỉ. Tiếp theo: ${nm}.` : `Tiếp theo: ${nm}.`]);
        let room = (s - 3.2) * 1000 - est(clean(list[0]));
        [m.setup, lv === 2 ? m.cues[0] : ''].forEach(t => { const k = t && lv && !swap ? est(clean(t)) : Infinity; if (k < room) { room -= k; list.push(t); } });
        return say(list, { scope, cut: true });
      }
      const half = seq.calm && /đổi (chân|tay|bên)/i.test(m.info.cue || '');
      const tip = i => () => say(m.cues[i % Math.max(1, m.cues.length)] || '', { pri: PRI.TIP, scope, fit: (s * (i ? 1 : .5) - 4) * 1000 });
      if (lv && s >= 15) at(4, tip(0));
      if (lv === 2 && s >= 30) at(s * .3, () => say(m.breath, { pri: PRI.TIP, scope, fit: s * 180 }));
      if (s >= 20) at(s / 2, () => say(half ? line('swap', V) : (seq.calm ? CALM.half : line('loopHalf', V, H)), { scope }));
      if (lv === 2 && s >= 30) at(s * .5 + 4, () => say(seq.calm ? m.cues[1] || '' : (m.info.gentle ? choose('gentle', GENTLE) : choose('keep', KEEP_GOING.filter(t => !H.hold || !/nhịp/.test(t)))), { pri: PRI.CHEER, scope, fit: (s * .5 - 14) * 1000 }));
      if (s >= 25) at(s - 10, () => say(seq.calm ? PLAIN.loop10 : line('loop10', V, H), { scope, fit: 6500 }));
      return say(seq.calm ? CALM.go : line('loopStart', V, H), { scope, cut: true });
    }
    function yogaStep(ph, next, first) {
      const p = pose(ph.pose || ph.name, ph.cue), lv = level(), s = ph.secs, o = { scope: 'seq', calm: true };
      const at = (t, fn) => { if (t >= 0 && t < s) seq.plan.push({ t, fn }); };
      const nm = spokenName(ph.name), setup = lv ? [p.setup] : [];
      if (ph.kind !== 'work') {
        seq.told = ph.pose || ph.name;
        seq.again = !!ph.swap;
        if (ph.swap) return say(line('yogaSwap'), Object.assign({ cut: true }, o));
        const hi = first ? line('yogaStart', { name: nm }) : '';
        return say([hi, hi.includes(nm) ? '' : `${first ? 'Tư thế đầu tiên' : 'Tiếp theo'}, ${nm}.`].concat(first ? [] : setup).filter(Boolean), Object.assign({ ttl: 9000 }, o));
      }
      // Trong tư thế: nói ít, chừa khoảng lặng để thở
      const knew = seq.told === (ph.pose || ph.name), again = seq.again; seq.told = ''; seq.again = false;
      const same = next && (next.pose || next.name) === (ph.pose || ph.name);
      const quiet = (t, room) => () => { if (!busy()) say(t, Object.assign({ pri: PRI.TIP, fit: room * 1000 }, o)); };
      if (lv && s >= 20) {
        if (first || (ph.no === 1 && knew)) at(1, quiet(setup[0], s * .4));
        if (p.cues[0] && !again) at(Math.min(12, s * .35), quiet(p.cues[0], s * .3));
        at(s * .6, quiet(p.breath, s * .3));
        if (lv === 2 && p.cues[1] && s >= 50) at(s * .45, quiet(p.cues[1], s * .15));
        if (!same) at(s - 6, quiet(p.exit, 7));
      }
      if (knew) return busy();
      return say([`${nm}.`].concat(s >= 12 ? setup : []), Object.assign({ fit: Math.max(2600, s * 700) }, o)) || say(nm, o);
    }
    function seqTick(left) {
      if (!seq || !seq.ph) return;
      const e = seq.ph.secs - left;
      while (seq.plan.length) {
        seq.plan.sort((a, b) => a.t - b.t);
        if (seq.plan[0].t > e) break;
        const x = seq.plan.shift();
        if (e - x.t < 1.5) x.fn();                                     // lỡ quá lâu (vừa mở lại app) thì bỏ
      }
      const c = Math.ceil(left);
      if (!seq.yoga && c <= 3 && c >= 1 && c < seq.n) { seq.n = c; say(num(c), { pri: PRI.COUNT, scope: 'seq' }); }
    }
    function seqDone() {
      const y = seq && seq.yoga, calm = seq && seq.calm; seq = null;
      return say(y ? line('yogaEnd') : (calm ? 'Xong phần giãn cơ. Thở đều và nghỉ nhé.' : 'Xong rồi. Đi lại nhẹ và thở đều nhé.'), { scope: 'end', cut: true, calm: y });
    }

    // ===================== Đếm giúp trọn một hiệp =====================
    /* o: { name, reps (0 = làm tới khi sắp hết sức), min, perSide, set, sets, weighted, onState(st), onBeep(kind), onEnd(why) }
       onState: { phase: prep|rep|swap|done, n, total, word, side, left, frac, to } to: Lân đang đi tới 0 thấp nhất hay 1 cao nhất */
    let guiding = null;
    const cycleOf = (m, both) => REP_MS[m.kind === 'loop' ? (both ? 'loopBoth' : 'loop') : (both ? 'both' : 'reps')][Math.max(0, PACES.indexOf(prefs().pace))];
    function guide(o) {
      if (guiding) guiding.stop('replaced');
      const m = move(o.name), lv = level, scope = 'set';
      const both = !!o.perSide && (BOTH.test(m.base) || m.kind === 'loop'), sides = o.perSide && !both ? 2 : 1;
      const total = o.reps || 0, cmds = !both && m.kind !== 'loop' && m.down && m.up, late = slowSecond(m);
      const g = { side: 1, n: 0, unit: null, t0: now(), iv: 0, over: false };
      const V = { name: m.name, set: o.set, sets: o.sets, reps: total || undefined }, more = () => ({ bodyweight: m.info.bodyweight, more: g.side < sides });
      const S = (t, x) => say(t, Object.assign({ scope }, x));
      const count = n => S(num(n), { pri: PRI.COUNT });
      const state = x => { if (o.onState) o.onState(Object.assign({ n: g.n, total, side: sides > 1 ? g.side : 0, word: '' }, x)); };
      const beep = k => { if (o.onBeep && !busy()) o.onBeep(k); };
      const countIn = dur => [3, 2, 1].map(c => ({ t: dur - c * 1000, fn: () => { count(c); beep('tick'); } }));

      // Mỗi đoạn: { dur, ev: [{t, fn}], st(e) }
      function prep() {
        const what = total ? `${num(total)} lần${sides > 1 ? ' mỗi bên' : ''}` : '';
        const list = [lv() ? line('ready', { ...V, reps: undefined }) : PLAIN.ready, [o.set ? `Hiệp ${num(o.set)}` : m.name, what].filter(Boolean).join(', ') + '.'];
        if (!total) list.push('Làm tới khi thấy chỉ còn một hai lần nữa thì bấm Dừng.');
        else if (lv() && m.setup && (lv() === 2 || !(o.set > 1))) list.push(m.setup);
        if (lv() && both) list.push('Mỗi lần đếm là đủ hai bên.');
        if (lv() && m.info.gentle) list.push('Thấy đau thì dừng ngay nhé.');
        const dur = Math.max(8000, active() ? list.reduce((s, t) => s + est(clean(t)), 0) + 3700 : 0);
        return { dur, st: e => state({ phase: 'prep', left: Math.ceil((dur - e) / 1000), frac: e / dur, to: cmds ? (late ? 0 : 1) : undefined }), ev: [{ t: 0, fn: () => S(list, { cut: true, ttl: 20000 }) }].concat(countIn(dur)) };
      }
      // Câu xen vào từng lần: nhắc kỹ thuật ở lần 2-3, thở ở lần 5, động viên cuối hiệp
      function extra(n) {
        if (!lv()) return '';
        const cue = i => m.cues.length && m.cues[(i + (g.side - 1) * 2) % m.cues.length];
        if (!total) return n === 2 ? cue(0) : (n === 3 ? cue(1) : (n === 5 ? m.breath : (n >= 8 && n % 5 === 3 ? choose('open', OPEN_REPS) : '')));
        if (n === total && total > 1) return line('lastRep', V, more());
        if (n === total - 2 && total >= 6) return soft(line('last3', V, more()), m);
        if (n === 2) return cue(0);
        if (n === 3) return cue(1);
        if (n === 5 && total >= 8) return m.breath;
        if (lv() === 2 && total >= 10 && n === Math.ceil(total / 2) + 1) return line('half', V);
        return lv() === 2 && n === 7 && total >= 12 ? m.fix : '';
      }
      function rep() {
        const n = g.n + 1, dur = cycleOf(m, both), D = dur * (late ? .42 : .56), tell = cmds ? D + (dur - D) * .6 : dur * .55;
        const ev = [];
        const x = extra(n);
        let room = tell - 120;
        // Nhịp nhanh thì câu nhắc chiếm chỗ của cả hai lệnh hạ, đẩy; không vừa thì bỏ câu nhắc, giữ lệnh
        const spoke = { v: false };
        ev.push({ t: 0, fn: () => {
          spoke.v = !!x && S(x, { pri: PRI.TIP, ttl: 400, fit: room });
          const go = n === 1 && g.side === 1 && (!lv() || !cmds);
          if (!spoke.v) { if (go) S(PLAIN.loopStart, { ttl: 500, fit: room }); else if (cmds && lv() && (lv() === 2 || n <= 4 || (total && n > total - 3))) S(m.down, { ttl: 500 }); }
          beep('down');
        } });
        if (cmds) ev.push({ t: D, fn: () => { if (!spoke.v && lv() && (lv() === 2 || n <= 4 || (total && n > total - 3))) S(m.up, { ttl: 400 }); beep('up'); } });
        ev.push({ t: tell, fn: () => { g.n = n; count(n); if (!cmds) beep('up'); } });
        return { dur, ev, st: e => {
          const one = e < D;
          state({ phase: 'rep', word: cmds ? (one ? m.down : m.up) : '', left: Math.max(1, Math.ceil(((one ? D : dur) - e) / 1000)), frac: total ? g.n / total : e / dur, to: cmds ? (one === !!late ? 1 : 0) : undefined });
        } };
      }
      const swap = () => ({ dur: 7000, ev: [{ t: 250, fn: () => { S(line('swap', V), { cut: true }); beep('swap'); } }].concat(countIn(7000)), st: e => state({ phase: 'swap', left: Math.ceil((7000 - e) / 1000), frac: e / 7000 }) });
      const done = () => {
        const t = line('setDone', V, { bodyweight: !o.weighted });
        const text = !o.weighted ? t : (/(^|\s)tạ([\s.,!]|$)/i.test(t) ? t : `Hạ tạ nhẹ nhàng. ${t}`);
        return { dur: 2600, ev: [{ t: 450, fn: () => { S(text, { scope: 'end' }); beep('done'); } }], st: () => state({ phase: 'done', left: 0, frac: 1 }) };
      };
      function next() {
        if (!g.unit) return prep();
        if (g.over) return null;
        if (g.unit.kind === 'swap') { g.side = 2; g.n = 0; }
        if (total && g.n >= total) { if (g.side < sides) return Object.assign(swap(), { kind: 'swap' }); g.over = true; return done(); }
        return rep();
      }
      function tick() {
        let e = now() - g.t0;
        while (!g.unit || e >= g.unit.dur) {
          if (g.unit) { run(e); g.t0 += g.unit.dur; }
          const u = next();
          if (!u) { end('done'); return; }
          g.unit = u; e = now() - g.t0;
        }
        run(e);
        g.unit.st(e);
      }
      const run = e => { while (g.unit.ev.length && g.unit.ev[0].t <= e) g.unit.ev.shift().fn(); };
      function end(why) {
        if (guiding !== api) return;
        guiding = null; stopEvery(g.iv);
        if (why !== 'done') hush('set');
        if (o.onEnd) o.onEnd(why);
      }
      const api = { stop: (why = 'stop') => end(why), late, name: m.name };
      guiding = api;
      tick();
      g.iv = every(tick, 60);
      return api;
    }

    // ===================== (e) Nghe hướng dẫn =====================
    // Bấm lần nữa thì dừng. Trả true nếu đang đọc.
    function toggleRead(key, isPose) {
      if (reading === key) { hush('read'); return false; }
      hush('read');
      const m = isPose ? pose(key) : move(key), o = isPose ? DATA.poses[m.info.slug] : DATA.moves[m.info.slug];
      const parts = [`${spokenName(key)}.`].concat(isPose ? [m.info.caution] : [], o ? [m.setup, ...m.cues] : sentences(m.info.cue));
      parts.push(isPose || (o && o.breath) ? m.breath : '', m.info.mistakes, o && o.fix);
      const ok = say(parts.filter(Boolean).flatMap(sentences), { pri: PRI.TIP, scope: 'read', read: true, calm: !!isPose, ttl: 120000 });
      reading = ok ? key : null;
      return ok;
    }

    return {
      PRI, say, hush, unlock, setHidden, busy, active, est, move, pose, line,
      level, prefs, setVoice, loadVoices, toggleRead,
      reading: () => reading,
      voices: () => voices.map((v, i) => ({ id: v.voiceURI, label: voiceLabel(v, i), on: v === voice })),
      status: () => (!synth || !Utter ? 'none' : (!voice ? 'novoice' : (fails >= 2 ? 'fail' : 'ok'))),
      test: () => { hush(); return say(level() === 0 ? 'Xin chào. Ba, hai, một. Bắt đầu!' : 'Xin chào, mình là huấn luyện viên của bạn. Hạ chậm, rồi đẩy lên. Ba, hai, một. Bắt đầu!', { scope: 'test', ttl: 20000 }); },
      cheerDone: () => say(line('workoutDone'), { scope: 'end', cut: true, ttl: 8000 }),
      restStart, restTick, restAdd, restStop: () => { rest = null; hush('rest'); },
      tempoStart, tempoTick, tempoStop: () => { tempo = null; hush('tempo'); },
      seqStart, seqStep, seqTick, seqDone, seqStop: () => { seq = null; hush('seq'); },
      guide, guiding: () => !!guiding,
    };
  }

  const API = { create, num, clean, LEVELS, PACES, RATES, VOICE_KEY };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.COACH = API;
})(typeof window !== 'undefined' ? window : globalThis);
