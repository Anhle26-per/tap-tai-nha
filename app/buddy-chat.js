// Phần trò chuyện của linh thú: hiểu câu người dùng gõ bằng từ khóa, chạy ngay trong máy, không gửi gì lên mạng.
// Dùng: const chat = BuddyChat.create(getCtx); chat.open() / chat.send('chào Tin') trả về { text, anim, ms, chips, set }.
//   anim: động tác linh thú làm khi nói, ms: làm bao lâu (chỉ cần cho động tác tập),
//   chips: nút trả lời nhanh { t: chữ trên nút, v: câu gửi đi, act: việc app phải làm }, set: điều cần nhớ ({ call }).
window.BuddyChat = (() => {
  'use strict';
  const strip = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  const TONE = { oá: 'óa', oà: 'òa', oả: 'ỏa', oã: 'õa', oạ: 'ọa', oé: 'óe', oè: 'òe', oẻ: 'ỏe', oẽ: 'õe', oẹ: 'ọe' };      // "khoẻ" và "khỏe" là một
  const clean = s => ` ${String(s).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}#]+/gu, ' ').trim()} `.replace(/o[áàảãạéèẻẽẹ](?= )/g, m => TONE[m]);
  // Người gõ có dấu thì so có dấu ("đau" khác "đâu"); gõ không dấu thì so không dấu
  const has = (text, pattern) => {
    const whole = pattern[0] === '=', p = (whole ? pattern.slice(1) : pattern).normalize('NFC');      // "=..." là phải khớp cả câu
    const body = ` (?:${strip(text) === text ? strip(p) : p}) `;
    return new RegExp(whole ? `^${body}$` : body, 'u').test(text);
  };

  // Rút lần lượt trong túi đã xáo, hết túi mới lặp lại
  const bags = {};
  const pick = (key, arr) => {
    const b = bags[key] || (bags[key] = { left: [], last: null });
    if (!b.left.length) {
      b.left = arr.map((_, i) => i).sort(() => Math.random() - .5);
      if (arr.length > 1 && b.left[b.left.length - 1] === b.last) b.left.reverse();
    }
    b.last = b.left.pop();
    return arr[b.last];
  };

  const JOKES = [
    'Bạn mình kêu tập bụng để có sáu múi. Mình có sẵn rồi, múi bưởi, vừa ăn xong.',
    'Quả tạ hỏi cái cân: "Sao ai gặp mày cũng buồn vậy?" Cái cân nói: "Tại người ta không chịu bỏ dép ra."',
    'Hôm qua mình chạy bộ được 5 phút. Tại 4 phút đầu là đi tìm đôi giày.',
    'Mình với tấm thảm tập thân lắm. Cứ gặp nhau là nằm.',
    'Có người hỏi plank một phút có lâu không. Mình bảo tùy, bạn đang plank hay đang ngồi xem?',
    'Bánh chưng nói với dưa hành: "Tết này gặp nhau nha." Quả tạ đứng nghe rồi thở dài: "Ra Giêng tới lượt tao."',
    'Mình tập vai xong, giờ gãi sừng cũng phải nhờ người khác.',
    'Mình đặt báo thức dậy tập lúc 5 giờ. Báo thức dậy đúng giờ, mình thì không.',
    'Con ốc sên đi tập tạ. Hỏi sao tới trễ, nó bảo: "Tui phải vác cả nhà theo."',
    'Thằn lằn khoe: "Tao leo tường không cần dây." Mình nói: "Còn tao leo lên giường không cần ai đỡ."',
    'Mình hỏi quả chuối sao cong vậy. Nó nói: "Tại gập bụng nhiều quá."',
    'Cái cân nhà mình lịch sự lắm. Thấy mình bước lên là nó run.',
    'Trứng gà hỏi trứng vịt: "Sao bạn to vậy?" Trứng vịt đáp: "Tui tập đều."',
    'Uống nước nhiều có cái hay là đi bộ nhiều theo. Đi vô nhà vệ sinh.',
    'Leo cầu thang sau buổi tập chân, mình mới biết nhà mình cao cỡ nào.',
  ];
  const RIDDLES = [
    ['Cái gì luôn sắp tới mà không bao giờ tới?', ['Ngày mai', 'Xe buýt', 'Con ốc sên'], 0],
    ['Con gì đập thì sống, không đập thì chết?', ['Con muỗi', 'Con tim', 'Con gián'], 1],
    ['Cái gì của bạn mà người khác dùng nhiều hơn bạn?', ['Cái áo', 'Cái ghế', 'Cái tên'], 2],
    ['Cái gì càng lau thì càng ướt?', ['Khăn lau', 'Cái bàn', 'Cửa kính'], 0],
    ['Bỏ ngoài nướng trong, ăn ngoài bỏ trong. Là gì?', ['Củ khoai', 'Trái bắp', 'Con cá'], 1],
    ['Có cổ mà không có đầu, có tay mà không có ngón?', ['Cái chai', 'Cây dù', 'Cái áo'], 2],
    ['Có răng mà không nhai được gì?', ['Cái lược', 'Cái nồi', 'Cái muỗng'], 0],
    ['Càng tập càng có, bỏ tập thì mất dần. Là gì?', ['Cái ghế', 'Sức khỏe', 'Tiền lẻ'], 1],
    ['Mồm bò mà không phải mồm bò, lại là mồm bò?', ['Con bê', 'Con trâu', 'Con ốc'], 2],
    ['Nhà nào nghe tên đã lạnh mà ai cũng muốn vô lấy tiền?', ['Nhà kho', 'Nhà hàng', 'Nhà băng'], 2],
    ['Cái gì bạn cho đi rồi mà vẫn phải giữ?', ['Lời hứa', 'Cái bánh', 'Tiền lì xì'], 0],
    ['Cái gì càng lấy đi thì càng to ra?', ['Cái túi', 'Cái hố', 'Cái bụng'], 1],
    ['Có mặt mà không có mắt, có kim mà không may vá?', ['Đồng hồ', 'Cái gối', 'Cái cân'], 0],
    ['Trùng trục như con bò thui, chín mắt chín mũi chín đuôi chín đầu?', ['Con bò', 'Con rồng', 'Con cua'], 0],
    ['Đi thì nằm, đứng thì cũng nằm, mà nằm thì lại đứng?', ['Bàn chân', 'Cái gối', 'Cái mũi'], 0],
  ];
  // Chạm vào từng chỗ trên người
  const TOUCH = {
    head: [['Xoa đầu đã ghê!', 'petted'], ['Ừm, chỗ đó đó.', 'petted'], ['Rối tóc mình rồi nè!', 'laugh']],
    horn: [['Sừng thiệt đó, hông phải gắn đâu.', 'shake'], ['Nhẹ tay, mới đánh bóng sáng nay.', 'look'], ['Gõ cốc cốc, ai đó?', 'curious']],
    ear: [['Nhột lỗ tai!', 'earflick'], ['Nói nhỏ thôi, mình nghe rõ mà.', 'earflick']],
    nose: [['Ắt... ắt... xì!', 'sneeze'], ['Hắt xì! Ai nhắc mình vậy?', 'sneeze']],
    cheek: [['Đừng véo má mà!', 'shy'], ['Má mình phúng phính hông?', 'shy'], ['Coi chừng lệch kính!', 'shake']],
    belly: [['Há há, nhột quá!', 'tickle'], ['Thôi thôi, cười đau bụng!', 'tickle'], ['Bụng này toàn bánh chưng.', 'tickle']],
    tail: [['Ê, đuôi của mình!', 'startle'], ['Ai kéo đuôi đó?', 'startle'], ['Lửa mát thôi, mà đừng kéo.', 'startle']],
    foot: [['Nhột lòng bàn chân!', 'hop'], ['Móng mới sơn vàng đó.', 'look'], ['Đạp xe hông? Mình có bốn chân.', 'hop']],
  };
  const DIZZY = ['Từ từ, mình chóng mặt!', 'Thấy sao bay vòng vòng rồi nè.'];
  // Món ăn: câu nói khi ăn xong và động tác theo sau
  const FOODS = {
    banhchung: { name: 'Bánh chưng', say: ['Bánh chưng! Tết tới sớm rồi!', 'Dẻo thơm, thêm miếng dưa hành nữa.'], then: 'dance' },
    melon: { name: 'Dưa hấu', icon: '🍉', say: ['Mát rượi!', 'Nuốt luôn hột rồi, có sao hông?'] },
    banana: { name: 'Chuối', icon: '🍌', say: ['Ăn chuối trước buổi tập là đúng bài.', 'Vỏ để đâu cho khỏi trượt đây?'] },
    chicken: { name: 'Đùi gà', icon: '🍗', say: ['Đủ đạm rồi nha!', 'Giòn rụm!'], then: 'flex' },
    milk: { name: 'Sữa', icon: '🥛', say: ['Ực ực, có ria trắng chưa?', 'Uống sữa cho sừng chắc.'] },
    chili: { name: 'Ớt', icon: '🌶️', say: ['CAY! Nước, nước!', 'Bạn chơi mình hả!'], eat: 'spicy' },
  };
  const FULL = ['No căng rồi, để lát nữa nha.', 'Bụng tròn vo rồi nè, hông nhét nổi.'];
  const SLEEPY = ['Khò... năm phút nữa thôi...', 'Ưm... đừng chọc mà...'];
  const WAKE = ['Oáp... ai kêu mình đó?', 'Dậy rồi dậy rồi! Mơ thấy bánh chưng.'];
  const TRICKS = [
    ['nhảy múa|múa|nhảy đi|nhảy nhót|quẩy|nhảy', 'dance', 'Nhạc lên! Lắc cái đuôi nè.'], ['lộn nhào|nhào lộn|lộn', 'flip', 'Coi nè, hấp!'],
    ['xoay|quay vòng|xoay vòng', 'spin', 'Chóng mặt quá nhưng vui.'], ['đập tay|high five', 'highfive', 'Đập tay cái nào!'],
    ['gồng|khoe cơ|cơ bắp', 'flex', 'Thấy bắp tay mình chưa?'], ['cười đi|cười', 'laugh', 'Hí hí hí!'], ['nháy mắt', 'wink', 'Nháy riêng với bạn thôi đó.'],
    ['vẫy tay|vẫy', 'wave', 'Mình đây nè!'], ['hít đất|chống đẩy', 'pushup', 'Đếm giùm mình nha, một, hai...'], ['squat|ngồi xổm', 'squat', 'Lưng thẳng, mông ra sau nè.'],
    ['kéo xà|hít xà', 'pullup', 'Hây da, lên!'], ['burpee', 'burpee', 'Bài này mình cũng ngán, mà vì bạn đó.'], ['plank', 'plank', 'Giữ... giữ... run quá.'],
  ];
  const DARES = [
    ['Mười cái squat, mình làm cùng luôn.', 'squat', 28000], ['Tám cái hít đất. Chống gối cũng tính nha.', 'pushup', 24000],
    ['Hai mươi cái bật nhảy, khởi động cho tỉnh người.', 'jack', 22000], ['Plank hai mươi giây thôi, mình giữ chung.', 'plank', 20000],
  ];
  const HANDS = ['Búa', 'Kéo', 'Bao'];

  const c = (t, v, act) => ({ t, v: v || t, ...(act ? { act } : {}) });
  const HOME = () => [c('Làm trò đi'), c('Kể chuyện cười'), c('Oẳn tù tì'), c('Đố vui'), c('Thách mình đi'), c('Đoán số'), c('Hôm nay tập gì?'), c('Mình hơi mệt')];
  const FEEL = () => [c('Mình vui'), c('Mình hơi mệt'), c('Mình buồn'), c('Mình lười quá')];

  function create(getCtx) {
    let game = null;                 // trò đang chơi: { k: 'rps' | 'riddle' | 'guess' | 'dare', ... }
    const say = (text, anim, chips, more) => ({ text, anim: anim || 'look', chips: chips || HOME(), ...more });

    // ---------- Chuyện buổi tập ----------
    function plan(x) {
      const go = x.canGo ? [c('Vào buổi tập', '', 'go')] : [];
      if (x.status === 'rest') return say(`Hôm nay là ngày nghỉ. ${x.next ? `Buổi tới là ${x.next}.` : ''} Nghỉ cũng là lúc cơ lớn lên đó.`.replace(/  +/g, ' '), 'stretch');
      if (x.status === 'skipped') return say('Hôm nay bạn đã xin nghỉ rồi. Nghỉ cho khỏe, mai mình tập tiếp.', 'wink');
      if (x.status === 'done') return say(`Buổi ${x.title} xong rồi mà! Giờ chỉ việc ăn no, ngủ sớm.`, 'cheer');
      if (x.status === 'progress') return say(`Đang tập dở buổi ${x.title}, còn ${x.leftItems} mục nữa thôi. Vào làm nốt nha?`, 'flex', [...go, c('Nghỉ chút đã'), c('Kể chuyện cười')]);
      if (x.status === 'todo') return say(`Hôm nay là buổi ${x.title}. Khởi động xong là mình tập chung với bạn liền.`, 'flex', [...go, c('Lát nữa tập'), c('Mình lười quá')]);
      return say('Hôm nay chưa có lịch tập. Bạn vào mục Thêm để tạo lịch mới nha.', 'curious');
    }
    const water = x => {
      const left = x.waterGoal - x.water;
      return left > 0 ? say(x.water ? `Hôm nay bạn uống ${x.water} ml rồi, còn ${left} ml nữa là đủ.` : `Hôm nay chưa ghi ngụm nước nào hết. Mục tiêu là ${x.waterGoal} ml, làm một ly đi!`, 'look', [c('Mình vừa uống 250 ml', '#drank', 'water'), c('Để lát nữa'), c('Kể chuyện cười')])
        : say(`Đủ ${x.waterGoal} ml rồi, giỏi ghê!`, 'highfive');
    };
    const food = x => {
      const left = x.proteinGoal - x.protein;
      return left > 0 ? say(`Còn ${left} g đạm nữa là đủ hôm nay. Trứng, ức gà, cá, đậu hũ, món nào có sẵn thì ăn món đó.`, 'curious') : say('Đủ đạm rồi! Giờ ăn thêm rau với trái cây cho cân bằng nha.', 'cheer');
    };

    // ---------- Trò chơi ----------
    const rps = first => { game = { k: 'rps', me: 0, you: 0 }; return say(first || 'Oẳn tù tì! Bạn ra gì nè?', 'hop', HANDS.map(h => c(h))); };
    function rpsTurn(i) {
      const mine = Math.floor(Math.random() * 3), r = (mine - i + 3) % 3;      // 0 hòa, 1 bạn thắng (búa > kéo > bao > búa), 2 mình thắng
      if (r === 1) game.you++; if (r === 2) game.me++;
      const score = `Bạn ${game.you}, mình ${game.me}.`;
      const end = game.you === 3 || game.me === 3, chips = [...HANDS.map(h => c(h)), c('Thôi nghỉ chơi')];
      const head = `Mình ra ${HANDS[mine].toLowerCase()}.`;
      if (end) {
        const won = game.you === 3; game = null;
        return say(`${head} ${score} ${won ? 'Bạn thắng rồi, mình lộn nhào chịu thua nè!' : 'Mình thắng! Bạn thua thì uống một ngụm nước nha.'}`, won ? 'flip' : 'dance', [c('Chơi lại', 'Oẳn tù tì'), c('Đố vui'), c('Đoán số')]);
      }
      return r === 0 ? say(`${head} Hòa, ra lại!`, 'laugh', chips) : r === 1 ? say(`${head} Bạn thắng ván này. ${score}`, 'shake', chips) : say(`${head} Mình thắng ván này. ${score}`, 'cheer', chips, { ms: 1900 });
    }
    const riddle = () => { const [q, a, k] = pick('riddle', RIDDLES); game = { k: 'riddle', a, ok: k }; return say(`Đố bạn: ${q}`, 'curious', [...a.map(t => c(t)), c('Chịu thua')]); };
    const guess = () => { game = { k: 'guess', n: 1 + Math.floor(Math.random() * 20), tries: 0 }; return say('Mình nghĩ một số từ 1 đến 20. Bạn đoán đi, gõ số vô nha.', 'wink', [5, 10, 15].map(n => c(String(n))).concat(c('Thôi nghỉ chơi'))); };
    const dare = () => { const [t, a, ms] = pick('dare', DARES); game = { k: 'dare' }; return say(t, a, [c('Xong rồi!', '#dared'), c('Đổi thử thách', 'Thách mình đi'), c('Để khi khác', 'Thôi nghỉ chơi')], { ms }); };

    function play(text) {
      if (has(text, 'thôi|thôi nghỉ chơi|nghỉ chơi|không chơi nữa|hông chơi nữa|dừng')) { game = null; return say('Ok, chơi vui ghê. Giờ làm gì nữa đây?', 'laugh'); }
      if (game.k === 'rps') {
        const i = HANDS.findIndex(h => has(text, h.toLowerCase()));
        if (i >= 0) return rpsTurn(i);
      } else if (game.k === 'riddle') {
        const ans = game.a[game.ok], i = game.a.findIndex(t => clean(t) === text || strip(clean(t)) === text), more = [c('Câu khác', 'Đố vui'), c('Oẳn tù tì'), c('Làm trò đi')];
        if (has(text, 'chịu thua|chịu|không biết|hông biết|bí')) { game = null; return say(`Đáp án là ${ans.toLowerCase()} đó!`, 'laugh', more); }
        if (i === game.ok) { game = null; return say(`Đúng rồi, ${ans.toLowerCase()}! Bạn lanh quá.`, 'highfive', more); }
        if (i >= 0) return say('Hông phải. Thử lại nè.', 'shake', [...game.a.filter((_, j) => j !== i).map(t => c(t)), c('Chịu thua')]);
      } else if (game.k === 'guess') {
        const m = text.match(/ (\d{1,3}) /);
        if (m) {
          const v = +m[1]; game.tries++;
          if (v === game.n) { const t = game.tries; game = null; return say(`Trúng phóc! Số ${v}, bạn đoán ${t} lần.`, 'dance', [c('Chơi lại', 'Đoán số'), c('Đố vui'), c('Oẳn tù tì')]); }
          return say(v < game.n ? `Lớn hơn ${v}.` : `Nhỏ hơn ${v}.`, v < game.n ? 'hop' : 'shake', [c('Thôi nghỉ chơi')]);
        }
      } else if (has(text, '#dared|xong|xong rồi|rồi')) { game = null; return say('Quá đã! Đập tay cái coi.', 'highfive', [c('Thách tiếp', 'Thách mình đi'), c('Kể chuyện cười'), c('Hôm nay tập gì?')]); }
      return null;                                    // nói sang chuyện khác thì trả lời như thường, trò chơi vẫn chờ
    }

    // ---------- Hiểu câu nói ----------
    function send(raw) {
      const x = getCtx(), text = clean(raw), you = x.call || 'bạn';
      // Chuyện an toàn luôn xét trước
      if (has(text, '(?:mình|tui|tôi|em|tớ) (?:chỉ )?muốn chết|muốn chết (?:đi|quách|cho rồi|cho xong|thôi)|muốn biến mất|tự tử|không muốn sống(?: nữa)?|hông muốn sống(?: nữa)?|chán sống|tự làm đau(?: mình)?') || has(text, '=muốn chết')) { game = null; return say('Mình lo cho bạn lắm. Chuyện này mình không giúp đủ được, bạn gọi ngay cho một người bạn tin, hoặc gọi 115 nếu đang nguy hiểm nha. Đừng ở một mình lúc này.', 'look', [c('Mình ổn hơn rồi')]); }
      if (has(text, 'đau ngực|tức ngực|khó thở|chóng mặt|choáng|choáng váng|ngất|sắp ngất|xỉu')) { game = null; return say('Dừng tập ngay, ngồi xuống thở chậm và nhờ người bên cạnh để ý giùm. Đau ngực, khó thở hay choáng mà không bớt liền thì gọi 115.', 'look', [c('Mình đỡ rồi'), c('Mình nghỉ hôm nay')]); }
      if (has(text, 'mình ổn hơn rồi|mình đỡ rồi|đỡ rồi|ổn hơn rồi|hết đau rồi')) return say('May quá. Hôm nay cứ nhẹ nhàng thôi, còn thấy lạ thì đi khám nha.', 'wave');

      if (game) { const g = play(text); if (g) return g; }

      const nm = String(raw).normalize('NFC').match(/(?:(?:gọi|goi) (?:tui|tôi|toi|mình|minh|tớ|em|anh|chị|tao) (?:là|la)|(?:tui|tôi|toi|mình|minh|tớ|em|anh|chị|tao) (?:tên|ten)(?: (?:là|la))?|(?:tên|ten) (?:tui|tôi|toi|mình|minh|tớ|em|anh|chị|tao)(?: (?:là|la))?)\s+([\p{L}\p{N} ]{1,30})/iu);
      if (nm && !/^(gì|gi|chi|là gì|la gi)( |$)/i.test(nm[1].trim())) {
        const call = nm[1].trim().replace(/\s+(nha|nhé|nhe|á|đó|nè|đi|ạ)$/iu, '').split(/\s+/).reduce((o, w) => (`${o} ${w}`.trim().length <= 14 ? `${o} ${w}`.trim() : o), '');
        if (call) return say(`Nhớ rồi nha, ${call}! Tên nghe thân ghê.`, 'highfive', FEEL(), { set: { call } });
      }

      const R = [
        ['#drank', () => { const y = getCtx(); return say(y.water >= y.waterGoal ? 'Ực ực! Vậy là đủ nước hôm nay rồi.' : `Ghi rồi nha! Còn ${y.waterGoal - y.water} ml nữa.`, 'cheer', null, { ms: 1900 }); }],
        ['oẳn tù tì|kéo búa bao|búa kéo bao', () => rps()], ['đố vui|đố mình|đố|câu đố|câu khác', riddle], ['đoán số', guess], ['thách mình(?: đi)?|thử thách|thách|thách đấu|đổi thử thách', dare],
        ['chơi|chơi game|trò chơi|chơi gì|chán|chán quá|buồn chán|rảnh', () => say('Chơi gì đây? Mình rành mấy trò này nè.', 'hop', [c('Oẳn tù tì'), c('Đố vui'), c('Đoán số'), c('Thách mình đi')])],
        ['làm trò|làm trò đi|diễn|biểu diễn|trò khác|trò gì', () => { const [, a, t] = pick('trick', TRICKS); return say(t, a, [c('Trò khác'), c('Nhảy đi'), c('Lộn nhào'), c('Gồng cơ'), c('Hít đất'), c('Đập tay')], { ms: 5200 }); }],
        ['buồn cười|chuyện cười|kể chuyện|kể chuyện cười|chuyện khác|hài|tấu hài', () => say(pick('joke', JOKES), 'laugh', [c('Chuyện khác'), c('Hông vui gì hết'), c('Đố vui'), c('Làm trò đi')])],
        ['(?:hông|không|ko) vui gì hết|dở ẹc|nhạt|nhạt quá', () => say(pick('flat', ['Trời ơi, để mình lộn nhào chuộc lỗi.', 'Nhạt thì chấm thêm muối. Mình có câu khác nè.', 'Ghi nhận. Mình về tập kể chuyện thêm.']), 'flip', [c('Chuyện khác'), c('Đố vui'), c('Làm trò đi')])],

        ['tên (?:mình|tui|tôi|em|anh|chị) là gì|nhớ tên (?:mình|tui|tôi|em|anh|chị).*', () => (x.call ? say(`Bạn là ${x.call} chứ ai!`, 'highfive') : say('Bạn chưa nói mà. Gõ "gọi mình là..." rồi tên bạn, mình nhớ liền.', 'curious'))],
        ['buồn ngủ|ngủ|mất ngủ|không ngủ được|ngủ không được|khó ngủ|ngủ ngon|đi ngủ|thức khuya', () => say(x.h >= 20 || x.h < 5 ? `Khuya rồi, cất điện thoại đi ${you} ơi. Ngủ ngon nha, mai gặp.` : 'Buồn ngủ thì chợp mắt 20 phút thôi, ngủ lâu quá tối khó ngủ lắm.', x.h >= 20 || x.h < 5 ? 'sleep' : 'yawn', null, { ms: 6000 })],
        ['khỏe không|khỏe hông|sao rồi|ổn không|đang làm gì|làm gì đó|làm gì vậy', () => say(pick('how', ['Mình khỏe re, vừa tập đuôi xong. Còn bạn sao rồi?', 'Đang ngồi chờ bạn nói chuyện nè. Hôm nay bạn sao?', 'Mình đang đếm vảy, tới cái thứ 48 thì bạn gọi. Bạn ổn hông?']), 'curious', FEEL())],
        ['bệnh|bị bệnh|bị ốm|ốm rồi|sốt|bị cảm|cảm cúm|cảm lạnh|cúm|đau đầu|đau bụng', () => say('Bệnh thì nghỉ tập hẳn nha, uống nước ấm rồi ngủ. Khỏe lại mình tập tiếp, lịch dời được mà. Sốt cao hay lâu hết thì đi khám.', 'look', [c('Mình nghỉ hôm nay'), c('Kể chuyện cười')])],
        ['(?:bạn|lân|tin|mày|em) (?:có |đang )?(?:buồn|mệt|chán|đói|khát|lười|cô đơn|giận|đau)(?: \\S+){0,2} (?:không|hông|hả|chưa|ko)', () => say(pick('self', ['Có bạn ở đây thì mình ổn hết.', 'Hơi hơi, mà bạn chơi với mình là hết liền.', 'Hông sao, mình khỏe re. Còn bạn?']), 'wink', FEEL())],
        ['(?:hết|không|hông|ko|chẳng|đâu có|chưa)(?: (?:còn|có|bị|thấy|hề|phải|quá|hơi)){0,2} (?:buồn|mệt|đau|nhức|chán|stress|căng thẳng|lo|giận|bực|đói|khát|lười|nản)(?: \\S+)*', () => say(pick('fine', ['Vậy là ngon lành rồi!', 'Nghe vậy mình yên tâm.', 'Tốt quá, giữ phong độ nha.']), 'highfive')],
        ['(?:không|hông|ko|chẳng|chưa) (?:được )?(?:khỏe|ổn|vui)', () => say(pick('notok', ['Vậy hả... Kể mình nghe được hông? Hay ngồi chơi chút cho khuây.', 'Có mình đây. Uống miếng nước, thở chậm vài hơi, rồi mình làm trò cho coi.']), 'look', [c('Mình mệt'), c('Mình buồn'), c('Làm trò đi'), c('Ngồi chung thôi')])],
        ['đau|nhức|chấn thương|trật|bong gân|đau (?:lưng|vai|gối|cổ tay|cổ|tay|chân)', () => say('Đau nhói thì dừng bài đó liền, đừng ráng. Trong buổi tập có nút "Đổi bài" để chọn bài khác. Đau quá vài ngày thì đi khám nha.', 'look', [...(x.canGo ? [c('Vào buổi tập', '', 'go')] : []), c('Mình nghỉ hôm nay'), c('Kể chuyện cười')])],
        ['mệt|mệt quá|hơi mệt|đuối|kiệt sức|oải|uể oải', () => say(pick('tired', ['Mệt thì nghỉ, hông ai trách đâu. Ngồi đây thở với mình: hít vào bốn giây, thở ra sáu giây.', `Hôm nay ${you} vất vả rồi. Uống miếng nước, duỗi lưng cái nha.`, 'Mệt vừa thì tập nhẹ hơn, mệt nhiều thì ngủ sớm. Cả hai đều được tính là chăm mình.']), 'stretch', [c('Kể chuyện cười'), c('Uống nước'), c('Mình nghỉ hôm nay'), ...(x.canGo ? [c('Tập nhẹ thôi', 'Hôm nay tập gì?')] : [])])],
        ['nghỉ hôm nay|mình nghỉ hôm nay|nghỉ chút(?: đã)?|để lát(?: nữa)?|lát nữa(?: tập)?|để khi khác', () => say('Ok, mình chờ. Khi nào sẵn sàng thì gọi, mình ở đây hoài à.', 'wink')],
        ['buồn|buồn quá|khóc|cô đơn|tủi thân|thất tình|chia tay', () => say(pick('sad', [`Lại đây ngồi với mình. ${x.call ? `${x.call} à, ` : ''}có chuyện gì kể mình nghe, mình hông mách ai đâu.`, 'Buồn thì cứ buồn một chút, hông sao. Mình ngồi đây với bạn.', 'Ôm cái đuôi mình nè, ấm lắm. Chừng nào đỡ thì mình làm trò cho coi.']), 'look', [c('Làm trò đi'), c('Kể chuyện cười'), c('Ngồi chung thôi')])],
        ['ngồi chung(?: thôi)?', () => say('Ừ, ngồi chung. Hông cần nói gì hết.', 'idle')],
        ['stress|căng thẳng|áp lực|lo|lo lắng|lo quá|deadline|bận|bận quá', () => say(pick('stress', ['Thả vai xuống nào. Hít vô bằng mũi bốn giây, thở ra bằng miệng sáu giây, làm năm lần với mình.', 'Việc nào nhỏ nhất thì làm trước. Xong một cái là nhẹ đầu liền.', 'Đi một vòng quanh nhà năm phút rồi quay lại, đầu óc sáng hơn á.']), 'stretch', [c('Kể chuyện cười'), c('Đoán số'), c('Làm trò đi')])],
        ['lười|lười quá|làm biếng|hông muốn tập|không muốn tập|ngán tập|nản|bỏ cuộc', () => say(pick('lazy', ['Giao kèo nha: làm đúng một mục thôi. Xong mà vẫn lười thì nghỉ, mình ký giấy phép.', 'Mình cũng lười, sừng nặng quá trời. Hay hai đứa làm mười cái squat rồi tính?', `Tập được ${x.n} buổi rồi đó, hông phải ai cũng làm được đâu.`]), 'yawn', [...(x.canGo ? [c('Vào buổi tập', '', 'go')] : []), c('Thách mình đi'), c('Để khi khác', 'Lát nữa tập')])],
        ['giận|bực|bực mình|tức|tức quá|cáu', () => say('Ai chọc bạn vậy? Đấm gió vài cái cho hả đi, mình đứng né.', 'shake', [c('Thách mình đi'), c('Kể chuyện cười'), c('Làm trò đi')])],
        ['mình vui|vui|vui quá|hạnh phúc|tuyệt|tuyệt vời|khỏe|khỏe re|yeah|hôm nay vui', () => say(pick('glad', ['Nghe là muốn nhảy luôn!', 'Vui lây luôn. Kể mình nghe có gì vui đi!', 'Giữ nguyên cái vui đó nha, mình nhảy ăn mừng.']), 'dance')],
        ['mập|béo|ốm|gầy|xấu|tự ti', () => say(`Thân mình nào cũng đáng được chăm. ${x.n ? `Bạn đã tập ${x.n} buổi, vậy là đang làm tốt rồi.` : 'Mình đi từng chút một, hông cần so với ai.'}`, 'highfive')],

        ['(?:hôm nay |nay |bữa nay )?tập (?:gì|bài gì|bài nào)|lịch(?: tập)?(?: hôm nay)?|buổi (?:nay|tập)|hôm nay (?:có gì|tập)', () => plan(x)],
        ['tết', () => say(x.tet > 0 ? `Còn ${x.tet} ngày nữa là Tết. Mình đang để dành bụng ăn bánh chưng nè.` : 'Tết rồi! Chúc bạn năm mới khỏe re, ăn no ngủ kỹ.', x.tet > 0 ? 'hop' : 'dance')],
        ['uống nước|nước|khát|khát nước', () => water(x)], ['đói|ăn|ăn gì|đạm|protein|đồ ăn|bữa (?:sáng|trưa|tối)', () => food(x)],
        ['cấp mấy|cấp|lên cấp|level|bao nhiêu buổi|mấy buổi', () => say(`Mình đang cấp ${x.level}, bạn đã tập ${x.n} buổi. Thêm ${x.left} buổi nữa là mình lên cấp.`, 'flex')],

        ...TRICKS.map(([p, a, t]) => [p, () => say(t, a, [c('Trò khác'), c('Nhảy đi'), c('Lộn nhào'), c('Xoay vòng'), c('Đập tay')], { ms: 5200 })]),
        ['thương|yêu|iu|thích bạn|cưng|dễ thương|đáng yêu|cute|nhớ (?:bạn|lân|tin|mày)', () => say(pick('love', ['Ngại quá à, đuôi mình bốc lửa luôn rồi nè.', `Mình cũng thương ${you} nhiều!`, 'Nói vậy là mình đi theo bạn tới Tết luôn đó.']), 'wink')],
        ['giỏi|giỏi quá|hay quá|đỉnh|xịn|ngầu', () => say('Hehe, có bạn khen là mình khỏe gấp đôi.', 'flex')],
        ['cảm ơn|cám ơn|thank|thanks|tks', () => say('Có gì đâu, bạn tập với mình là mình vui rồi.', 'highfive')],
        ['xin lỗi|sorry', () => say('Hông sao hết trơn, đập tay làm hòa nha.', 'highfive')],
        ['tạm biệt|bye|bai|bái bai|đi đây|hẹn gặp lại', () => say(`Bái bai ${you}! Nhớ quay lại chơi với mình nha.`, 'wave')],
        ['(?:bạn|mày|em|lân|tin|ngươi) (?:là|tên)(?: là)? (?:ai|gì|con gì).*|tên gì|là ai|con gì vậy', () => say(`Mình là ${x.name}, kỳ lân nhỏ ở trong app này. Mình tập chung với bạn, rảnh thì làm trò cho bạn cười.`, 'wave')],
        ['trí tuệ nhân tạo|chatgpt|robot|bot|người thật|người máy', () => say('Mình là linh thú sống trong điện thoại của bạn. Mình trả lời được những chuyện quen thôi, bù lại không cần mạng và chuyện tụi mình không gửi đi đâu hết.', 'curious')],
        ['làm được gì|biết làm gì|giúp gì|giúp', () => say('Mình biết làm trò, kể chuyện cười, chơi oẳn tù tì, đố vui, đoán số, nhắc nước với đạm, và nói hôm nay tập gì.', 'hop')],
        ['chào|hello|hi|hey|alo|ê|lô|chào buổi (?:sáng|trưa|chiều|tối)', () => greet(x)],
        ['=(?:ừ|ừm|ờ|ok|oke|okie|được|dạ|vâng|có|rồi)(?: (?:nha|đó|luôn|á))?', () => say(pick('ok', ['Rồi, giờ mình làm gì nữa đây?', 'Ok luôn. Bạn chọn đi, mình theo.', 'Hihi, vậy chơi tiếp hông?']), 'wink')],
        ['=(?:không|hông|ko|khỏi|thôi)(?: (?:nha|đâu|cần))?', () => say('Ok, vậy thôi. Mình ngồi đây chơi, cần gì thì kêu.', 'look')],
        ['haha.*|hihi.*|hehe.*|kaka.*|lol', () => say('Thấy bạn cười là mình lời rồi!', 'laugh', [c('Chuyện khác'), c('Đố vui'), c('Làm trò đi')])],
        ['ngu|dốt|khùng|điên|đồ ngốc|ghét', () => say('Ui, đau lòng con lân. Thôi mình làm trò cho bạn hết quạu nha.', 'shake', [c('Làm trò đi'), c('Xin lỗi nha'), c('Kể chuyện cười')])],
      ];
      for (const [p, f] of R) if (has(text, p)) return f();
      return say(pick('lost', ['Câu này mình chưa hiểu, sừng mình hơi nhỏ. Mà mình biết mấy cái này nè.', 'Hmm, mình nghe mà chưa rành chuyện đó. Mình chơi cái khác nha?', 'Mình chỉ hiểu chuyện quen thôi à. Bạn thử bấm một nút bên dưới coi.']), 'curious');
    }

    function greet(x) {
      const hi = x.h < 5 ? 'Khuya vậy mà còn thức hả' : x.h < 11 ? 'Chào buổi sáng' : x.h < 14 ? 'Trưa rồi, ăn cơm chưa' : x.h < 18 ? 'Chiều rồi nè' : 'Chào buổi tối';
      const ask = /thức|chưa/.test(hi) ? '?' : '!';
      const tail = x.status === 'done' ? 'Nay tập xong rồi, giỏi dữ. Giờ chơi gì đây?' : x.status === 'progress' ? `Đang tập dở, còn ${x.leftItems} mục đó.` : x.status === 'rest' ? 'Nay ngày nghỉ, tha hồ chơi với mình.' : 'Hôm nay bạn sao rồi?';
      return say(`${hi}${x.call ? ` ${x.call}` : ''}${ask} ${tail}`, 'wave', x.status === 'done' || x.status === 'rest' ? HOME() : [...FEEL(), c('Làm trò đi'), c('Hôm nay tập gì?')]);
    }
    return { send, open: () => { game = null; return greet(getCtx()); } };
  }

  const touch = zone => { const [text, anim] = pick(`touch-${zone}`, TOUCH[zone]); return { text, anim }; };
  // n: đã ăn mấy món liền nhau. Ăn no thì từ chối, tiêu dần theo thời gian (app lo phần đếm)
  function feed(id, n) {
    const f = FOODS[id];
    if (n >= 6) return { text: pick('full', FULL), anim: 'full', ate: false };
    return { text: pick(`feed-${id}`, f.say), anim: f.eat || 'eat', then: f.then || '', ate: true };
  }
  const line = k => pick(k, { dizzy: DIZZY, sleepy: SLEEPY, wake: WAKE }[k]);

  // Câu tự nói trong bong bóng ở màn Hôm nay, kèm một trò
  function chatter(x) {
    const L = [
      ['Bấm "Chơi" đi, mình rảnh lắm.', 'wave'], ['Coi mình lộn nhào nè!', 'flip'], ['Chơi oẳn tù tì hông?', 'hop'], ['Gãi sừng giùm mình cái.', 'shake'],
      ['Hôm nay bạn cười chưa?', 'laugh'], ['Đuôi mình phát sáng đẹp hông?', 'spin'], ['Nhạc lên là mình quẩy liền.', 'dance'], ['Mình có câu đố khó lắm nha.', 'curious'], ['Đập tay cái coi!', 'highfive'],
    ];
    if (x.water < x.waterGoal) L.push(['Uống miếng nước nha?', 'look']);
    if (x.tet > 0) L.push([`${x.tet} ngày nữa Tết, nôn quá!`, 'hop']);
    if (x.left === 1) L.push(['Một buổi nữa là mình lên cấp!', 'flex']);
    if (x.h >= 22 || x.h < 5) L.push(['Khuya rồi, ngủ thôi bạn ơi.', 'yawn']);
    if (x.status === 'todo') L.push(['Khi nào tập thì kêu mình nha.', 'flex'], ['Bụng mình sẵn sàng tập rồi đó.', 'stretch']);
    if (x.status === 'done') L.push(['Nay tụi mình đỉnh thiệt.', 'flex']);
    const [text, anim] = pick(`chatter${L.length}`, L);
    return { text, anim };
  }
  return { create, chatter, touch, feed, line, FOODS, ZONES: Object.keys(TOUCH) };
})();
