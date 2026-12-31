// Basit, yaklaşık Türkçe (ve genel Latin) isim -> katakana çevirici.
// Eğlence/pazarlama amaçlı; resmi bir transliterasyon standardı değildir (sayfada belirtilir).
// Dönüş: { kana, exact }. exact=true: sözlükten (doğrulanmış), exact=false: kurallardan (yaklaşık, düzeltilebilir).

// Yaygın İngilizce isimler: yazım-okunuş uyuşmadığı için harf kurallarıyla değil, sabit sözlükle.
window.RG_EN_NAME_DICT = {
  jonathan: 'ジョナサン', michael: 'マイケル', emily: 'エミリー', sophie: 'ソフィー', chloe: 'クロエ',
  george: 'ジョージ', charlotte: 'シャーロット', william: 'ウィリアム', thomas: 'トーマス', jose: 'ホセ', 'josé': 'ホセ',
  james: 'ジェームズ', john: 'ジョン', robert: 'ロバート', david: 'デイビッド', richard: 'リチャード',
  mary: 'メアリー', patricia: 'パトリシア', jennifer: 'ジェニファー', linda: 'リンダ', elizabeth: 'エリザベス',
  susan: 'スーザン', jessica: 'ジェシカ', sarah: 'サラ', karen: 'カレン', nancy: 'ナンシー',
  lisa: 'リサ', betty: 'ベティ', margaret: 'マーガレット', anna: 'アンナ', emma: 'エマ',
  olivia: 'オリビア', isabella: 'イザベラ', sophia: 'ソフィア', mia: 'ミア', daniel: 'ダニエル',
  matthew: 'マシュー', anthony: 'アンソニー', christopher: 'クリストファー', joseph: 'ジョセフ', andrew: 'アンドリュー',
  joshua: 'ジョシュア', ryan: 'ライアン', nicholas: 'ニコラス', alexander: 'アレクサンダー', benjamin: 'ベンジャミン',
  samuel: 'サミュエル', jack: 'ジャック', henry: 'ヘンリー', nathan: 'ネイサン',
  steven: 'スティーブン', stephen: 'スティーブン', kevin: 'ケビン', brian: 'ブライアン', edward: 'エドワード',
  timothy: 'ティモシー', ronald: 'ロナルド', jason: 'ジェイソン', jeffrey: 'ジェフリー', gary: 'ゲーリー',
  eric: 'エリック', larry: 'ラリー', justin: 'ジャスティン', scott: 'スコット', brandon: 'ブランドン',
  frank: 'フランク', gregory: 'グレゴリー', raymond: 'レイモンド', dennis: 'デニス', jerry: 'ジェリー',
  tyler: 'タイラー', aaron: 'アーロン', adam: 'アダム', zachary: 'ザカリー', kyle: 'カイル', walter: 'ウォルター',
  peter: 'ピーター', patrick: 'パトリック', sean: 'ショーン', victoria: 'ビクトリア', julia: 'ジュリア',
  grace: 'グレース', hannah: 'ハンナ', natalie: 'ナタリー', zoe: 'ゾーイ', lily: 'リリー', ella: 'エラ',
  amelia: 'アメリア', abigail: 'アビゲイル', madison: 'マディソン', ashley: 'アシュリー', samantha: 'サマンサ',
  rachel: 'レイチェル', amanda: 'アマンダ', stephanie: 'ステファニー', nicole: 'ニコール', rebecca: 'レベッカ',
  laura: 'ローラ', michelle: 'ミシェル', kimberly: 'キンバリー', amy: 'エイミー', catherine: 'キャサリン',
  katherine: 'キャサリン'
};

// En yaygın Türkçe isimler: Türkçe fonetik olduğu için çoğu kural motoruyla doğru çıkıyor, ama burada sabitlenip
// test edilmiş (tests/katakana.test.mjs) ve japonca-icerik-denetimi skill'iyle gözden geçirilmiş durumda; böylece
// yaygın bir isim yazılınca sayfada "(yaklaşık okunuş)" uyarısı çıkmıyor. "ğ" geçen birkaç isim (Oğuz, Doğan, Yağmur,
// Yiğit, Çağlar) ve Süleyman/Recep gibi kural motorunun yanıltıcı olduğu birkaç yerleşik tarihi isim kasıtlı dışarıda
// bırakıldı/düzeltildi — anadil kontrolü olmadan "kesin" diye işaretlenmedi.
window.RG_TR_NAME_DICT = {
  ahmet: 'アフメト', mehmet: 'メフメト', mustafa: 'ムスタファ', ali: 'アリ', 'hüseyin': 'ヒュセイン', hasan: 'ハサン',
  ibrahim: 'イブラヒム', mahmut: 'マフムト', osman: 'オスマン', yusuf: 'ユスフ', murat: 'ムラト', 'ömer': 'オメル',
  emre: 'エムレ', burak: 'ブラク', can: 'ジャン', cem: 'ジェム', kemal: 'ケマル', kaan: 'カアン', arda: 'アルダ',
  berk: 'ベルク', onur: 'オヌル', serkan: 'セルカン', hakan: 'ハカン', 'barış': 'バルシュ', tolga: 'トルガ',
  kerem: 'ケレム', furkan: 'フルカン', 'gökhan': 'ギョクハン', selim: 'セリム', yasin: 'ヤスィン', eren: 'エレン',
  deniz: 'デニズ', ege: 'エゲ', alp: 'アルプ', enes: 'エネス', fatih: 'ファティフ', erdem: 'エルデム',
  volkan: 'ヴォルカン', 'tarık': 'タルク', tuncay: 'トゥンジャイ', cengiz: 'ジェンギズ', orhan: 'オルハン',
  sinan: 'スィナン', koray: 'コライ', umut: 'ウムト', metin: 'メティン', yavuz: 'ヤヴズ', erkan: 'エルカン',
  caner: 'ジャネル', bora: 'ボラ', doruk: 'ドルク', kaya: 'カヤ', taner: 'タネル', recep: 'レジェップ', 'süleyman': 'スレイマン',
  emir: 'エミル', 'ümit': 'ウミト',
  'ayşe': 'アイシェ', fatma: 'ファトマ', emine: 'エミネ', hatice: 'ハティジェ', zeynep: 'ゼイネプ', elif: 'エリフ',
  merve: 'メルヴェ', esra: 'エスラ', selin: 'セリン', 'pınar': 'プナル', gamze: 'ガムゼ', derya: 'デルヤ', seda: 'セダ',
  buse: 'ブセ', ece: 'エジェ', 'nazlı': 'ナズル', burcu: 'ブルジュ', ebru: 'エブル', ceren: 'ジェレン', 'şeyma': 'シェイマ',
  'büşra': 'ビュシュラ', irem: 'イレム', dilara: 'ディララ', gizem: 'ギゼム', cansu: 'ジャンス', 'aslı': 'アスル',
  nurcan: 'ヌルジャン', sibel: 'スィベル', yasemin: 'ヤセミン', 'begüm': 'ベギュム', melis: 'メリス', simge: 'スィムゲ',
  'özge': 'オズゲ', rabia: 'ラビア', 'kübra': 'キュブラ', sevgi: 'セヴギ', nur: 'ヌル', nilay: 'ニライ', aylin: 'アイリン',
  asena: 'アセナ', beren: 'ベレン', damla: 'ダムラ', hilal: 'ヒラル', meryem: 'メルイェム', sude: 'スデ', zehra: 'ゼフラ',
  'gül': 'ギュル', 'nilüfer': 'ニリュフェル', 'songül': 'ソンギュル', hande: 'ハンデ', naz: 'ナズ', ela: 'エラ',
  mert: 'メルト', kadir: 'カディル', kerim: 'ケリム', baran: 'バラン', atakan: 'アタカン', batuhan: 'バトゥハン',
  mete: 'メテ', halil: 'ハリル', ismail: 'イスマイル', vedat: 'ヴェダト', necmi: 'ネジュミ', orkun: 'オルクン',
  nehir: 'ネヒル', lale: 'ラレ', reyhan: 'レイハン', zeliha: 'ゼリハ', ipek: 'イペク', 'gönül': 'ギョンウル',
  handan: 'ハンダン', melike: 'メリケ', 'sümeyye': 'スィュメイイェ', 'rümeysa': 'リュメイサ', 'şule': 'シュレ',
  'tülay': 'テュライ', 'hülya': 'ヒュルヤ', 'türkan': 'テュルカン', perihan: 'ペリハン'
};

window.RG_NAME_TO_KATAKANA = function (raw) {
  const original = (raw || '').trim();
  if (!original) return { kana: '', exact: false };
  const lower = original.toLocaleLowerCase('tr');
  const dictHit = window.RG_TR_NAME_DICT[lower] || window.RG_EN_NAME_DICT[lower] || window.RG_EN_NAME_DICT[lower.normalize('NFD').replace(/[\u0300-\u036f]/g, '')];
  if (dictHit) return { kana: dictHit, exact: true };
  return { kana: ruleBased(lower), exact: false };
};

function ruleBased(raw) {
  let s = raw.replace(/x/g, 'ks').replace(/q/g, 'k');
  const VOW = { a: 'ア', e: 'エ', i: 'イ', o: 'オ', u: 'ウ', 'ı': 'ウ' };
  const ROW = {
    b: ['バ', 'ビ', 'ブ', 'ベ', 'ボ'], d: ['ダ', 'ディ', 'ドゥ', 'デ', 'ド'], f: ['ファ', 'フィ', 'フ', 'フェ', 'フォ'],
    g: ['ガ', 'ギ', 'グ', 'ゲ', 'ゴ'], h: ['ハ', 'ヒ', 'フ', 'ヘ', 'ホ'], k: ['カ', 'キ', 'ク', 'ケ', 'コ'],
    l: ['ラ', 'リ', 'ル', 'レ', 'ロ'], m: ['マ', 'ミ', 'ム', 'メ', 'モ'], n: ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ'],
    p: ['パ', 'ピ', 'プ', 'ペ', 'ポ'], r: ['ラ', 'リ', 'ル', 'レ', 'ロ'], s: ['サ', 'スィ', 'ス', 'セ', 'ソ'],
    t: ['タ', 'ティ', 'トゥ', 'テ', 'ト'], v: ['ヴァ', 'ヴィ', 'ヴ', 'ヴェ', 'ヴォ'], w: ['ワ', 'ウィ', 'ウ', 'ウェ', 'ウォ'],
    y: ['ヤ', 'イ', 'ユ', 'イェ', 'ヨ'], z: ['ザ', 'ズィ', 'ズ', 'ゼ', 'ゾ'],
    c: ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ'], 'ç': ['チャ', 'チ', 'チュ', 'チェ', 'チョ'], 'ş': ['シャ', 'シ', 'シュ', 'シェ', 'ショ'],
    j: ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ']
  };
  const VI = { a: 0, e: 3, i: 1, o: 4, u: 2, 'ı': 2 };
  const isVowel = ch => ch != null && (VOW[ch] != null || ch === 'ö' || ch === 'ü');
  let out = '';
  let lastWasVowel = false;
  let lastVowelChar = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === 'ğ') {
      const next = s[i + 1];
      // farklı bir ünlüden önceyse ğ sesi düşer, sadece ünlüler bitişir (Oğuz->オウズ, Doğan->ドアン);
      // ünsüzden önce, kelime sonunda ya da aynı ünlü tekrarında önceki ünlüyü uzatır
      if (next && isVowel(next) && next !== lastVowelChar) { lastWasVowel = true; continue; }
      out += 'ー'; lastWasVowel = true; continue;
    }
    if (ch === "'" || ch === '-' || ch === ' ') { out += (ch === ' ' ? '・' : ''); lastWasVowel = false; continue; }
    if (!/[a-zçşıöü]/.test(ch)) continue;

    // ünlüden sonra gelen "y": bir sonraki harf ünlü DEĞİLSE uzatma/diftong İ (örn. "ey"->エイ);
    // ünlü İSE "y" normal ünsüz satırı olarak kalır (örn. "iya"->ヤ satırı, "Priya"->プリヤ)
    if (ch === 'y' && lastWasVowel && !isVowel(s[i + 1])) { out += 'イ'; lastWasVowel = true; continue; }

    // "n"/"m" ikiz ünsüz (mm/nn): ilki moraik ン'e düşer (Arapça kökenli adlarda yerleşik kural,
    // örn. "Muhammed"->ムハンメド), ikincisi normal satırla devam eder
    if ((ch === 'n' || ch === 'm') && s[i + 1] === ch) { out += 'ン'; lastWasVowel = false; continue; }

    // "n": kelime sonunda ya da ünsüzden önce (bir sonraki harf ünlü değilse) -> moraik ン, "na/ni/nu/ne/no" değil
    if (ch === 'n' && !isVowel(s[i + 1])) { out += 'ン'; lastWasVowel = false; continue; }

    if (VOW[ch]) { out += VOW[ch]; lastWasVowel = true; lastVowelChar = ch; continue; }

    let row = ROW[ch];
    if (!row && ch === 'ö') { out += 'オ'; lastWasVowel = true; lastVowelChar = 'ö'; continue; } // başta tek başına ö (ünsüz yok), örn. "Ömer"->オメル
    if (!row && ch === 'ü') { out += 'ウ'; lastWasVowel = true; lastVowelChar = 'ü'; continue; } // başta tek başına ü (ünsüz yok)
    if (!row) { lastWasVowel = false; continue; }

    const next = s[i + 1];
    if (next === 'ö') {
      // ünsüz+ö: satırın i-sesi + küçük ョ (örn. "gö"->ギョ), t/d istisna: e-sesi + küçük ョ
      out += ((ch === 't' || ch === 'd') ? row[3] : row[1]) + 'ョ'; lastWasVowel = true; lastVowelChar = 'ö'; i++; continue;
    }
    if (next === 'ü') {
      // ünsüz+ü: satırın i-sesi + küçük ュ (örn. "bü"->ビュ), t/d istisna: e-sesi + küçük ュ (Atatürk->アタテュルク)
      out += ((ch === 't' || ch === 'd') ? row[3] : row[1]) + 'ュ'; lastWasVowel = true; lastVowelChar = 'ü'; i++; continue;
    }
    if (next && VI[next] != null) { out += row[VI[next]]; lastWasVowel = true; lastVowelChar = next; i++; continue; }

    // sessiz harften sonra ünlü yok (kelime sonu/ünsüz yığını): satırın 'u' tabanını kullan, t/d için 'o'
    out += (ch === 't' || ch === 'd') ? row[4] : row[2];
    lastWasVowel = false;
  }
  return out || '';
}
