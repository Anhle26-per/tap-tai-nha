/* Huấn luyện viên giọng nói: đọc bằng giọng tiếng Việt hoặc tiếng Anh có sẵn trên máy (Web Speech API), không cần mạng, không thư viện.
 * Gồm 3 phần: bộ đọc (một câu một lúc, có mức ưu tiên), lời nói, và các kịch bản cho từng đồng hồ.
 * Lời riêng từng động tác nằm ở coach_data.js (Việt) và coach_data_en.js (Anh). Tiếng Việt thiếu lời thì dùng `cue`, `mistakes` sẵn có.
 * Mọi câu nói ra đều lấy từ gói ngôn ngữ VI hoặc EN bên dưới; chữ trên màn hình luôn là tiếng Việt.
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
  const VOICE_KEY = 'tlt_coach_voice_v1', VOICE_KEY_EN = 'tlt_coach_voice_en_v1';           // giọng đã chọn, riêng từng máy và từng ngôn ngữ
  const LANGS = ['vi', 'en'];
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
  const sentences = (t, tidy = clean) => tidy(t).replace(/([.!?])\s+/g, '$1\n').split('\n').map(s => s.trim()).filter(Boolean);

  // ===================== Hai gói ngôn ngữ =====================
  const VI = {
    tag: 'vi-VN', key: VOICE_KEY, perWord: 260, isVoice: v => /^vi([-_]|$)/i.test(v.lang || ''),
    label: (n, v, i) => (!n || /^vi[-_]|việt|vietnam/i.test(n) ? `Giọng ${i + 1}` : n),
    lines: LINES, plain: PLAIN, keep: KEEP_GOING, gentle: GENTLE, open: OPEN_REPS, calm: CALM, num, clean,
    aboutWeight: /(^|\s)tạ([\s.,!]|$)/i, aboutPace: /nhịp(?! thở)|khởi động|đi tiếp/i, aboutRest: /nghỉ|phào|cuối cùng/i,
    breath: 'Thở đều, đừng nín hơi.', poseBreath: 'Hít vào sâu, thở ra chậm.', poseExit: 'Thở ra, từ từ rời tư thế.',
    low: 'Hạ', high: 'Đẩy', rest: s => `Nghỉ ${secsText(s)}.`, next: n => `Tiếp theo: ${n}.`, restNext: n => `Nghỉ. Tiếp theo: ${n}.`, prepare: n => `Chuẩn bị: ${n}.`,
    nextSet: (n, set, sets) => `Tiếp theo: hiệp ${num(set)}${sets ? ` trên ${num(sets)}` : ''}, ${n}.`, nextRound: (k, of) => `Tiếp theo: vòng ${num(k)} trên ${num(of)}.`,
    exerciseDone: 'Xong bài.', superset: n => `Làm liền ${n}.`, voiceOn: 'Đã bật giọng.',
    slow: w => (/chậm/i.test(w) ? w : `${w} chậm`), inhale: ', hít vào', exhale: ', thở ra', hold: 'Giữ', enough: k => `${num(k)}. Đủ rồi. Còn sức thì làm tiếp, không thì nghỉ.`,
    side: s => s, firstPose: n => `Tư thế đầu tiên, ${n}.`, nextPose: n => `Tiếp theo, ${n}.`,
    calmDone: 'Xong phần giãn cơ. Thở đều và nghỉ nhé.', loopDone: 'Xong rồi. Đi lại nhẹ và thở đều nhé.',
    reps: (k, each) => `${num(k)} lần${each ? ' mỗi bên' : ''}`, set: k => `Hiệp ${num(k)}`, toFailure: 'Làm tới khi thấy chỉ còn một hai lần nữa thì bấm Dừng.',
    bothSides: 'Mỗi lần đếm là đủ hai bên.', painStop: 'Thấy đau thì dừng ngay nhé.', putDown: x => `Hạ tạ nhẹ nhàng. ${x}`,
    test: ['Xin chào. Ba, hai, một. Bắt đầu!', 'Xin chào, mình là huấn luyện viên của bạn. Hạ chậm, rồi đẩy lên. Ba, hai, một. Bắt đầu!'],
  };
  const EN_ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function numEn(n) {
    n = Math.round(n);
    if (!(n >= 0) || n > 199) return String(n);
    if (n >= 100) return `one hundred${n % 100 ? ` ${numEn(n % 100)}` : ''}`;
    return n < 20 ? EN_ONES[n] : `${EN_TENS[Math.floor(n / 10)]}${n % 10 ? ` ${EN_ONES[n % 10]}` : ''}`;
  }
  const units = (k, w) => `${numEn(k)} ${w}${k === 1 ? '' : 's'}`;
  const secsEn = s => (s < 100 ? units(s, 'second') : `${units(Math.floor(s / 60), 'minute')}${s % 60 ? ` ${units(s % 60, 'second')}` : ''}`);
  const ucfirst = s => s.charAt(0).toUpperCase() + s.slice(1);
  // Giọng đùa có sẵn trên iPhone và máy Mac, nghe không ra huấn luyện viên
  const JOKE_VOICES = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|pipe organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|fred|junior|ralph|kathy)\b/i;
  const EN_PLAIN = { rest: 'Rest for {secs} seconds.', go: "Let's go!", loopStart: 'Go!', loopHalf: 'Halfway.', loop10: 'Ten seconds left.', rest10: 'Ten seconds left.', setDone: 'Set done.', last3: 'Three left.', lastRep: 'Last one.', nextSet: 'Set {set}.', swap: 'Switch sides.', ready: 'Get ready.' };
  const EN = {
    tag: 'en-US', key: VOICE_KEY_EN, perWord: 330, isVoice: v => /^en([-_]|$)/i.test(v.lang || '') && !JOKE_VOICES.test(v.name || ''),
    label: (n, v, i) => { const at = { us: 'Mỹ', gb: 'Anh', au: 'Úc', in: 'Ấn Độ', ie: 'Ireland', za: 'Nam Phi', ca: 'Canada', nz: 'New Zealand' }[(String(v.lang).split(/[-_]/)[1] || '').toLowerCase()]; return `${!n || /^en[-_]|english/i.test(n) ? `Giọng ${i + 1}` : n.replace(/\s*\(.*$/, '')}${at ? ` (${at})` : ''}`; },
    lines: Object.assign(Object.fromEntries(Object.entries(EN_PLAIN).map(([k, v]) => [k, [v]])), {
      half: ['Halfway there.'], workoutDone: ['Workout done. Great job today.'], yogaStart: ["Let's begin slowly. Relax your shoulders and breathe."], yogaSwap: ['Slowly switch sides.'], yogaEnd: ['Our practice is over. Rest a little before you get up.'],
    }),
    plain: EN_PLAIN, keep: ['Nice and even, keep this rhythm.', 'Good, keep breathing.', 'Solid, hold that form.'],
    gentle: ['Good form is all you need.', "It's fine to stop early.", 'Just do what feels right.'], open: ['Keep going while your form is good.', 'Stop when you feel almost done.'],
    calm: { go: 'Hold gently and breathe.', half: 'Halfway through.' }, num: numEn,
    clean: s => String(s || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim(),
    aboutWeight: /\b(dumbbells?|barbell|weights?)\b/i, aboutPace: /rhythm|pace|build up|slow down|keep going/i, aboutRest: /\brest\b|final/i,
    breath: 'Breathe steadily, never hold your breath.', poseBreath: 'Breathe in deeply, breathe out slowly.', poseExit: 'Breathe out and slowly leave the pose.',
    low: 'Lower', high: 'Push', rest: s => `Rest for ${secsEn(s)}.`, next: n => `Next up, ${n}.`, restNext: n => `Rest. Next up, ${n}.`, prepare: n => `Get ready for ${n}.`,
    nextSet: (n, set, sets) => `Next up, set ${numEn(set)}${sets ? ` of ${numEn(sets)}` : ''}, ${n}.`, nextRound: (k, of) => `Next up, round ${numEn(k)} of ${numEn(of)}.`,
    exerciseDone: 'Exercise done.', superset: n => `Straight into ${n}.`, voiceOn: 'Voice on.',
    slow: w => (/slowly/i.test(w) ? w : `${w} slowly`), inhale: ', breathe in', exhale: ', breathe out', hold: 'Hold', enough: k => `${ucfirst(numEn(k))}. That's enough. Keep going if you can, or take a rest.`,
    side: s => (/trái/.test(s) ? 'left side' : 'right side'), firstPose: n => `First pose, ${n}.`, nextPose: n => `Next, ${n}.`,
    calmDone: 'Stretching done. Breathe easy and rest.', loopDone: 'All done. Walk around a little and keep breathing.',
    reps: (k, each) => `${units(k, 'rep')}${each ? ' each side' : ''}`, set: k => `Set ${numEn(k)}`, toFailure: 'Keep going until you only have one or two reps left, then tap stop.',
    bothSides: 'Each count covers both sides.', painStop: 'If anything hurts, stop right away.', putDown: x => `Put the weight down gently. ${x}`,
    adjusted: 'Take it easy here and follow the note on your screen.', noName: 'the next move',
    test: ["Hi there. Three, two, one. Let's go!", "Hi, I'm your coach. Lower slowly, then push up. Three, two, one. Let's go!"],
  };

  /* host: { prefs() -> S.coach, info(name) -> {slug, cue, mistakes, pattern, bodyweight, gentle}, pose(name), data, dataEn, onChange() }
     env.rec: giọng thu sẵn (voice.js), đi kèm env.synth của nó; thiếu thì dùng giọng máy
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
    const REC = E.rec || null;                                        // giọng thu sẵn: câu phải giữ đúng chữ đã thu, không đổi sang phiên âm
    const tidy = t => (REC ? String(t || '').trim() : T().clean(t));
    const heard = t => !REC || REC.usable(t);                         // câu này đã thu tiếng chưa
    const DATAS = { vi: Object.assign({ moves: {}, poses: {}, lines: {} }, host.data || {}), en: Object.assign({ moves: {}, poses: {}, lines: {} }, host.dataEn || {}) };
    const changed = () => { if (host.onChange) host.onChange(); };
    const prefs = () => Object.assign({ on: true, level: 'mid', rate: 'normal', pace: 'mid', lang: 'vi' }, host.prefs ? host.prefs() : {});
    const isEn = () => prefs().lang === 'en', T = () => (isEn() ? EN : VI), data = () => (isEn() ? DATAS.en : DATAS.vi);
    const level = () => Math.max(0, LEVELS.indexOf(prefs().level));

    // ===================== Giọng đọc =====================
    let booted = false, voices = [], voice = null, hidden = false, unlocked = false, fails = 0;
    const saved = () => { try { return store && store.getItem(T().key); } catch (e) { return null; } };
    const score = v => (v.localService ? 50 : 0) + (/premium|cao cấp/i.test(v.name) ? 40 : 0) + (/enhanced|nâng cao/i.test(v.name) ? 30 : 0) + (/natural|neural/i.test(v.name) ? 30 : 0) + (/^en[-_]us/i.test(v.lang) ? 5 : 0) + (v.default ? 1 : 0);
    function loadVoices() {
      if (!synth || !synth.getVoices) return;
      const seen = {}, before = voices.map(v => v.voiceURI).join('|');
      voices = [...(synth.getVoices() || [])].filter(v => T().isVoice(v) && !seen[v.voiceURI] && (seen[v.voiceURI] = 1)).sort((a, b) => score(b) - score(a));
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
      return T().label(n, v, i);
    };
    // Đổi ngôn ngữ: im câu đang nói rồi chọn lại giọng
    function setLang() { hush(); if (guiding) guiding.stop('replaced'); fails = 0; perWord = T().perWord; loadVoices(); }
    function setVoice(uri) {
      hush();
      try { if (store) store.setItem(T().key, uri); } catch (e) { /* bỏ qua */ }
      loadVoices();
    }

    // ===================== Bộ đọc: mỗi lúc chỉ một câu =====================
    // cur: câu đang đọc; q: câu đang chờ; gap: đang nghỉ sau khi ngắt câu trước
    let cur = null, q = [], gap = 0, watch = 0, perWord = T().perWord, reading = null;
    const works = () => !!(synth && Utter && voice && !hidden && unlocked && fails < 2);
    const active = () => prefs().on && works();
    const busy = () => !!(cur || q.length || gap);
    const rateOf = o => RATES[prefs().rate] * (o.calm ? .88 : 1) * (o.pri === PRI.COUNT ? 1.08 : 1) || 1;
    const stops = t => (t.match(/[,.!?](?=\s)/g) || []).length * 200;      // giọng máy ngắt khá lâu ở dấu câu
    const est = (t, o = {}) => (REC && REC.ms(t) ? REC.ms(t) + 90 : 0) || 260 + (words(t) * perWord + stops(t)) / rateOf(o);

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
      u.lang = isEn() ? voice.lang.replace('_', '-') : T().tag; u.voice = voice; u.rate = rateOf(it); u.pitch = it.calm ? .95 : 1; u.volume = 1;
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
      const list = [].concat(text).map(tidy).map(t => (opt.calm ? t.replace(/!/g, '.') : t)).filter(t => t && heard(t));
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
    const fill = (t, v) => { let miss = false; const out = String(t).replace(/\{(\w+)\}/g, (_, k) => { if (v[k] === undefined || v[k] === null || v[k] === '') { miss = true; return ''; } return typeof v[k] === 'number' ? T().num(v[k]) : v[k]; }); return miss ? null : out; };
    const choose = (key, list) => { if (!list.length) return ''; let i = Math.floor(rnd() * list.length); if (list.length > 1 && list[i] === last[key]) i = (i + 1) % list.length; last[key] = list[i]; return list[i]; };
    // Lời theo tình huống. Mức Ít dùng câu trơn. Câu cần chỗ thay mà thiếu dữ liệu thì bỏ.
  // o: bodyweight bỏ câu nhắc tới tạ, hold bỏ câu nói về nhịp, more (còn bên kia) bỏ câu báo sắp nghỉ
    function line(key, vars = {}, o = {}) {
      const L = T();
      if (level() === 0 && L.plain[key]) return fill(L.plain[key], vars) || '';
      const ok = list => (Array.isArray(list) ? list : []).map(t => fill(t, vars)).filter(t => t && (!REC || REC.knows(t)) && !(o.bodyweight && L.aboutWeight.test(t)) && !(o.hold && L.aboutPace.test(t)) && !(o.more && L.aboutRest.test(t)));
      const own = ok(data().lines[key]);
      const spare = own.length ? own : ok(L.lines[key]);
      return choose(key, spare.length || !REC ? spare : ok([L.plain[key]]));
    }
    const withName = (t, name) => (t.includes(name) ? t : `${t} ${name}.`);
    const infoOf = name => (host.info && host.info(plainName(name))) || {};
    // Tên để đọc: tiếng Anh lấy từ dữ liệu lời, vì tên trong app là tiếng Việt
    const sayName = (name, isPose) => {
      if (!isEn()) return REC ? plainName(name).replace(/\s*\([^)]*\)/g, '').replace(/^Bài (\d+)$/, (_, k) => `Bài ${num(+k)}`) : spokenName(name);
      const s = (isPose ? (host.pose && host.pose(name)) || {} : infoOf(name)).slug, own = (isPose ? data().poses : data().moves)[s];
      const nth = /^Bài (\d+)$/.exec(name);
      return (own && own.name) || (nth ? `exercise ${numEn(+nth[1])}` : EN.noName);
    };
    // Lời của một động tác: lời riêng nếu có, không thì rút từ cue và mistakes
    function move(name) {
      const base = plainName(name), info = infoOf(base), own = data().moves[info.slug] || data().poses[info.slug] || {}, vi = DATAS.vi.moves[info.slug] || (DATAS.vi.poses[info.slug] ? { kind: 'loop' } : {});
      const st = isEn() ? [] : sentences(info.cue);
      const pair = (WORDS.find(([re]) => re.test(base)) || []).slice(1);
      const w = vi.down || vi.up ? [vi.down, vi.up] : (pair.length ? pair : (BY_PATTERN[info.pattern] || ['', '']));
      const cues = (own.cues || []).filter(Boolean);
      return {
        name: sayName(base), base, info,
        kind: vi.kind || (LOOPS.test(base) || (info.pattern === 'conditioning' && !w[0]) ? 'loop' : 'reps'),
        setup: own.setup || st[0] || '',
        cues: cues.length ? cues : st.slice(1).join(' ').split(/[.!?]|, rồi |, (?=không )/).map(s => s.trim()).filter(s => words(s) >= 3 && words(s) <= 12 && !/đổi (bên|chân|tay)/i.test(s)),
        fix: own.fix || (isEn() ? '' : info.mistakes) || '', breath: own.breath || T().breath,
        down: (isEn() ? own.down : w[0]) || '', up: (isEn() ? own.up : w[1]) || '',
        see: [w[0] || '', w[1] || ''],                                    // hai nhịp để hiện trên màn hình
      };
    }
    // cue: lời đã chỉnh cho người đang tập (chỗ đau, dụng cụ); khác lời gốc thì phải theo lời đã chỉnh
    function pose(name, cue) {
      const info = (host.pose && host.pose(name)) || {}, fit = cue && cue !== info.cue;
      const mine = data().poses[info.slug] || {};
      if (isEn()) return { setup: mine.setup || '', cues: (fit ? [EN.adjusted] : []).concat(mine.cues || []), breath: mine.breath || EN.poseBreath, exit: mine.exit || EN.poseExit, info };
      const own = fit ? {} : mine, st = sentences(cue || info.cue);
      return { setup: own.setup || st[0] || '', cues: (own.cues || []).length ? own.cues : st.slice(1), breath: own.breath || info.breath_cue || VI.poseBreath, exit: own.exit || VI.poseExit, info };
    }

    // ===================== (a) Nghỉ giữa hiệp =====================
    // o: { secs, name, set, sets, reps } hiệp kế tiếp; hoặc { next } bài kế tiếp; hoặc { round, rounds } vòng kế tiếp. done: vừa xong cả bài
    let rest = null;
    function restStart(o) {
      rest = { o, t10: o.secs > 16, n: 4, go: false };
      const m = o.name ? move(o.name) : null, lv = level();
      const time = T().rest(o.secs), next = o.next ? sayName(o.next) : '';
      const how = o.secs < 100 || lv ? line('rest', { secs: o.secs < 100 ? o.secs : undefined, name: next || undefined }) : '';
      // Lúc nào cũng nói rõ nghỉ bao lâu và sắp tập gì
      const list = [o.done && T().exerciseDone].concat(how.includes(T().num(o.secs)) ? [how] : (o.secs >= 45 && lv ? [time, how] : [time])).filter(Boolean);
      if (o.round) list.push(T().nextRound(o.round, o.rounds));
      else if (next && !list.some(t => t.includes(next))) list.push(T().next(next));
      else if (m) list.push(T().nextSet(m.name, o.set, lv ? o.sets : 0));
      const tips = m && lv ? [choose('tip' + m.name, m.cues.length ? m.cues : [m.fix].filter(Boolean))] : [];
      if (m && lv === 2 && o.secs >= 45) tips.push(m.fix);
      const room = (o.secs - 11) * 1000, scope = 'rest';
      const ok = say(list.filter(Boolean), { scope, cut: true });
      let used = list.reduce((s, t) => s + est(tidy(t)), 0);
      tips.filter(Boolean).forEach(t => { if (used + est(tidy(t)) < room) { used += est(tidy(t)); say(t, { pri: PRI.TIP, scope, ttl: 20000 }); } });
      return ok;
    }
    const restVars = () => { const o = rest.o; return { name: o.name || o.next ? sayName(o.name || o.next) : undefined, set: o.set, sets: o.sets, reps: o.reps || undefined }; };
    function restAdd() { if (rest) { rest.t10 = true; rest.n = 4; rest.go = false; hush('rest'); } }
    function restTick(left) {
      if (!rest) return;
      const c = Math.ceil(left);
      if (left <= 0) { if (!rest.go) { rest.go = true; if (left > -1.5) say(rest.o.set && level() ? line('nextSet', restVars()) : line('go'), { scope: 'rest', cut: true }); } return; }
      if (rest.t10 && c <= 10) { rest.t10 = false; if (c > 7) say(line('rest10', restVars()), { scope: 'rest', cut: true, fit: (left - 3) * 1000 }); }
      if (c <= 3 && c < rest.n) { rest.n = c; say(T().num(c), { pri: PRI.COUNT, scope: 'rest' }); }
    }

    // ===================== (b) Nhịp 3-2-1 =====================
    // Mỗi lần 6 giây: hạ 3, giữ 2, lên 1. sec âm là đang chuẩn bị.
    let tempo = null;
    const slowSecond = m => !!m.see[0] && !/^(hạ|xuống|gập|ngồi|lùi|bước|lăn|chạm)/i.test(m.see[0]);      // nhịp gắng sức đi trước, nhịp hạ nằm sau (cuốn tay, kéo xà)
    function tempoStart(o) {
      const m = move(o.name || '');
      const flip = slowSecond(m), two = ([a, b]) => (flip ? [b, a] : [a, b]);
      const [low, high] = two([m.down, m.up]).map((w, i) => w || (i ? T().high : T().low)), see = two(m.see).map((w, i) => w || (i ? VI.high : VI.low));
      tempo = { reps: o.reps || 0, m, low, high, off: flip ? 5 : 0, n: 0, done: false };
      return { low: see[0], high: see[1], off: tempo.off };
    }
    function tempoTick(sec) {
      if (!tempo) return;
      const t = tempo, lv = level(), scope = 'tempo', s = ((sec + t.off) % 6 + 6) % 6;
      if (sec < 0) { say(T().num(-sec), { pri: PRI.COUNT, scope }); return; }
      const ref = k => { const r = `@m-${t.m.info.slug}/${k}`; return REC && REC.usable(r) ? r : ''; };
      if (sec > 0 && s === 0) t.n++;
      const left = t.reps - t.n;                                        // còn mấy lần, tính cả lần đang làm
      if (s === 0) {
        const over = t.reps && left === 0;
        const cmd = lv ? `${T().slow(t.low)}${t.n === 1 ? T().inhale : ''}` : '';
        if (over && !t.done) { t.done = true; say(T().enough(t.n), { scope, cut: true }); return; }
        const own = lv ? ref(t.off ? 'b' : 'a') : '';
        const text = own ? [t.n ? T().num(t.n) : '', own].filter(Boolean) : [t.n ? T().num(t.n) : '', cmd].filter(Boolean).join('. ');
        if (text.length) say(text, { pri: PRI.COUNT, scope });
      } else if (s === 3 && lv) {
        const near = t.reps >= 6 && left <= 3 && left >= 1;
        const cheer = near ? (left === 1 ? line('lastRep', {}, t.m.info) : (left === 3 ? line('last3', {}, t.m.info) : '')) : '';
        if (!(cheer && say(soft(cheer, t.m), { scope, fit: 1900 }))) say(T().hold, { scope });
      } else if (s === 5 && lv) say(ref(t.off ? 'a' : 'b') || `${t.high}${t.n === 1 ? T().exhale : ''}`, { pri: PRI.COUNT, scope });
    }
    const soft = (t, m) => (m.info.gentle ? choose('gentle', T().gentle) : t);

    // ===================== (c)(d) Đồng hồ chuỗi =====================
    // o: { yoga, calm, next } gọi mỗi khi vào một bước; seqTick gọi đều đều với số giây còn lại
    let seq = null;
    const seqStart = o => { seq = Object.assign({ ph: null, told: '' }, o); };
    function seqStep(ph, next) {
      if (!seq) seqStart({});
      const s = ph.secs, first = !seq.ph;
      Object.assign(seq, { ph, plan: [], n: 4, beat: null });
      if (seq.yoga) return yogaStep(ph, next, first);
      const m = move(ph.name), lv = level(), scope = 'seq', side = (/bên (trái|phải)/i.exec(ph.name) || [''])[0].toLowerCase();
      const at = (t, fn) => { if (t >= 0 && t < s) seq.plan.push({ t, fn }); };
      const nm = `${m.name}${side ? `, ${T().side(side)}` : ''}`, V = { name: nm, secs: s }, H = { hold: m.kind === 'hold' || !!seq.calm };
      if (ph.kind !== 'work') {
        const swap = /đổi bên/i.test(ph.meta || '');
        const list = ph.kind === 'prep' ? [s < 8 ? T().prepare(nm) : withName(line('ready', V), nm)] : (swap ? [line('swap', V)] : [s >= 8 ? T().restNext(nm) : T().next(nm)]);
        let room = (s - 3.2) * 1000 - est(tidy(list[0]));
        [m.setup, lv === 2 ? m.cues[0] : ''].forEach(t => { const k = t && lv && !swap ? est(tidy(t)) : Infinity; if (k < room) { room -= k; list.push(t); } });
        return say(list, { scope, cut: true });
      }
      const half = ph.half || (seq.calm && /đổi (chân|tay|bên)/i.test(m.info.cue || '') ? 'swap' : '');
      const tip = i => () => say(m.cues[i % Math.max(1, m.cues.length)] || '', { pri: PRI.TIP, scope, fit: (s * (i ? 1 : .5) - 4) * 1000 });
      if (lv && s >= 15) at(4, tip(0));
      if (lv === 2 && s >= 30) at(s * .3, () => say(m.breath, { pri: PRI.TIP, scope, fit: s * 180 }));
      if (s >= 20) at(s / 2, () => say(half ? line(half, V) : (seq.calm ? T().calm.half : line('loopHalf', V, H)), { scope }));
      if (lv === 2 && s >= 30) at(s * .5 + 4, () => say(seq.calm ? m.cues[1] || '' : (m.info.gentle ? choose('gentle', T().gentle) : choose('keep', T().keep.filter(t => !H.hold || !/nhịp|rhythm/.test(t)))), { pri: PRI.CHEER, scope, fit: (s * .5 - 14) * 1000 }));
      if (s >= 25) at(s - 10, () => say(seq.calm ? T().plain.loop10 : line('loop10', V, H), { scope, fit: 6500 }));
      return say(seq.calm ? T().calm.go : line('loopStart', V, H), { scope, cut: true });
    }
    function yogaStep(ph, next, first) {
      const p = pose(ph.pose || ph.name, ph.cue), lv = level(), s = ph.secs, o = { scope: 'seq', calm: true };
      const at = (t, fn) => { if (t >= 0 && t < s) seq.plan.push({ t, fn }); };
      const nm = sayName(isEn() ? ph.pose || ph.name : ph.name, true), setup = lv ? [p.setup] : [];
      if (ph.kind !== 'work') {
        seq.told = ph.pose || ph.name;
        seq.again = !!ph.swap;
        if (ph.swap) return say(line('yogaSwap'), Object.assign({ cut: true }, o));
        const hi = first ? line('yogaStart', { name: nm }) : '';
        return say([hi, hi.includes(nm) ? '' : (first ? T().firstPose : T().nextPose)(nm)].concat(first ? [] : setup).filter(Boolean), Object.assign({ ttl: 9000 }, o));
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
      if (REC) pulse(e, left);
      const c = Math.ceil(left);
      if (!seq.yoga && c <= 3 && c >= 1 && c < seq.n) { seq.n = c; say(T().num(c), { pri: PRI.COUNT, scope: 'seq' }); }
    }
    /* Hô theo nhịp trong lúc tập (chỉ khi có giọng thu sẵn): động tác thì hít vào, thở ra và đếm lần; giữ dáng, giãn cơ, yoga thì đếm theo hơi thở.
       host.onBeat({ which, ms }) để app cho video chạy đúng nhịp. Huấn luyện viên đang nói thì nhường, nhịp vẫn chạy. */
    function pulse(e, left) {
      const ph = seq.ph;
      if (ph.kind !== 'work') return;
      const beat = (which, ms) => { if (host.onBeat) host.onBeat({ which, ms }); }, lv = level();
      const soon = s => seq.plan.some(x => x.t > e && x.t < e + s);      // sắp có câu dặn thì thôi hô, khỏi bị cắt giữa chừng
      const m = seq.yoga ? null : move(ph.name), slug = seq.yoga ? pose(ph.pose || ph.name).info.slug : m.info.slug;
      if (seq.yoga || seq.calm || m.kind === 'hold') {
        const b = ph.breath || {}, a = Number(b.in) || 4, o = Number(b.out) || 4, u = e % (a + o), inhale = u < a;
        const sec = Math.floor(inhale ? u : u - a), n = Math.floor(e / (a + o)), id = `${n}|${inhale}|${sec}`;
        const g = seq.beat || (seq.beat = { id: '', on: false });
        if (g.id === id) return;
        g.id = id;
        if (sec === 0) {
          // Vài vòng đầu hô đủ, sau đó thưa dần để còn khoảng lặng mà thở
          g.on = active() && !busy() && left > 5 && !soon(inhale ? a : o) && (lv === 2 || n < (lv ? 4 : 2) || (lv === 1 && n % 3 === 0));
          if (seq.yoga) beat(inhale === !REC.outFirst(slug) ? 'a' : 'b', (inhale ? a : o) * 1000);
        }
        if (g.on && busy()) g.on = false;
        if (g.on) REC.tap(sec ? `@c-num/n${sec + 1}` : `@c-num/${inhale ? 'in' : 'out'}`);
        return;
      }
      if (e < 1.4) return;
      const g = seq.beat || (seq.beat = { at: e, half: 0, n: 0, said: true });
      const calls = REC.has(`m-${slug}`, 'a'), num = T().num(g.n);
      if (!g.said && e >= g.tell) { g.said = true; if (active() && left > 4 && !soon(REC.ms(num) / 1000)) REC.tap(num); }
      if (e < g.at) return;
      const [one, two] = REC.sizes(slug), full = calls && lv && active() && left > 4 && (lv === 2 || g.n < 3 || g.n % 4 === 3);
      const go = k => (full && !busy() && !soon(REC.ms(`@m-${slug}/${k}`) / 1000) ? REC.tap(`@m-${slug}/${k}`) : 0);
      if (!calls) { g.n++; g.said = false; g.tell = e + .02; g.at = e + REC.loopSecs(slug); beat('cycle', REC.loopSecs(slug) * 1000); return; }
      if (!g.half) { const d = go('a'), len = Math.max(one, (d + 130) / 1000); beat('a', len * 1000); g.at = e + len; g.half = 1; return; }
      g.n++;
      const d = go('b'), say1 = d ? d + 90 : two * 450, len = Math.max(two, (say1 + (REC.ms(T().num(g.n)) || 400) + 200) / 1000);
      beat('b', len * 1000); g.tell = e + say1 / 1000; g.said = false; g.at = e + len; g.half = 0;
    }
    function seqDone() {
      const y = seq && seq.yoga, calm = seq && seq.calm; seq = null;
      return say(y ? line('yogaEnd') : (calm ? T().calmDone : T().loopDone), { scope: 'end', cut: true, calm: y });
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
      const count = n => S(T().num(n), { pri: PRI.COUNT });
      const state = x => { if (o.onState) o.onState(Object.assign({ n: g.n, total, side: sides > 1 ? g.side : 0, word: '' }, x)); };
      const beep = k => { if (o.onBeep && !busy()) o.onBeep(k); };
      const countIn = dur => [3, 2, 1].map(c => ({ t: dur - c * 1000, fn: () => { count(c); beep('tick'); } }));

      // Mỗi đoạn: { dur, ev: [{t, fn}], st(e) }
      function prep() {
        const what = total ? T().reps(total, sides > 1) : '';
        const list = [lv() ? line('ready', { ...V, reps: undefined }) : T().plain.ready, [o.set ? T().set(o.set) : m.name, what].filter(Boolean).join(', ') + '.'];
        if (!total) list.push(T().toFailure);
        else if (lv() && m.setup && (lv() === 2 || !(o.set > 1))) list.push(m.setup);
        if (lv() && both) list.push(T().bothSides);
        if (lv() && m.info.gentle) list.push(T().painStop);
        const dur = Math.max(8000, active() ? list.reduce((s, t) => s + est(tidy(t)), 0) + 3700 : 0);
        return { dur, st: e => state({ phase: 'prep', left: Math.ceil((dur - e) / 1000), frac: e / dur, to: cmds ? (late ? 0 : 1) : undefined }), ev: [{ t: 0, fn: () => S(list, { cut: true, ttl: 20000 }) }].concat(countIn(dur)) };
      }
      // Câu xen vào từng lần: nhắc kỹ thuật ở lần 2-3, thở ở lần 5, động viên cuối hiệp
      function extra(n) {
        if (!lv()) return '';
        const cue = i => m.cues.length && m.cues[(i + (g.side - 1) * 2) % m.cues.length];
        if (!total) return n === 2 ? cue(0) : (n === 3 ? cue(1) : (n === 5 ? m.breath : (n >= 8 && n % 5 === 3 ? choose('open', T().open) : '')));
        if (n === total && total > 1) return line('lastRep', V, more());
        if (n === total - 2 && total >= 6) return soft(line('last3', V, more()), m);
        if (n === 2) return cue(0);
        if (n === 3) return cue(1);
        if (n === 5 && total >= 8) return m.breath;
        if (lv() === 2 && total >= 10 && n === Math.ceil(total / 2) + 1) return line('half', V);
        return lv() === 2 && n === 7 && total >= 12 ? m.fix : '';
      }
      function rep() {
        const n = g.n + 1, ref = k => `@m-${m.info.slug}/${k}`, near = n <= 2 || (total && n > total - 2);
        const full = !!(REC && cmds && lv() && active() && REC.usable(ref('a')) && (prefs().pace !== 'fast' || near));      // nhịp nhanh thì chỉ hô vài lần đầu và cuối
        // Động tác vốn chậm (theo video) thì hô dài hơn, trừ khi chọn nhịp nhanh
        const base = cycleOf(m, both), own = full ? REC.sizes(m.info.slug).map(x => x * [1100, 850, 0][Math.max(0, PACES.indexOf(prefs().pace))]) : [0, 0];
        const D = Math.max(base * (late ? .42 : .56), own[0], full ? REC.ms(ref('a')) + 130 : 0), after = full ? REC.ms(ref('b')) + 90 : 0;
        const dur = D + Math.max(base * (late ? .58 : .44), own[1], full ? after + REC.ms(T().num(n)) + 160 : 0), tell = full ? D + after : (cmds ? D + (dur - D) * .6 : dur * .55);
        const down = full ? ref('a') : (REC ? '' : m.down), up = full ? ref('b') : (REC ? '' : m.up), half = (which, ms) => { if (o.onHalf) o.onHalf(which, ms); };
        const ev = [];
        const x = extra(n);
        let room = tell - 120;
        // Nhịp nhanh thì câu nhắc chiếm chỗ của cả hai lệnh hạ, đẩy; không vừa thì bỏ câu nhắc, giữ lệnh
        const spoke = { v: false };
        ev.push({ t: 0, fn: () => {
          half(cmds ? 'a' : 'cycle', cmds ? D : dur);
          spoke.v = !!x && S(x, { pri: PRI.TIP, ttl: 400, fit: room });
          const go = n === 1 && g.side === 1 && (!lv() || !cmds);
          if (!spoke.v) { if (go) S(T().plain.loopStart, { ttl: 500, fit: room }); else if (cmds && lv() && (REC || lv() === 2 || n <= 4 || (total && n > total - 3))) S(down, { ttl: 500 }); }
          beep('down');
        } });
        if (cmds) ev.push({ t: D, fn: () => { half('b', dur - D); if (!spoke.v && lv() && (REC || lv() === 2 || n <= 4 || (total && n > total - 3))) S(up, { ttl: 400 }); beep('up'); } });
        ev.push({ t: tell, fn: () => { g.n = n; count(n); if (!cmds) beep('up'); } });
        return { dur, ev, st: e => {
          const one = e < D;
          state({ phase: 'rep', word: cmds ? m.see[one ? 0 : 1] : '', left: Math.max(1, Math.ceil(((one ? D : dur) - e) / 1000)), frac: total ? g.n / total : e / dur, to: cmds ? (one === !!late ? 1 : 0) : undefined });
        } };
      }
      const swap = () => ({ dur: 7000, ev: [{ t: 250, fn: () => { S(line('swap', V), { cut: true }); beep('swap'); } }].concat(countIn(7000)), st: e => state({ phase: 'swap', left: Math.ceil((7000 - e) / 1000), frac: e / 7000 }) });
      const done = () => {
        const t = line('setDone', V, { bodyweight: !o.weighted });
        const text = !o.weighted ? t : (T().aboutWeight.test(t) ? t : T().putDown(t));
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
      const m = isPose ? pose(key) : move(key), o = (isPose ? data().poses : data().moves)[m.info.slug];
      const en = isEn(), parts = [`${sayName(key, isPose)}.`].concat(isPose && !en ? [m.info.caution] : [], o || en ? [m.setup, ...m.cues] : sentences(m.info.cue));
      parts.push(isPose || (o && o.breath) ? m.breath : '', en || REC ? '' : m.info.mistakes, o && o.fix);       // cue và mistakes trong app chỉ có tiếng Việt
      const ok = say(parts.filter(Boolean).flatMap(t => (REC ? [t] : sentences(t, T().clean))), { pri: PRI.TIP, scope: 'read', read: true, calm: !!isPose, ttl: 120000 });
      reading = ok ? key : null;
      return ok;
    }

    return {
      PRI, say, hush, unlock, setHidden, busy, active, est, move, pose, line,
      level, prefs, recorded: !!REC, setVoice, setLang, loadVoices, toggleRead,
      // Câu lẻ do app gọi, để app khỏi giữ lời nói theo từng ngôn ngữ
      sayOn: () => say(T().voiceOn, { scope: 'end' }), saySuperset: name => say(T().superset(sayName(name)), { scope: 'end' }),
      reading: () => reading,
      voices: () => voices.map((v, i) => ({ id: v.voiceURI, label: voiceLabel(v, i), on: v === voice })),
      status: () => (!synth || !Utter ? 'none' : (!voice ? 'novoice' : (fails >= 2 ? 'fail' : 'ok'))),
      test: () => { hush(); return say(T().test[level() === 0 ? 0 : 1], { scope: 'test', ttl: 20000 }); },
      cheerDone: () => say(line('workoutDone'), { scope: 'end', cut: true, ttl: 8000 }),
      restStart, restTick, restAdd, restStop: () => { rest = null; hush('rest'); },
      tempoStart, tempoTick, tempoStop: () => { tempo = null; hush('tempo'); },
      seqStart, seqStep, seqTick, seqDone, seqStop: () => { seq = null; hush('seq'); },
      guide, guiding: () => !!guiding,
    };
  }

  const API = { create, num, numEn, clean, LANGS, LEVELS, PACES, RATES, VOICE_KEY, VOICE_KEY_EN, PACKS: { vi: VI, en: EN } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.COACH = API;
})(typeof window !== 'undefined' ? window : globalThis);
