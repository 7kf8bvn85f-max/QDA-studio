// QDA Studio — əlavələr: "Bilmirəm", İzah (söz/cümlə), sual cümlələri, söz izahı axtarışı
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => escapeHtml(String(s ?? ''));
  const norm = (w) => String(w || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!?…;:,"“”„'»«]+$/g, '').trim();
  const TL_KEY = 'qda_vid_tl';
  const tl = () => localStorage.getItem(TL_KEY) || 'az';
  const LN = { az: 'AZ', ru: 'RU', tr: 'TR', en: 'EN', de: 'DE' };
  const srcOf = (text, ctx) => {
    const base = window.qdaLang?.guess(ctx || text) || (getPair().split('|')[0] || 'de');
    return window.qdaLang ? window.qdaLang.detect(text, base) : base;
  };
  const trPairFor = (text, ctx) => { const s = srcOf(text, ctx); let t = tl(); if (t === s) t = s === 'az' ? 'en' : 'az'; return s + '|' + t; };

  // ================= Stil =================
  document.head.insertAdjacentHTML('beforeend', `<style>
    .unk-word{background:#ffedd5!important;color:#9a3412!important;border-radius:3px;box-shadow:0 0 0 1px #fdba74}
    .unk-btn{font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;border:1px solid #fdba74;background:#fff;color:#c2410c}
    .unk-btn.on{background:#ea580c;border-color:#ea580c;color:#fff}
    .exp-btn{font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;border:1px solid #c7d2fe;background:#fff;color:#4338ca}
    #qdaSheetBg{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:60}
    #qdaSheet{position:fixed;left:0;right:0;bottom:0;z-index:61;max-width:48rem;margin:0 auto;max-height:82vh;overflow-y:auto;background:#fff;border-radius:16px 16px 0 0;
      padding:12px 14px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -10px 30px rgba(15,23,42,.3);touch-action:manipulation}
    #qdaSheet h4{font-size:11px;font-weight:800;color:#475569;text-transform:uppercase;letter-spacing:.03em;margin:10px 0 4px}
    .qx-box{padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:12.5px;color:#1e293b}
    .qx-chip{display:inline-flex;flex-direction:column;align-items:center;padding:3px 6px;border-radius:8px;background:#f1f5f9;margin:2px;font-size:12px}
    .qx-chip small{font-size:10px;color:#047857}
    .sl-item{padding:8px;border-radius:10px;background:#f8fafc;border:1px solid #f1f5f9}
    .sl-btn{font-size:10.5px;padding:2px 7px;border-radius:5px;background:#fff;border:1px solid #e2e8f0;color:#334155}
  </style>`);

  // ================= Bilmirəm =================
  const UNK_KEY = 'qda_unknown_v1';
  let unk = new Set();
  try { unk = new Set(JSON.parse(localStorage.getItem(UNK_KEY) || '[]')); } catch (e) {}
  const saveUnk = () => { try { localStorage.setItem(UNK_KEY, JSON.stringify([...unk])); } catch (e) {} };
  const unkBtn = (text, extra = '') => { const on = unk.has(norm(text)); return `<button type="button" data-unknown-toggle="${esc(text)}" class="unk-btn ${on ? 'on' : ''} ${extra}">${on ? '✗ Bilmirəm' : '? Bilmirəm'}</button>`; };
  const expBtn = (text, ctx = '') => `<button type="button" data-explain="${esc(text)}" data-explain-ctx="${esc(ctx)}" class="exp-btn">ℹ️ İzah</button>`;

  function refreshUnkButtons(k) {
    const on = unk.has(k);
    document.querySelectorAll('[data-unknown-toggle]').forEach(b => {
      if (norm(b.dataset.unknownToggle) !== k) return;
      b.classList.toggle('on', on); b.textContent = on ? '✗ Bilmirəm' : '? Bilmirəm';
    });
  }
  function setUnknown(text, on, silent) {
    const k = norm(text);
    if (!k) return;
    if (on) { unk.add(k); if (window.qdaKnown?.has(k)) window.qdaKnown.del(k);
      try { if (typeof addWordToVocab === 'function') { addWordToVocab(String(text).trim()); silent = true; } } catch (e) {} }
    else unk.delete(k);
    saveUnk(); refreshUnkButtons(k); paintAll();
    if (state.activeTab === 'known') renderUnkCard();
    if (!silent) { const s = k.length > 40 ? k.slice(0, 40) + '…' : k; showToast(on ? `"${s}" bilmədiklərə əlavə olundu` : `"${s}" bilmədiklərdən çıxarıldı`); }
  }
  window.qdaUnknown = { has: (t) => unk.has(norm(t)), add: (t) => { if (!unk.has(norm(t))) setUnknown(t, true, true); }, set: setUnknown, btn: unkBtn, explainBtn: expBtn, list: () => [...unk] };

  // Bilirəm basılanda — bilmədiklərdən çıxar (features.js-in dinləyicisindən əvvəl işləyir)
  window.addEventListener('click', (e) => {
    const b = e.target.closest('[data-known-toggle]');
    if (!b) return;
    const k = norm(b.dataset.knownToggle);
    if (k && !window.qdaKnown?.has(k) && unk.has(k)) { unk.delete(k); saveUnk(); setTimeout(() => { refreshUnkButtons(k); paintAll(); if (state.activeTab === 'known') renderUnkCard(); }, 0); }
  }, true);
  document.addEventListener('click', (e) => {
    const u = e.target.closest('[data-unknown-toggle]');
    if (u) { e.stopPropagation(); const k = norm(u.dataset.unknownToggle); setUnknown(k, !unk.has(k)); return; }
    const x = e.target.closest('[data-explain]');
    if (x) { e.stopPropagation(); explain(x.dataset.explain, x.dataset.explainCtx || ''); }
  }, true);

  // Bilinməyən sözləri rənglə (sənəd, video, panel)
  const WSEL = '.tap-word, .vw-w';
  function paintEl(el) { const k = norm(el.dataset.tapWord || el.textContent); el.classList.toggle('unk-word', !!k && unk.has(k)); }
  function paintAll() { document.querySelectorAll(WSEL).forEach(paintEl); }
  let pend = [], sched = false;
  new MutationObserver((ms) => {
    ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) pend.push(n); }));
    if (sched || !pend.length) return;
    sched = true;
    requestAnimationFrame(() => {
      sched = false;
      const list = pend; pend = [];
      if (!unk.size) return;
      list.forEach(n => { if (!n.isConnected) return; if (n.matches?.(WSEL)) paintEl(n); n.querySelectorAll?.(WSEL).forEach(paintEl); });
    });
  }).observe(document.body, { childList: true, subtree: true });

  // ================= Sual cümlələri =================
  const QW = new Set(('wer wen wem wessen wo wohin woher wann warum weshalb wieso weswegen wie welche welcher welches welchen welchem wozu womit wofür worüber woran worauf wovon wobei ' +
    'what who whom whose where when why how which ' +
    'что кто кого кому чем где куда откуда когда почему зачем как какой какая какое какие каким какую сколько чей чья чьё чьи ли разве неужели ' +
    'ne neden niçin niye nasıl nerede nereye nereden hangi kaç kim kimin kime kimi mi mı mu mü misin mısın musun müsün miyim mıyım muyum müyüm miyiz mıyız muyuz müyüz misiniz mısınız musunuz müsünüz ' +
    'nə niyə necə harada hara haradan haçan hansı neçə').split(' '));
  // "was" alman dilində sualdır, ingiliscədə isə "idi" deməkdir → yalnız alman cümləsində say
  const DE_ONLY = new Set(['was']);
  function questionWords(s) {
    const t = String(s || '').toLowerCase();
    const found = [];
    const toks = t.match(/\p{L}+/gu) || [];
    let isDe = null;
    toks.forEach(w => {
      if (QW.has(w)) { if (!found.includes(w)) found.push(w); }
      else if (DE_ONLY.has(w)) {
        if (isDe === null) isDe = (window.qdaLang?.guess(s) || '') === 'de';
        if (isDe && !found.includes(w)) found.push(w);
      }
    });
    return found;
  }
  // ===== Cümlə növünün təhlili: sual / əmr / nida / nəqli =====
  const PRON = 'ich|du|er|sie|es|wir|ihr|man|jemand|das|dies|i|you|he|she|it|we|they|there|this|that';
  const DE_V1 = new RegExp(`^(bist|bin|ist|sind|seid|hast|habe|hat|haben|habt|kannst|kann|können|könnt|könnte|könntest|könnten|willst|will|wollen|wollt|möchtest|möchte|möchten|musst|muss|müssen|sollst|soll|sollen|darf|darfst|dürfen|wirst|wird|werden|würdest|würde|würden|warst|war|waren|hattest|hatte|hatten|gibt|geht|kommst|kommt|weißt|weiß|wisst|magst|mag|kennst|kennt|siehst|sieht|hörst|glaubst|meinst|verstehst|brauchst|machst|macht|gehst|fährst|wohnst|arbeitest|spricht|sprichst|heißt|gefällt|hilfst|liebst|hast|tust|isst|trinkst|spielst|lernst|denkst|findest|sagst|nimmst|bleibst|darf)\\s+(?:${PRON})\\b`, 'i');
  const EN_V1 = new RegExp(`^(do|does|did|is|are|am|was|were|can|could|will|would|should|shall|may|might|must|have|has|had|don't|doesn't|didn't|isn't|aren't|won't|can't|couldn't|wouldn't|shouldn't)\\s+(?:${PRON}|the|a|an|your|my|his|her|our|their)\\b`, 'i');
  const IMP_DE = /^(komm|kommt|geh|geht|sag|sagt|hör|hört|schau|schaut|guck|warte|wartet|lass|lasst|mach|macht|gib|gebt|nimm|nehmt|sieh|seht|bleib|bleibt|hilf|helft|setz|steh|ruf|zeig|bring|lies|schreib|sprich|iss|trink|vergiss|pass|beeil|entschuldige|halt|stopp|los|vorsicht|bitte|hör auf|sei|seid|versuch|denk|frag|antworte|öffne|schließ|mach)\b/i;
  const IMP_DE_SIE = /^\p{L}+en\s+sie\b(?!.*\?)/iu;
  const IMP_EN = /^(go|come|look|listen|wait|stop|let's|let|please|take|give|tell|help|don't|be|get|keep|try|open|close|sit|stand|run|call|bring|read|write|say|show|leave|hurry|watch|follow|remember|forget|move|put|turn|eat|drink|think|ask|answer|calm|shut|hold|make|do)\b/i;
  const IMP_RU = /^(иди|идите|пойдём|пойдем|смотри|смотрите|слушай|слушайте|подожди|подождите|давай|давайте|скажи|скажите|дай|дайте|возьми|возьмите|помоги|помогите|стой|стойте|садись|садитесь|пожалуйста|не\s+\p{L}+й|не\s+\p{L}+йте|прекрати|перестань|открой|закрой|позвони|принеси|пиши|читай|говори|отвечай|спроси|беги|молчи|успокойся)(?=[\s,!.]|$)/iu;
  const IMP_TR = /\b(lütfen|haydi|hadi)\b|^\p{L}+(sana|sene|sın|sin|sun|sün|ınız|iniz|unuz|ünüz)[!.]?$/iu;
  function sentenceType(s) {
    const t = String(s || '').trim();
    if (!t) return 'statement';
    if (/[?？¿]/.test(t)) return 'question';
    const low = t.toLowerCase().replace(/^["„«(\-–—\s]+/, '');
    if (DE_V1.test(low) || EN_V1.test(low) || /(^|\s)ли(\s|$)/.test(low) || /\s(mi|mı|mu|mü|misin|mısın|musun|müsün|miyim|miyiz|misiniz|mısınız)([.!]|$)/.test(low)) return 'question';
    const bang = /!["»”)]*$/.test(t);
    if (!bang && questionWords(t).length) return 'question';
    if (IMP_DE.test(low) || IMP_DE_SIE.test(low) && /!$/.test(t) || IMP_EN.test(low) || IMP_RU.test(low) || IMP_TR.test(low)) return 'imperative';
    if (/!["»”)]*$/.test(t)) return 'exclamation';
    return 'statement';
  }
  const TYPE_AZ = { question: 'Sual cümləsi ❓', imperative: 'Əmr cümləsi ❗', exclamation: 'Nida cümləsi ‼️', statement: 'Nəqli cümlə' };
  function isQuestion(s) { return sentenceType(s) === 'question'; }
  window.qdaSentType = sentenceType;
  window.qdaSentTypeAz = (s) => TYPE_AZ[sentenceType(s)];

  // ===== Zaman təhlili: keçmiş / indiki / gələcək =====
  const W = (str) => new Set(str.split(' '));
  const DE_WERDEN = W('werde wirst wird werden werdet');
  const DE_AUX = W('habe hast hat haben habt bin bist ist sind seid');
  const DE_PRAET = W('war warst waren wart hatte hattest hatten hattet wurde wurdest wurden konnte konntest konnten musste musstest mussten wollte wolltest wollten sollte solltest sollten durfte durften mochte mochten wusste wusstest wussten ' +
    'ging gingen kam kamen sah sahen gab gaben nahm nahmen fand fanden stand standen saß saßen lag lagen fuhr fuhren lief liefen rief riefen schrieb schrieben las lasen sprach sprachen traf trafen aß aßen trank tranken schlief schliefen blieb blieben fiel fielen hielt hielten kannte kannten dachte dachten brachte brachten ' +
    'sagte sagten machte machten fragte fragten spielte spielten lebte lebten wohnte wohnten arbeitete arbeiteten lernte lernten kaufte kauften hörte hörten glaubte glaubten liebte liebten brauchte brauchten suchte suchten zeigte zeigten wartete warteten erzählte erzählten gehörte begann begannen verstand verstanden vergaß bekam bekamen starb trug zog sang half fing');
  const EN_PAST = W('was were did had went saw came took got made said told gave found thought knew left felt became began brought bought ran sat stood wrote read spoke met ate drank slept kept held fell heard paid sent spent built lost won taught caught sold understood forgot chose drove flew grew threw wore');
  const EN_ED_STOP = W('need needed red bed seed speed indeed feed weed bleed shed hundred sacred naked wicked ted fred');
  const RU_FUT = W('буду будешь будет будем будете будут');
  const RU_L_STOP = W('или или мили земли дела сила стола школа мало тепло светло зло число село дело тело пола стало пила коли если бали');
  function tenseOf(s) {
    const t = String(s || '').toLowerCase();
    const tk = t.match(/\p{L}+(?:'\p{L}+)?/gu) || [];
    if (!tk.length) return null;
    const g = window.qdaLang?.guess(s) || '';
    if (/[а-яё]/.test(t)) {
      const fi = tk.findIndex(w => RU_FUT.has(w));
      if (fi >= 0 && tk.slice(fi + 1).some(w => /(ть|ться|ти)$/.test(w))) return { t: 'future', d: 'будущее (буду + инфинитив)' };
      if (tk.some(w => w.length >= 4 && !RU_L_STOP.has(w) && /[аяеиыуоё]л(а|о|и|ся|ась|ось|ись)?$/.test(w))) return { t: 'past', d: 'прошедшее (-л/-ла/-ли)' };
      return { t: 'present', d: 'настоящее' };
    }
    // Alman: 6 zaman — Präsens, Präteritum, Perfekt, Plusquamperfekt, Futur I, Futur II
    const isPart = (w) => (/^ge\p{L}{2,}(t|en)$/u.test(w) && !/^(gern|genau|gegen|gestern|geben|gehen|gelten|gewinnen|genug|geht|gibt|gehören|genießen|geschehen|gefallen|gelingen)$/.test(w)) || /\p{L}{3,}iert$/u.test(w) ||
      /^(gesagt|gewesen|geworden|verstanden|bekommen|vergessen|besucht|erzählt|verloren|begonnen|passiert|gekommen|gegangen|erklärt|bezahlt|verkauft|entschieden|erreicht|versucht|verlassen|vorbereitet|angefangen|aufgestanden|angerufen|eingekauft|mitgebracht|ausgegangen|eingeladen|zurückgekommen)$/.test(w) ||
      /^(an|auf|aus|ein|mit|nach|vor|zu|zurück|weg|ab|her|hin|fern|fest|los)ge\p{L}{2,}(t|en)$/u.test(w);
    const DE_AUX_PAST = W('hatte hattest hatten hattet war warst waren wart');
    const wi = tk.findIndex(w => DE_WERDEN.has(w));
    if (wi >= 0) {
      const rest = tk.slice(wi + 1);
      if (rest.some(isPart) && rest.some(w => w === 'haben' || w === 'sein')) return { t: 'future', d: 'Futur II (werden + Partizip II + haben/sein)', de: 'Futur II' };
      if (rest.some(w => /(en|ern|eln)$/.test(w) && !isPart(w))) return { t: 'future', d: 'Futur I (werden + Infinitiv)', de: 'Futur I' };
      if (rest.some(isPart)) return { t: 'present', d: 'Präsens Passiv (wird + Partizip II)', de: 'Präsens' };
    }
    const pi = tk.findIndex(w => DE_AUX_PAST.has(w));
    if (pi >= 0 && tk.slice(pi + 1).some(isPart)) return { t: 'past', d: 'Plusquamperfekt (hatte/war + Partizip II)', de: 'Plusquamperfekt' };
    const ai = tk.findIndex(w => DE_AUX.has(w));
    if (ai >= 0 && tk.slice(ai + 1).some(isPart)) return { t: 'past', d: 'Perfekt (haben/sein + Partizip II)', de: 'Perfekt' };
    if (tk.some(w => DE_PRAET.has(w))) return { t: 'past', d: 'Präteritum', de: 'Präteritum' };
    // İngilis
      if (/\b(will|shall|won't)\s+\w+|'ll\b|\bgoing to\s+\w+/.test(t)) return { t: 'future', d: 'Future (will / going to)' };
      if (/\b(have|has|had)\s+(\w+ed|been|done|gone|seen|made|taken|got|given|known|written|eaten)\b/.test(t)) return { t: 'past', d: 'Present/Past Perfect' };
    if (tk.some(w => EN_PAST.has(w)) || (g === 'en' && tk.some(w => w.length > 4 && /ed$/.test(w) && !EN_ED_STOP.has(w)))) return { t: 'past', d: 'Past Simple' };
    // Türk
    if (/[ğışçöü]/.test(t) || g === 'tr' || g === 'az') {
      if (tk.some(w => /(acak|ecek|acağ|eceğ|yacak|yecek)/.test(w))) return { t: 'future', d: 'gelecek zaman (-acak/-ecek)' };
      if (tk.some(w => w.length > 3 && /(dı|di|du|dü|tı|ti|tu|tü|mış|miş|muş|müş)(m|n|k|nız|niz|nuz|nüz|lar|ler|ydı|ydi)?$/.test(w) && !/^(şimdi|evdi|hadi|kendi|iyi|gibi|bildi)$/.test(w))) return { t: 'past', d: 'geçmiş zaman (-dı/-mış)' };
    }
    if (g === 'en') return { t: 'present', d: 'Present' };
    if (g === 'tr' || g === 'az') return { t: 'present', d: 'şimdiki/geniş zaman' };
    return { t: 'present', d: 'Präsens', de: 'Präsens' };
  }
  const TENSE_AZ = { past: 'Keçmiş zaman', present: 'İndiki zaman', future: 'Gələcək zaman' };
  window.qdaTense = tenseOf;
  window.qdaTenseAz = TENSE_AZ;
  const TCOL = { past: '#7c3aed', present: '#0284c7', future: '#059669' };
  const tenseChip = (k, n, on) => `<button type="button" data-tense="${k}" style="border:1px solid ${TCOL[k]};${on ? `background:${TCOL[k]};color:#fff` : `background:#fff;color:${TCOL[k]}`}" class="text-[11px] font-bold px-2.5 py-1 rounded-full">${TENSE_AZ[k]} ${n}</button>`;
  window.qdaTenseChip = (k, n, on) => tenseChip(k, n, on);
  const DE_TENSES = ['Präsens', 'Präteritum', 'Perfekt', 'Plusquamperfekt', 'Futur I', 'Futur II'];
  const DE_TENSE_AZ = { 'Präsens': 'indiki', 'Präteritum': 'keçmiş (yazı dili)', 'Perfekt': 'keçmiş (danışıq dili)', 'Plusquamperfekt': 'keçmişdən əvvəlki keçmiş', 'Futur I': 'gələcək', 'Futur II': 'gələcəkdə bitmiş' };
  window.qdaDeTenses = DE_TENSES;
  window.qdaDeTenseChip = (k, n, on) => `<button type="button" data-tense="de:${k}" style="border:1px solid #a78bfa;${on ? 'background:#6d28d9;color:#fff' : 'background:#f5f3ff;color:#5b21b6'}" class="text-[10.5px] font-semibold px-2 py-0.5 rounded-full">${k} <span style="opacity:.7">(${DE_TENSE_AZ[k]})</span> ${n}</button>`;

  // ===== Alman sözönüləri (Präpositionen) və ayrılan fel hissələri =====
  const PREP = {
    aus: ['-dan/-dən, içindən; haradan gəlir (mənşə)', 'Dativ', 'aus Deutschland — Almaniyadan'],
    auf: ['üstündə / üstünə', 'Dativ (harada?) / Akkusativ (haraya?)', 'auf dem Tisch — masanın üstündə'],
    an: ['yanında, kənarında; -a/-ə (divara, pəncərəyə)', 'Dativ / Akkusativ', 'an der Wand — divarda'],
    in: ['içində / içinə', 'Dativ / Akkusativ', 'in der Stadt — şəhərdə'],
    mit: ['ilə, birlikdə', 'Dativ', 'mit dem Bus — avtobusla'],
    von: ['-dan/-dən; -ın/-in (aidlik)', 'Dativ', 'von meiner Mutter — anamdan'],
    zu: ['-a/-ə (birinin yanına), -maq üçün', 'Dativ', 'zum Arzt — həkimə'],
    bei: ['yanında, -da (evdə, işdə)', 'Dativ', 'bei mir — məndə'],
    nach: ['-dan sonra; -a/-ə (ölkəyə, şəhərə)', 'Dativ', 'nach Berlin — Berlinə'],
    seit: ['-dan bəri', 'Dativ', 'seit zwei Jahren — iki ildir'],
    ab: ['-dan etibarən', 'Dativ', 'ab Montag — bazar ertəsindən'],
    'für': ['üçün', 'Akkusativ', 'für dich — sənin üçün'],
    durch: ['içindən keçərək; vasitəsilə', 'Akkusativ', 'durch den Park — parkın içindən'],
    gegen: ['qarşı; təxminən (saat)', 'Akkusativ', 'gegen 8 Uhr — saat 8 radələrində'],
    ohne: ['-sız/-siz, olmadan', 'Akkusativ', 'ohne Zucker — şəkərsiz'],
    um: ['ətrafında; saat (um 8 Uhr)', 'Akkusativ', 'um 8 Uhr — saat 8-də'],
    bis: ['-a/-ə qədər', 'Akkusativ', 'bis morgen — sabaha qədər'],
    'über': ['üstündə (toxunmadan); haqqında', 'Dativ / Akkusativ', 'über das Wetter — hava haqqında'],
    unter: ['altında', 'Dativ / Akkusativ', 'unter dem Bett — çarpayının altında'],
    vor: ['qarşısında; əvvəl', 'Dativ / Akkusativ', 'vor zwei Jahren — iki il əvvəl'],
    hinter: ['arxasında', 'Dativ / Akkusativ', 'hinter dem Haus — evin arxasında'],
    neben: ['yanında', 'Dativ / Akkusativ', 'neben mir — mənim yanımda'],
    zwischen: ['arasında', 'Dativ / Akkusativ', 'zwischen uns — aramızda'],
    ein: ['(ayrılan fel hissəsi) içəri', '', 'einkaufen — alış-veriş etmək'],
    zurück: ['(ayrılan fel hissəsi) geri', '', 'zurückkommen — geri qayıtmaq'],
    los: ['(ayrılan fel hissəsi) başlamaq, getmək', '', 'losgehen — yola düşmək'],
    weg: ['(ayrılan fel hissəsi) uzağa, getmək', '', 'weggehen — çıxıb getmək'],
    fern: ['(ayrılan fel hissəsi) uzaq', '', 'fernsehen — televizor baxmaq'],
  };
  const CONTR = { im: ['in', 'in + dem'], ins: ['in', 'in + das'], am: ['an', 'an + dem'], ans: ['an', 'an + das'], zum: ['zu', 'zu + dem'], zur: ['zu', 'zu + der'], vom: ['von', 'von + dem'], beim: ['bei', 'bei + dem'], aufs: ['auf', 'auf + das'], 'fürs': ['für', 'für + das'], ums: ['um', 'um + das'], durchs: ['durch', 'durch + das'] };
  const SEP_AZ = { aufstehen: 'qalxmaq (yataqdan)', aufmachen: 'açmaq', aufhören: 'dayandırmaq', aufräumen: 'yığışdırmaq', ausgehen: 'çölə çıxmaq, əylənməyə getmək', aussehen: 'görünmək', aussteigen: '(nəqliyyatdan) düşmək', ausziehen: 'soyunmaq; köçmək', anrufen: 'zəng etmək', anfangen: 'başlamaq', ankommen: 'gəlib çatmaq', anziehen: 'geyinmək', ansehen: 'baxmaq', mitkommen: 'birlikdə gəlmək', mitbringen: 'özü ilə gətirmək', mitnehmen: 'özü ilə götürmək', zumachen: 'bağlamaq', zuhören: 'qulaq asmaq', einkaufen: 'alış-veriş etmək', einsteigen: '(nəqliyyata) minmək', einladen: 'dəvət etmək', einschlafen: 'yuxuya getmək', abfahren: 'yola düşmək', abholen: 'gedib götürmək', umsteigen: 'aktarma etmək', umziehen: 'köçmək; paltar dəyişmək', zurückkommen: 'geri qayıtmaq', losgehen: 'yola düşmək, başlamaq', weggehen: 'çıxıb getmək', fernsehen: 'televizora baxmaq', vorstellen: 'təqdim etmək; təsəvvür etmək', vorbereiten: 'hazırlamaq', nachdenken: 'düşünmək', beibringen: 'öyrətmək', stattfinden: 'baş tutmaq', kennenlernen: 'tanış olmaq' };
  const ARTS = W('der die das den dem des ein eine einen einem einer eines mein meine meinen meinem dein deine sein seine ihr ihre unser unsere');
  const isGerman = (t) => /[äöüß]/i.test(t) || (window.qdaLang?.guess(t) || '') === 'de';
  function verbInf(v) {
    v = v.toLowerCase();
    const irr = { bin: 'sein', bist: 'sein', ist: 'sein', sind: 'sein', hat: 'haben', hast: 'haben', habe: 'haben', sieht: 'sehen', siehst: 'sehen', fährt: 'fahren', fährst: 'fahren', nimmt: 'nehmen', nimmst: 'nehmen', gibt: 'geben', läuft: 'laufen', schläft: 'schlafen', liest: 'lesen', spricht: 'sprechen', isst: 'essen', hält: 'halten', lädt: 'laden', zieht: 'ziehen', stand: 'stehen', kam: 'kommen', ging: 'gehen', rief: 'rufen', fing: 'fangen', sah: 'sehen', nahm: 'nehmen', fuhr: 'fahren' };
    if (irr[v]) return irr[v];
    if (/(e|el|er)n$/.test(v) && v.length > 4) return v;
    return v.replace(/(est|st|et|t|e|en)$/, '') + 'en';
  }
  function findPreps(text) {
    if (!isGerman(text)) return [];
    const out = [];
    String(text).split(/[,.;:!?—–]+/).forEach(cl => {
      const tk = cl.match(/\p{L}+/gu) || [];
      tk.forEach((raw, i) => {
        const lw = raw.toLowerCase();
        let base = lw, contr = '';
        if (CONTR[lw]) { base = CONTR[lw][0]; contr = CONTR[lw][1]; }
        if (!PREP[base]) return;
        const last = i === tk.length - 1 && i >= 2 && !ARTS.has((tk[i - 1] || '').toLowerCase()) && !contr;
        if (last) {
          const fin = /^(ich|du|er|sie|es|wir|ihr|man)$/i.test(tk[0]) ? tk[1] : tk[0];
          const inf = base + verbInf(fin || '');
          out.push({ w: base, kind: 'sep', note: `${raw} — ayrılan fel hissəsi: ${fin} … ${raw} → ${inf}${SEP_AZ[inf] ? ' (' + SEP_AZ[inf] + ')' : ' (təxmini)'}` });
        } else if (base !== 'ein' && !['zurück', 'los', 'weg', 'fern'].includes(base)) {
          out.push({ w: base, kind: 'prep', note: `${raw}${contr ? ' (= ' + contr + ')' : ''} — sözönü: ${PREP[base][0]}${PREP[base][1] ? ' · ' + PREP[base][1] : ''}` });
        }
      });
    });
    return out;
  }
  function prepInfoHtml(w) {
    const p = PREP[w]; if (!p) return '';
    const seps = Object.keys(SEP_AZ).filter(k => k.startsWith(w)).slice(0, 5);
    return `<b>${esc(w)}</b> — ${esc(p[0])}${p[1] ? `<br><span class="text-slate-500">Hal:</span> ${esc(p[1])}` : ''}<br><span class="text-slate-500">Nümunə:</span> ${esc(p[2])}` +
      (seps.length ? `<br><span class="text-slate-500">Ayrılan fellər:</span> ${seps.map(k => `${esc(k)} (${esc(SEP_AZ[k])})`).join(', ')} — cümlədə "${esc(w)}" sona keçir: <i>Ich ${esc(verbInf(seps[0].slice(w.length)).replace(/en$/, 'e'))} … ${esc(w)}.</i>` : '');
  }
  window.qdaPrep = { find: findPreps, infoHtml: prepInfoHtml, list: Object.keys(PREP) };
  window.qdaQuestionWords = questionWords;
  // Altyazı sətirlərini tam cümlələrə yığ
  const OPEN_END = /(,|;|\b(der|die|das|den|dem|des|ein|eine|einen|einem|zu|mit|von|für|auf|in|an|und|oder|aber|the|a|an|to|of|and|or|but|и|а|но|в|на|с|ve|ile|ama|və|ilə)$)/i;
  function joinCues(cues) {
    const out = [];
    let buf = '', st = -1, en = -1;
    const flush = () => { const t = buf.trim(); if (t) out.push({ text: t, i: st, j: en }); buf = ''; st = -1; };
    cues.forEach((c, i) => {
      const parts = String(c.t || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?…？]["»”')\]]*)\s+/);
      parts.forEach((pt, k) => {
        if (!pt) return;
        // yeni sətir böyük hərflə başlayırsa və əvvəlki yarımçıq deyilsə → yeni cümlə
        if (k === 0 && buf && /^["„«(]?\p{Lu}/u.test(pt) && !OPEN_END.test(buf.trim())) flush();
        if (st < 0) st = i;
        en = i;
        buf += (buf ? ' ' : '') + pt;
        if (/[.!?…？]["»”')\]]*$/.test(pt)) flush();
      });
      if (st >= 0 && i - st >= 3) flush();
    });
    flush();
    return out;
  }
  window.qdaJoinCues = joinCues;
  window.qdaIsQuestion = isQuestion;

  function docQuestions(docs) {
    const out = [];
    docs.forEach(d => d.pages.forEach((p, pi) => splitIntoSentences(p.text).forEach(s => { if (isQuestion(s)) out.push({ text: s.trim(), meta: `${d.name} · səh. ${p.page || pi + 1}`, docId: d.id, pageIdx: pi }); })));
    return out;
  }
  function videoQuestions() {
    let lib = [];
    try { lib = JSON.parse(localStorage.getItem('qda_videos_v1') || '[]'); } catch (e) {}
    const out = [];
    const tm = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
    lib.forEach(v => {
      const cues = v.cues || [];
      joinCues(cues).forEach(x => { if (isQuestion(x.text)) out.push({ text: x.text, meta: `🎬 ${v.title || 'Video'} · ${tm(cues[x.i].s)}` }); });
    });
    return out;
  }

  const hlQ = (t) => { const ws = questionWords(t); return esc(t).replace(/\p{L}+/gu, w => ws.includes(w.toLowerCase()) ? `<b style="background:#fef3c7;color:#92400e;border-radius:3px">${w}</b>` : w); };
  // Ümumi cümlə siyahısı (sual siyahıları üçün)
  function sentListHtml(items, limit) {
    return items.slice(0, limit).map((it, i) => `
      <div class="sl-item" data-sl-text="${esc(it.text)}" ${it.docId ? `data-sl-doc="${esc(it.docId)}" data-sl-page="${it.pageIdx}"` : ''}>
        <p class="text-[10px] text-slate-400 mb-0.5">${esc(it.meta || '')}</p>
        <p class="text-xs text-slate-800">${hlQ(it.text)}</p>
        <p data-sl-out class="hidden text-[11.5px] text-emerald-800 mt-1"></p>
        <div class="flex flex-wrap gap-1 mt-1.5">
          <button type="button" data-sl="tr" class="sl-btn" style="border-color:#a7f3d0;color:#047857">Tərcümə → ${LN[tl()]}</button>
          ${expBtn(it.text)}
          <button type="button" data-sl="speak" class="sl-btn">🔊</button>
          ${it.docId ? '<button type="button" data-sl="goto" class="sl-btn">📄 Mətndə</button>' : ''}
          ${window.qdaKnown ? window.qdaKnown.btn(it.text) : ''}
          ${unkBtn(it.text)}
        </div>
      </div>`).join('');
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-sl]');
    if (!b) return;
    const row = b.closest('[data-sl-text]');
    const text = row.dataset.slText;
    const act = b.dataset.sl;
    if (act === 'speak') speakText(text, trPairFor(text));
    else if (act === 'tr') {
      const out = row.querySelector('[data-sl-out]');
      if (!out.classList.contains('hidden') && out.dataset.l === tl()) { out.classList.add('hidden'); return; }
      out.classList.remove('hidden'); out.textContent = '...'; out.dataset.l = tl();
      out.textContent = (await fetchTranslation(text, trPairFor(text))) || 'Tərcümə tapılmadı';
    } else if (act === 'goto') {
      closeSheet();
      gotoDocPage(row.dataset.slDoc, +row.dataset.slPage, text);
    } else if (act === 'more') {
      const box = b.closest('[data-sl-box]');
      const items = box._items || [];
      box.querySelector('[data-sl-list]').innerHTML = sentListHtml(items, items.length);
      b.remove();
    }
  });
  function gotoDocPage(docId, pageIdx, text) {
    try {
      state.activeDocId = docId;
      if (typeof __viewerPageStart !== 'undefined') __viewerPageStart = pageIdx; // eslint-disable-line no-global-assign
    } catch (e) {}
    try { switchTab('workspace'); } catch (e) {}
    try { renderDocViewer(); } catch (e) {}
    setTimeout(() => {
      const art = document.querySelector(`#docViewer [data-page]`);
      const cands = [...document.querySelectorAll('#docViewer .tap-sentence, #docViewer p, #docViewer span')];
      const hit = cands.find(el => el.textContent.includes(text.slice(0, 40)) && el.textContent.length < text.length + 200) || art;
      if (hit) { hit.scrollIntoView({ block: 'center', behavior: 'smooth' }); hit.style.transition = 'background .4s'; const o = hit.style.background; hit.style.background = '#fef3c7'; setTimeout(() => { hit.style.background = o; }, 2200); }
    }, 250);
  }
  function listBlock(items, emptyText) {
    const id = 'sl' + Math.random().toString(36).slice(2, 8);
    setTimeout(() => { const box = document.getElementById(id); if (box) box._items = items; }, 0);
    return `<div id="${id}" data-sl-box>
      <div data-sl-list class="space-y-1.5">${items.length ? sentListHtml(items, 60) : `<p class="text-xs text-slate-400 text-center py-4">${emptyText}</p>`}</div>
      ${items.length > 60 ? `<div class="text-center mt-2"><button type="button" data-sl="more" class="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700">Hamısını göstər (${items.length})</button></div>` : ''}
    </div>`;
  }

  // ================= Alt panel (sheet) =================
  function openSheet(html) {
    closeSheet();
    document.body.insertAdjacentHTML('beforeend', `<div id="qdaSheetBg"></div><div id="qdaSheet">
      <div class="flex items-center justify-between gap-2 mb-1">
        <div class="w-10 h-1 rounded-full bg-slate-300"></div>
        <div class="flex items-center gap-1.5">
          <select data-qx-tl class="text-[11px] font-bold px-1 py-1 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800">
            ${Object.keys(LN).map(l => `<option value="${l}" ${l === tl() ? 'selected' : ''}>→ ${LN[l]}</option>`).join('')}
          </select>
          <button type="button" data-qx-close class="w-8 h-8 rounded-full bg-slate-100 text-slate-600 text-sm">✕</button>
        </div>
      </div>
      <div id="qdaSheetBody">${html}</div></div>`);
    $('qdaSheetBg').onclick = closeSheet;
    $('qdaSheet').querySelector('[data-qx-close]').onclick = closeSheet;
    $('qdaSheet').querySelector('[data-qx-tl]').onchange = (e) => {
      localStorage.setItem(TL_KEY, e.target.value);
      const v = $('vidTl'); if (v) v.value = e.target.value;
      if (openSheet._re) openSheet._re();
    };
  }
  function closeSheet() { $('qdaSheet')?.remove(); $('qdaSheetBg')?.remove(); openSheet._re = null; }
  window.qdaSheet = { open: openSheet, close: closeSheet };

  // ================= İzah =================
  const POS_AZ = { noun: 'İsim', 'proper noun': 'Xüsusi isim', verb: 'Fel', adjective: 'Sifət', adverb: 'Zərf', pronoun: 'Əvəzlik', preposition: 'Sözönü (önlük)',
    postposition: 'Qoşma', conjunction: 'Bağlayıcı', article: 'Artikl', determiner: 'Təyinedici', interjection: 'Nida', numeral: 'Say', number: 'Say', particle: 'Ədat',
    participle: 'Feili sifət', phrase: 'İfadə', prefix: 'Ön şəkilçi', suffix: 'Şəkilçi', contraction: 'Qısaltma' };
  const wikiCache = new Map();
  async function wiktionary(word, lang) {
    const tries = [...new Set([word, word.toLowerCase(), word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()])];
    for (const w of tries) {
      const key = w;
      let data = wikiCache.get(key);
      if (data === undefined) {
        try {
          const r = await fetch(`https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(w)}?redirect=true`);
          data = r.ok ? await r.json() : null;
        } catch (e) { data = null; }
        wikiCache.set(key, data);
      }
      const entries = data && (data[lang] || null);
      if (entries && entries.length) return { word: w, entries };
    }
    return null;
  }
  const strip = (h) => { const d = document.createElement('div'); d.innerHTML = String(h || ''); return d.textContent.replace(/\s+/g, ' ').trim(); };

  const DE_ART = { der: 'der → kişi cinsi (maskulin); bəzən cəm/qadın cinsi (Genitiv/Dativ)', die: 'die → qadın cinsi (feminin) və ya cəm', das: 'das → orta cins (neytral)',
    den: 'den → kişi cinsi Akkusativ və ya cəm Dativ', dem: 'dem → kişi/orta cins Dativ', des: 'des → kişi/orta cins Genitiv',
    ein: 'ein → kişi və ya orta cins (qeyri-müəyyən)', eine: 'eine → qadın cinsi (qeyri-müəyyən)', einen: 'einen → kişi cinsi Akkusativ', einem: 'einem → kişi/orta cins Dativ', einer: 'einer → qadın cinsi Dativ/Genitiv' };
  const EN_ART = { the: 'the → müəyyən artikl', a: 'a → qeyri-müəyyən artikl', an: 'an → qeyri-müəyyən artikl', to: 'to → çox vaxt feldən əvvəl gəlir (to + fel)' };

  function corpusSentences() {
    const out = [];
    try { state.docs.forEach(d => d.pages.forEach(p => splitIntoSentences(p.text).forEach(s => out.push(s.trim())))); } catch (e) {}
    try { (window.__qdaVideo?.cues || []).forEach(c => out.push(c.t)); } catch (e) {}
    return out;
  }
  const tokens = (s) => (String(s).match(/\p{L}[\p{L}'’-]*/gu) || []);

  function positionInfo(word, ctx) {
    const lw = word.toLowerCase();
    const tk = tokens(ctx);
    const i = tk.findIndex(t => t.toLowerCase() === lw);
    if (i < 0) return '';
    const n = tk.length;
    const where = n <= 2 ? '' : i === 0 ? 'cümlənin əvvəlində' : i === n - 1 ? 'cümlənin sonunda' : i < n / 3 ? 'cümlənin əvvəl hissəsində' : i > (2 * n) / 3 ? 'cümlənin son hissəsində' : 'cümlənin ortasında';
    const prev = tk[i - 1], next = tk[i + 1];
    const lines = [`Bu cümlədə <b>${i + 1}-ci söz</b> (cəmi ${n} söz)${where ? ', ' + where : ''}.`];
    if (prev) lines.push(`Əvvəlki söz: <b>${esc(prev)}</b>${next ? ` · Sonrakı söz: <b>${esc(next)}</b>` : ''}`);
    else if (next) lines.push(`Sonrakı söz: <b>${esc(next)}</b>`);
    const pl = (prev || '').toLowerCase();
    if (DE_ART[pl]) lines.push(`Qabağındakı artikl: ${DE_ART[pl]} → bu söz çox güman <b>isimdir</b>.`);
    else if (EN_ART[pl]) lines.push(`Qabağındakı söz: ${EN_ART[pl]}.`);
    if (i > 0 && /^\p{Lu}/u.test(word) && /^[a-zäöüß]/i.test(word) && /[äöüß]|\b(der|die|das|und|ist|nicht|ich)\b/i.test(ctx)) lines.push('Cümlənin ortasında böyük hərflə yazılıb → alman dilində bu adətən <b>isim</b> deməkdir.');
    if (i === 1 && /\b(ich|du|er|sie|es|wir|ihr)\b/i.test(tk[0] || '')) lines.push('Alman dilində 2-ci yerdə dayanan söz çox vaxt <b>feldir</b> (Verb).');
    return lines.join('<br>');
  }

  function corpusInfo(word) {
    const lw = word.toLowerCase();
    const sents = corpusSentences().filter(s => tokens(s).some(t => t.toLowerCase() === lw));
    if (!sents.length) return { html: '<p class="text-xs text-slate-500">Sənədlərdə və açıq videoda bu söz tapılmadı.</p>', n: 0 };
    let a = 0, m = 0, z = 0;
    const L = new Map(), R = new Map();
    sents.forEach(s => {
      const tk = tokens(s); const i = tk.findIndex(t => t.toLowerCase() === lw); const n = tk.length;
      if (i === 0) a++; else if (i === n - 1) z++; else m++;
      if (tk[i - 1]) L.set(tk[i - 1].toLowerCase(), (L.get(tk[i - 1].toLowerCase()) || 0) + 1);
      if (tk[i + 1]) R.set(tk[i + 1].toLowerCase(), (R.get(tk[i + 1].toLowerCase()) || 0) + 1);
    });
    const pct = (x) => Math.round((x / sents.length) * 100);
    const top = (mp) => [...mp.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([w, c]) => `${esc(w)} <span class="text-slate-400">${c}×</span>`).join(', ') || '—';
    const ex = sents.slice(0, 3).map(s => `<li class="mb-1">${esc(s).replace(new RegExp(`(^|[^\\p{L}])(${lw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=$|[^\\p{L}])`, 'giu'), '$1<mark>$2</mark>')}</li>`).join('');
    return {
      n: sents.length,
      html: `<p class="text-xs mb-1"><b>${sents.length}</b> cümlədə keçir. Yeri: əvvəldə ${pct(a)}% · ortada ${pct(m)}% · sonda ${pct(z)}%</p>
        <p class="text-xs mb-1">Çox vaxt <b>qabağında</b>: ${top(L)}</p>
        <p class="text-xs mb-1">Çox vaxt <b>arxasında</b>: ${top(R)}</p>
        <ul class="text-[11.5px] text-slate-700 list-disc pl-4 mt-1">${ex}</ul>`
    };
  }

  async function explain(text, ctx) {
    text = String(text || '').trim().replace(/^[.,!?;:"“”„«»()]+|[.,!?;:"“”„«»()]+$/g, '');
    if (!text) { showToast('Söz və ya cümlə yazın'); return; }
    const isWord = !/\s/.test(text);
    const render = async () => {
      const pair = trPairFor(text, ctx);
      const [src, tg] = pair.split('|');
      const head = `<div class="flex items-start justify-between gap-2"><div>
          <p class="text-lg font-bold text-slate-900 leading-tight">${esc(text)}</p>
          <p class="text-[11px] text-indigo-700 font-semibold">${isWord ? 'Söz' : TYPE_AZ[sentenceType(text)] + (tenseOf(text) ? ' · ⏱ ' + TENSE_AZ[tenseOf(text).t] + ' (' + esc(tenseOf(text).d) + ')' : '')} · dil: ${LN[src] || src.toUpperCase()}</p></div></div>
        <div class="flex flex-wrap gap-1 mt-2">
          ${window.qdaKnown ? window.qdaKnown.btn(text) : ''} ${unkBtn(text)}
          <button type="button" data-qx="speak" class="sl-btn">🔊</button>
          <button type="button" data-qx="copy" class="sl-btn">📋 Kopyala</button>
          <button type="button" data-qx="save" class="sl-btn" style="border-color:#fcd34d;color:#b45309">★ Dəftər</button>
        </div>
        <h4>Tərcümə → ${LN[tg]}</h4><div class="qx-box" data-qx-tr>...</div>`;
      if (isWord) {
        openSheet(head + `
          ${window.qdaWordExtra ? window.qdaWordExtra(text, src) : ''}
          <h4>Nə deməkdir (lüğət)</h4><div class="qx-box" data-qx-dict>Lüğətdə axtarılır...</div>
          ${ctx ? `<h4>Bu cümlədə yeri</h4><div class="qx-box"><p class="text-[11.5px] text-slate-500 mb-1">${esc(ctx)}</p><p class="text-xs">${positionInfo(text, ctx) || '—'}</p></div>` : ''}
          <h4>Mətnlərdə və videoda işlənməsi</h4><div class="qx-box">${corpusInfo(text).html}</div>`);
      } else {
        const tk = tokens(text).slice(0, 16);
        openSheet(head + `
          <h4>Söz-söz izah</h4><div class="qx-box" data-qx-words>${tk.map(w => `<span class="qx-chip" data-qx-w="${esc(w)}">${esc(w)}<small>…</small></span>`).join('')}</div>
          <p class="text-[10.5px] text-slate-400 mt-1">Sözə toxunun → ətraflı izah. Narıncı = bilmədiyiniz sözlər.</p>`);
        $('qdaSheet').querySelectorAll('[data-qx-w]').forEach(async (el) => {
          const w = el.dataset.qxW;
          if (unk.has(norm(w))) el.style.background = '#ffedd5';
          const t2 = await fetchTranslation(w, trPairFor(w, text));
          const sm = el.querySelector('small'); if (sm) sm.textContent = t2 || '—';
        });
      }
      openSheet._re = render;
      const sheet = $('qdaSheet');
      sheet.onclick = async (e) => {
        const w = e.target.closest('[data-qx-w]');
        if (w) { explain(w.dataset.qxW, text); return; }
        const b = e.target.closest('[data-qx]');
        if (!b) return;
        if (b.dataset.qx === 'speak') speakText(text, pair);
        else if (b.dataset.qx === 'copy') copyToClipboard(text + ' — ' + (sheet.querySelector('[data-qx-tr]')?.textContent || ''), 'Kopyalandı');
        else if (b.dataset.qx === 'save') { try { addWordToVocab(text, sheet.querySelector('[data-qx-tr]')?.textContent || '', ctx || ''); } catch (er) {} }
      };
      fetchTranslation(text, pair).then(t => { const el = sheet.querySelector('[data-qx-tr]'); if (el && sheet.isConnected) el.textContent = t || 'Tərcümə tapılmadı'; });
      if (isWord) {
        const res = await wiktionary(text, src);
        const box = sheet.querySelector('[data-qx-dict]');
        if (!box || !sheet.isConnected) return;
        if (!res) { box.innerHTML = '<p class="text-xs text-slate-500">Lüğətdə tapılmadı (və ya internet yoxdur). Yuxarıdakı tərcüməyə və aşağıdakı nümunələrə baxın.</p>'; return; }
        const rows = [];
        res.entries.slice(0, 3).forEach(en => {
          const pos = POS_AZ[String(en.partOfSpeech || '').toLowerCase()] || en.partOfSpeech || '';
          (en.definitions || []).filter(d => strip(d.definition)).slice(0, 2).forEach(d => rows.push({ pos, def: strip(d.definition) }));
        });
        box.innerHTML = rows.length ? rows.map((r, i) => `<div class="mb-1.5"><span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800">${esc(r.pos)}</span>
            <span class="text-xs" data-qx-def="${i}">${esc(r.def)}</span><br><span class="text-[10.5px] text-slate-400">${tg !== 'en' ? esc(r.def) : ''}</span></div>`).join('') +
          `<p class="text-[10px] text-slate-400">Mənbə: Wiktionary</p>` : '<p class="text-xs text-slate-500">Lüğətdə izah tapılmadı.</p>';
        if (tg !== 'en') rows.forEach(async (r, i) => {
          const t = await fetchTranslation(r.def, 'en|' + tg);
          const el = box.querySelector(`[data-qx-def="${i}"]`); if (el && t) el.textContent = t;
        });
      }
    };
    render();
  }
  window.qdaExplain = explain;

  // ================= Analiz: sual cümlələri + söz izahı kartları =================
  function allSentences(src) {
    if (src === 'video') {
      let lib = []; try { lib = JSON.parse(localStorage.getItem('qda_videos_v1') || '[]'); } catch (e) {}
      const out = [];
      lib.forEach(v => joinCues(v.cues || []).forEach(x => out.push({ text: x.text, meta: `🎬 ${v.title || 'Video'} · ${Math.floor(v.cues[x.i].s / 60)}:${String(Math.floor(v.cues[x.i].s % 60)).padStart(2, '0')}` })));
      return out;
    }
    const out = [];
    state.docs.forEach(d => d.pages.forEach((p, pi) => splitIntoSentences(p.text).forEach(s => out.push({ text: s.trim(), meta: `${d.name} · səh. ${p.page || pi + 1}`, docId: d.id, pageIdx: pi }))));
    return out;
  }
  function renderPrepCard(host) {
    let card = $('prepCard');
    if (!card) {
      host.insertAdjacentHTML('beforeend', `<div id="prepCard" class="bg-white border border-slate-200 rounded-xl p-4 mt-4">
        <h3 class="text-sm font-bold text-slate-900">🔤 Sözönülər (aus, auf, mit, von...)</h3>
        <p class="text-[11px] text-slate-500 mb-2">Alman cümlələrində sözönüləri və ayrılan fel hissələri: mənası, halı (Dativ/Akkusativ) və işləndiyi cümlələr</p>
        <div class="flex gap-1 mb-2">
          <button type="button" data-psrc="docs" class="flex-1 text-xs font-semibold py-1.5 rounded-lg"></button>
          <button type="button" data-psrc="video" class="flex-1 text-xs font-semibold py-1.5 rounded-lg"></button>
        </div>
        <div class="flex flex-wrap gap-1 mb-2" data-prep-box></div>
        <div data-prep-info></div>
        <div id="prepBody" class="max-h-[420px] overflow-y-auto scroll-thin"></div>
      </div>`);
      card = $('prepCard');
      card.onclick = (e) => {
        const a = e.target.closest('[data-psrc]'); if (a) { renderPrepCard.src = a.dataset.psrc; renderPrepCard(host); return; }
        const b = e.target.closest('[data-prepc]'); if (b) { renderPrepCard.w = b.dataset.prepc; renderPrepCard(host); }
      };
    }
    const src = renderPrepCard.src || 'docs';
    const pick = (arr) => arr.map(x => ({ ...x, hits: findPreps(x.text) })).filter(x => x.hits.length);
    const ds = pick(allSentences('docs')), vs = pick(allSentences('video'));
    card.querySelectorAll('[data-psrc]').forEach(b => {
      const on = b.dataset.psrc === src;
      b.textContent = b.dataset.psrc === 'docs' ? `📄 Sənədlər (${ds.length})` : `🎬 Video (${vs.length})`;
      b.className = `flex-1 text-xs font-semibold py-1.5 rounded-lg ${on ? 'bg-cyan-600 text-white' : 'bg-slate-100 text-slate-600'}`;
    });
    const items = src === 'video' ? vs : ds;
    const cnt = new Map();
    items.forEach(x => [...new Set(x.hits.map(h => h.w))].forEach(w => cnt.set(w, (cnt.get(w) || 0) + 1)));
    let w = renderPrepCard.w || '';
    if (w && !cnt.has(w)) w = '';
    if (!w && cnt.size) w = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0][0];
    card.querySelector('[data-prep-box]').innerHTML = [...cnt.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `<button type="button" data-prepc="${k}" class="text-[11px] font-bold px-2 py-0.5 rounded-full border" style="${k === w ? 'background:#0891b2;color:#fff;border-color:#0891b2' : 'background:#fff;color:#0e7490;border-color:#67e8f9'}">${k} <span style="opacity:.7">${n}</span></button>`).join('') || '<p class="text-xs text-slate-400">Alman cümləsində sözönü tapılmadı.</p>';
    card.querySelector('[data-prep-info]').innerHTML = w ? `<div class="text-[11.5px] text-slate-700 bg-cyan-50 rounded-md p-2 border border-cyan-100 mb-2">${prepInfoHtml(w)}</div>` : '';
    $('prepBody').innerHTML = w ? listBlock(items.filter(x => x.hits.some(h => h.w === w)).map(x => ({ ...x, meta: `${x.meta} · ${x.hits.filter(h => h.w === w).map(h => h.note).join(' · ')}` })), '') : '';
  }
  function renderTenseCard(host) {
    let card = $('tenseCard');
    if (!card) {
      host.insertAdjacentHTML('beforeend', `<div id="tenseCard" class="bg-white border border-slate-200 rounded-xl p-4 mt-4">
        <h3 class="text-sm font-bold text-slate-900">⏱ Zamanlar</h3>
        <p class="text-[11px] text-slate-500 mb-2">Cümlələr hansı zamandadır — keçmiş, indiki, gələcək (təxmini təhlil)</p>
        <div class="flex gap-1 mb-2" data-tsrc-box>
          <button type="button" data-tsrc="docs" class="flex-1 text-xs font-semibold py-1.5 rounded-lg"></button>
          <button type="button" data-tsrc="video" class="flex-1 text-xs font-semibold py-1.5 rounded-lg"></button>
        </div>
        <div class="flex flex-wrap gap-1 mb-2" data-tense-box></div>
        <div id="tenseBody" class="max-h-[420px] overflow-y-auto scroll-thin"></div>
      </div>`);
      card = $('tenseCard');
      card.onclick = (e) => {
        const a = e.target.closest('[data-tsrc]'); if (a) { renderTenseCard.src = a.dataset.tsrc; renderTenseCard(host); return; }
        const b = e.target.closest('[data-tense]'); if (b) { renderTenseCard.t = b.dataset.tense; renderTenseCard(host); }
      };
    }
    const src = renderTenseCard.src || 'docs', tt = renderTenseCard.t || 'past';
    const ds = allSentences('docs'), vs = allSentences('video');
    card.querySelectorAll('[data-tsrc]').forEach(b => {
      const on = b.dataset.tsrc === src;
      b.textContent = b.dataset.tsrc === 'docs' ? `📄 Sənədlər (${ds.length})` : `🎬 Video (${vs.length})`;
      b.className = `flex-1 text-xs font-semibold py-1.5 rounded-lg ${on ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`;
    });
    const items = (src === 'video' ? vs : ds).map(x => ({ ...x, tense: tenseOf(x.text) })).filter(x => x.tense);
    const cnt = { past: 0, present: 0, future: 0 }, dcnt = {};
    items.forEach(x => { cnt[x.tense.t]++; if (x.tense.de) dcnt[x.tense.de] = (dcnt[x.tense.de] || 0) + 1; });
    card.querySelector('[data-tense-box]').innerHTML = ['past', 'present', 'future'].map(k => tenseChip(k, cnt[k], tt === k)).join('') +
      (Object.keys(dcnt).length ? `<p class="w-full text-[10.5px] font-semibold text-violet-700 mt-1">🇩🇪 Alman dilinin 6 zamanı:</p>${DE_TENSES.map(k => window.qdaDeTenseChip(k, dcnt[k] || 0, tt === 'de:' + k)).join('')}` : '');
    $('tenseBody').innerHTML = listBlock(items.filter(x => tt.startsWith('de:') ? x.tense.de === tt.slice(3) : x.tense.t === tt).map(x => ({ ...x, meta: `${x.meta} · ${x.tense.d}` })), 'Bu zamanda cümlə tapılmadı.');
  }

  // ================= Öyrənmə planı =================
  const PLAN_KEY = 'qda_plan_v1';
  const LVL = { a: { n: 'Başlanğıc', wpm: 50, mpw: 1.5 }, b: { n: 'Orta', wpm: 90, mpw: 1.0 }, c: { n: 'Yaxşı', wpm: 140, mpw: 0.6 } };
  const planPrefs = () => { try { return Object.assign({ min: 20, lvl: 'a', src: 'all' }, JSON.parse(localStorage.getItem(PLAN_KEY) || '{}')); } catch (e) { return { min: 20, lvl: 'a', src: 'all' }; } };
  const savePlan = (o) => localStorage.setItem(PLAN_KEY, JSON.stringify(Object.assign(planPrefs(), o)));
  function planSources() {
    const out = [];
    state.docs.forEach(d => out.push({ id: 'doc:' + d.id, name: '📄 ' + d.name, text: () => d.pages.map(p => p.text).join('\n') }));
    let lib = []; try { lib = JSON.parse(localStorage.getItem('qda_videos_v1') || '[]'); } catch (e) {}
    lib.filter(v => (v.cues || []).length).forEach(v => out.push({ id: 'vid:' + v.id, name: '🎬 ' + (v.title || 'Video'), text: () => v.cues.map(c => c.t).join('\n') }));
    const cv = window.__qdaVideo && window.__qdaVideo.cur;
    if (cv && (cv.cues || []).length && !out.some(o => o.id === 'vid:' + cv.id)) out.push({ id: 'vid:' + cv.id, name: '🎬 ' + (cv.title || 'Video'), text: () => cv.cues.map(c => c.t).join('\n') });
    return out;
  }
  function planCalc(text, min, lvl) {
    const L = LVL[lvl] || LVL.a;
    const toks = String(text).toLowerCase().match(/\p{L}{2,}/gu) || [];
    const uniq = new Set(toks);
    const kn = window.qdaKnown ? [...uniq].filter(w => window.qdaKnown.has(w)).length : 0;
    const neu = uniq.size - kn;
    const sents = splitIntoSentences(String(text)).length;
    const readMin = toks.length / L.wpm * 2;          // 2 dəfə oxu/dinlə
    const wordMin = neu * L.mpw;                       // yeni söz + təkrarlar
    const total = Math.max(1, Math.round(readMin + wordMin));
    const days = Math.max(1, Math.ceil(total / min));
    return { toks: toks.length, uniq: uniq.size, kn, neu, sents, readMin: Math.round(readMin), wordMin: Math.round(wordMin), total, days,
      wPerDay: Math.ceil(neu / days), tPerDay: Math.ceil(toks.length / days), sPerDay: Math.ceil(sents / days) };
  }
  const durAz = (d) => d < 7 ? `${d} gün` : d < 60 ? `${Math.round(d / 7 * 10) / 10} həftə` : `${Math.round(d / 30 * 10) / 10} ay`;
  const hrs = (m) => m < 60 ? `${m} dəq` : `${Math.floor(m / 60)} saat ${m % 60 ? (m % 60) + ' dəq' : ''}`;
  function planHtml(fixedSrc) {
    const pr = planPrefs();
    const srcs = planSources();
    let src = fixedSrc || pr.src;
    let text, label;
    if (src === 'all' || !srcs.some(o => o.id === src)) { src = fixedSrc && srcs.some(o => o.id === fixedSrc) ? fixedSrc : 'all'; }
    if (src === 'all') { text = srcs.map(o => o.text()).join('\n'); label = 'Bütün sənəd və videolar'; }
    else { const o = srcs.find(x => x.id === src); text = o.text(); label = o.name; }
    if (!String(text).trim()) return `<p class="text-sm text-slate-500 py-2">Əvvəl sənəd və ya altyazı yükləyin.</p>`;
    const r = planCalc(text, pr.min, pr.lvl);
    const ed = new Date(Date.now() + r.days * 864e5);
    const end = `${ed.getDate()} ${['yanvar','fevral','mart','aprel','may','iyun','iyul','avqust','sentyabr','oktyabr','noyabr','dekabr'][ed.getMonth()]} ${ed.getFullYear()}`;
    const chip = (attr, v, on, t) => `<button type="button" ${attr}="${v}" class="text-[11px] font-bold px-2 py-1 rounded-full border" style="${on ? 'background:#4f46e5;color:#fff;border-color:#4f46e5' : 'background:#fff;color:#334155;border-color:#cbd5e1'}">${t}</button>`;
    const cmp = [10, 15, 20, 30, 45, 60, 90].map(m => { const d = Math.max(1, Math.ceil(r.total / m)); return `<tr style="${m === pr.min ? 'background:#eef2ff;font-weight:700' : ''}"><td class="py-1 px-2">${m} dəq/gün</td><td class="py-1 px-2">${durAz(d)}</td><td class="py-1 px-2 text-slate-500">${d} gün</td></tr>`; }).join('');
    return `<div data-plan-root data-fixed="${fixedSrc || ''}">
      ${fixedSrc ? `<p class="text-[11px] text-slate-500 mb-2">${esc(label)}</p>` : `<select data-plan-src class="w-full text-xs px-2 py-1.5 mb-2 rounded-lg border border-slate-200 bg-white">
        <option value="all" ${src === 'all' ? 'selected' : ''}>Bütün sənəd və videolar</option>${srcs.map(o => `<option value="${esc(o.id)}" ${o.id === src ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select>`}
      <p class="text-[11px] font-semibold text-slate-600 mb-1">Gündə nə qədər vaxt ayırırsınız?</p>
      <div class="flex flex-wrap gap-1 mb-2">${[10, 15, 20, 30, 45, 60, 90].map(m => chip('data-plan-min', m, m === pr.min, m + ' dəq')).join('')}</div>
      <p class="text-[11px] font-semibold text-slate-600 mb-1">Səviyyəniz</p>
      <div class="flex flex-wrap gap-1 mb-3">${Object.keys(LVL).map(k => chip('data-plan-lvl', k, k === pr.lvl, LVL[k].n)).join('')}</div>
      <div class="rounded-xl p-3 mb-2" style="background:#eef2ff;border:1px solid #c7d2fe">
        <p class="text-[11px] text-indigo-700">Gündə ${pr.min} dəqiqə ilə</p>
        <p class="text-2xl font-black text-indigo-900">≈ ${durAz(r.days)}</p>
        <p class="text-[11px] text-indigo-700">${r.days} gün · bitmə tarixi ≈ ${end} · cəmi ${hrs(r.total)}</p>
      </div>
      <div class="grid grid-cols-2 gap-1.5 text-[11px] mb-2">
        <div class="rounded-lg bg-slate-50 p-2"><b class="text-sm">${r.toks}</b><br>söz (mətndə)</div>
        <div class="rounded-lg bg-slate-50 p-2"><b class="text-sm">${r.uniq}</b><br>fərqli söz</div>
        <div class="rounded-lg bg-emerald-50 p-2"><b class="text-sm">${r.kn}</b><br>bildiyiniz</div>
        <div class="rounded-lg bg-orange-50 p-2"><b class="text-sm">${r.neu}</b><br>öyrəniləcək</div>
      </div>
      <p class="text-[11px] font-bold text-slate-700 mb-1">📌 Gündəlik plan</p>
      <ul class="text-[12px] text-slate-700 mb-2 list-disc pl-5">
        <li>${r.wPerDay} yeni söz öyrənin (Bilirəm/Bilmirəm ilə işarələyin)</li>
        <li>${r.sPerDay} cümlə (~${r.tPerDay} söz) oxuyun/dinləyin</li>
        <li>Vaxt: ~${hrs(r.readMin)} oxu + ~${hrs(r.wordMin)} söz təkrarı (cəmi)</li>
      </ul>
      <p class="text-[11px] font-bold text-slate-700 mb-1">⏱ Müqayisə</p>
      <table class="w-full text-[12px] mb-2">${cmp}</table>
      <p class="text-[10px] text-slate-400">Təxmini hesab: mətn 2 dəfə oxunur (${LVL[pr.lvl].wpm} söz/dəq), hər yeni söz təkrarlarla birlikdə ~${LVL[pr.lvl].mpw} dəq. Bildiyiniz sözlər çıxılır — nə qədər çox "Bilirəm" desəniz, müddət o qədər qısalır.</p>
    </div>`;
  }
  function bindPlan(box, rerender) {
    box.onclick = (e) => {
      const m = e.target.closest('[data-plan-min]'); if (m) { savePlan({ min: +m.dataset.planMin }); rerender(); return; }
      const l = e.target.closest('[data-plan-lvl]'); if (l) { savePlan({ lvl: l.dataset.planLvl }); rerender(); }
    };
    box.onchange = (e) => { if (e.target.matches('[data-plan-src]')) { savePlan({ src: e.target.value }); rerender(); } };
  }
  function openPlan(fixedSrc) {
    const show = () => { openSheet(`<p class="text-base font-bold text-slate-900 mb-1">📅 Öyrənmə planı</p>${planHtml(fixedSrc)}`); bindPlan($('qdaSheetBody'), show); };
    show();
  }
  function renderPlanCard(host) {
    let card = $('planCard');
    if (!card) {
      const after = $('wordExplainCard');
      const html = `<div id="planCard" class="bg-white border border-indigo-200 rounded-xl p-4 mb-4"><h3 class="text-sm font-bold text-slate-900">📅 Öyrənmə planı</h3>
        <p class="text-[11px] text-slate-500 mb-2">Gündə ayırdığınız vaxta görə mətni neçə gün/həftə/aya öyrənəcəyinizi hesablayır</p><div id="planBody"></div></div>`;
      if (after) after.insertAdjacentHTML('afterend', html); else host.insertAdjacentHTML('afterbegin', html);
      card = $('planCard');
    }
    const body = $('planBody');
    const re = () => { body.innerHTML = planHtml(''); };
    re(); bindPlan(body, re);
  }
  window.qdaPlan = { open: openPlan, calc: planCalc, sources: planSources };
  window.qdaAllSentences = (src) => allSentences(src);
  window.qdaSentList = (items, empty) => listBlock(items, empty);

  function renderAnalysisCards() {
    const host = $('tab-analysis');
    if (!host) return;
    if (!$('wordExplainCard')) {
      host.insertAdjacentHTML('afterbegin', `<div id="wordExplainCard" class="bg-white border border-indigo-200 rounded-xl p-3 mb-4">
        <h3 class="text-sm font-bold text-slate-900 mb-1">🔎 Söz izahı</h3>
        <p class="text-[11px] text-slate-500 mb-2">Söz və ya cümlə yazın → tərcüməsi, nə deməkdir (isim/fel...), cümlədə yeri və nümunələr.</p>
        <div class="flex gap-1.5"><input id="wordExplainInput" type="search" placeholder="məs. Hund, собака, although..." class="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-400">
        <button type="button" id="wordExplainBtn" class="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold">İzah et</button></div>
      </div>`);
      const go = () => explain($('wordExplainInput').value, '');
      $('wordExplainBtn').onclick = go;
      $('wordExplainInput').onkeydown = (e) => { if (e.key === 'Enter') go(); };
    }
    renderPlanCard(host);
    renderTenseCard(host);
    renderPrepCard(host);
    let card = $('qSentCard');
    if (!card) {
      host.insertAdjacentHTML('beforeend', `<div id="qSentCard" class="bg-white border border-slate-200 rounded-xl p-4 mt-4">
        <div class="flex items-center justify-between gap-2 mb-2">
          <div><h3 class="text-sm font-bold text-slate-900">❓ Sual cümlələri</h3>
          <p class="text-[11px] text-slate-500">Bütün sənədlərdə və videoların altyazılarında</p></div>
          <button type="button" id="qSentCopyBtn" class="text-[11px] font-semibold px-2 py-1 rounded-lg bg-slate-100 text-slate-700">Kopyala</button>
        </div>
        <div class="flex gap-1 mb-2" id="qSentTabs">
          <button type="button" data-qtab="docs" class="flex-1 text-xs font-semibold py-1.5 rounded-lg"></button>
          <button type="button" data-qtab="video" class="flex-1 text-xs font-semibold py-1.5 rounded-lg"></button>
        </div>
        <div id="qSentBody" class="max-h-[420px] overflow-y-auto scroll-thin"></div>
      </div>`);
      card = $('qSentCard');
      card.querySelectorAll('[data-qtab]').forEach(b => b.onclick = () => { renderAnalysisCards.tab = b.dataset.qtab; renderAnalysisCards(); });
      $('qSentCopyBtn').onclick = () => {
        const items = renderAnalysisCards.tab === 'video' ? videoQuestions() : docQuestions(state.docs);
        items.length ? copyToClipboard(items.map(x => x.text).join('\n'), 'Suallar kopyalandı') : showToast('Sual cümləsi yoxdur');
      };
    }
    const tab = renderAnalysisCards.tab || 'docs';
    const dq = docQuestions(state.docs), vq = videoQuestions();
    card.querySelectorAll('[data-qtab]').forEach(b => {
      const on = b.dataset.qtab === tab;
      b.textContent = b.dataset.qtab === 'docs' ? `📄 Sənədlər (${dq.length})` : `🎬 Video (${vq.length})`;
      b.className = `flex-1 text-xs font-semibold py-1.5 rounded-lg ${on ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`;
    });
    $('qSentBody').innerHTML = listBlock(tab === 'video' ? vq : dq, 'Sual cümləsi tapılmadı.');
  }

  // ================= Sənədlər: "❓ Suallar" düyməsi =================
  function addDocQButton() {
    const anchor = $('docLangPair') || $('tapTranslateToggle')?.closest('label');
    if (!anchor || $('docQBtn')) return;
    anchor.insertAdjacentHTML('afterend', `<button type="button" id="docQBtn" class="px-2 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-[11px] font-bold">❓ Suallar</button><button type="button" id="docPlanBtn" class="px-2 py-1 rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-800 text-[11px] font-bold">📅 Plan</button>`);
    $('docPlanBtn').onclick = () => { if (!state.docs.some(d => d.id === state.activeDocId)) { showToast('Əvvəl sənəd açın'); return; } openPlan('doc:' + state.activeDocId); };
    $('docQBtn').onclick = () => {
      const doc = state.docs.find(d => d.id === state.activeDocId);
      if (!doc) { showToast('Əvvəl sənəd açın'); return; }
      const items = docQuestions([doc]);
      const show = () => openSheet(`<p class="text-base font-bold text-slate-900">❓ Sual cümlələri</p>
        <p class="text-[11px] text-slate-500 mb-2">${esc(doc.name)} — ${items.length} sual</p>${listBlock(items, 'Bu sənəddə sual cümləsi tapılmadı.')}`);
      show(); openSheet._re = show;
    };
  }
  addDocQButton();
  setTimeout(addDocQButton, 800);

  // ================= Bilirəm bölməsi: "Bilmədiklərim" kartı =================
  function renderUnkCard() { $('unkCard')?.remove(); }
  function renderUnkCardOld() {
    const host = $('tab-known');
    if (!host) return;
    let card = $('unkCard');
    if (!card) {
      const kc = $('knownCard');
      const html = `<div id="unkCard" class="bg-white border border-orange-200 rounded-xl p-4 mb-4 max-w-3xl mx-auto">
        <div class="flex items-center justify-between gap-2 mb-2">
          <h3 class="text-sm font-bold text-orange-800">✗ Bilmədiklərim <span id="unkCount" class="text-orange-500"></span></h3>
          <div class="flex gap-1">
            <button type="button" id="unkCopyBtn" class="text-[11px] font-semibold px-2 py-1 rounded-lg bg-slate-100 text-slate-700">Kopyala</button>
            <button type="button" id="unkShareBtn" class="text-[11px] font-semibold px-2 py-1 rounded-lg bg-orange-600 text-white">Paylaş / TXT</button>
          </div>
        </div>
        <p class="text-[11px] text-slate-500 mb-2">Videoda cümlədəki sözə toxunanda və ya "? Bilmirəm" basanda bura düşür. Öyrənəndə "✓ Bilirəm" basın.</p>
        <input id="unkSearch" type="search" placeholder="Axtar..." class="w-full mb-2 px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-orange-400">
        <div id="unkList" class="space-y-1 max-h-[360px] overflow-y-auto scroll-thin"></div>
      </div>`;
      if (kc) kc.insertAdjacentHTML('afterend', html); else host.insertAdjacentHTML('afterbegin', html);
      card = $('unkCard');
      $('unkCopyBtn').onclick = () => unk.size ? copyToClipboard([...unk].join('\n'), 'Siyahı kopyalandı') : showToast('Siyahı boşdur');
      $('unkShareBtn').onclick = () => exportTextAsFileOrShare([...unk].join('\n'), 'bilmediklerim.txt', 'Bilmədiklərim');
      $('unkSearch').oninput = () => renderUnkCard();
      $('unkList').onclick = async (e) => {
        const b = e.target.closest('[data-uact]');
        if (!b) return;
        const row = b.closest('[data-uitem]');
        const text = row.dataset.uitem;
        const a = b.dataset.uact;
        if (a === 'speak') speakText(text, trPairFor(text));
        else if (a === 'del') setUnknown(text, false);
        else if (a === 'known') { unk.delete(norm(text)); saveUnk(); window.qdaKnownWords?.merge([text]); paintAll(); renderUnkCard(); showToast('✓ Bilinənlərə keçdi'); }
        else if (a === 'copy') copyToClipboard(text, 'Kopyalandı');
        else if (a === 'share') { if (navigator.share) { try { await navigator.share({ text }); } catch (er) {} } else copyToClipboard(text, 'Kopyalandı'); }
        else if (a === 'tr') {
          const out = row.querySelector('[data-uout]');
          out.classList.remove('hidden'); out.textContent = '...';
          out.textContent = (await fetchTranslation(text, trPairFor(text))) || 'Tərcümə tapılmadı';
        }
      };
    }
    const q = norm($('unkSearch').value);
    const items = [...unk].filter(x => !q || x.includes(q)).sort((a, b) => /\s/.test(a) - /\s/.test(b) || a.localeCompare(b));
    $('unkCount').textContent = `(${unk.size})`;
    $('unkList').innerHTML = items.length ? items.map(x => `
      <div class="p-2 rounded-lg bg-orange-50/60 border border-orange-100" data-uitem="${esc(x)}">
        <p class="text-xs text-slate-800">${esc(x)}</p>
        <div class="flex flex-wrap gap-1 mt-1.5">
          <button type="button" data-uact="speak" class="text-[11px] px-2 py-1 rounded bg-white border border-indigo-200 text-indigo-700">🔊</button>
          <button type="button" data-uact="tr" class="text-[11px] px-2 py-1 rounded bg-white border border-emerald-200 text-emerald-700">Tərcümə</button>
          <button type="button" data-explain="${esc(x)}" class="text-[11px] px-2 py-1 rounded bg-white border border-indigo-200 text-indigo-700">ℹ️ İzah</button>
          <button type="button" data-uact="known" class="text-[11px] px-2 py-1 rounded bg-emerald-600 text-white">✓ Bilirəm</button>
          <button type="button" data-uact="copy" class="text-[11px] px-2 py-1 rounded bg-white border border-slate-300 text-slate-700">📋</button>
          <button type="button" data-uact="share" class="text-[11px] px-2 py-1 rounded bg-white border border-sky-300 text-sky-700">📤</button>
          <button type="button" data-uact="del" class="text-[11px] px-2 py-1 rounded bg-white border border-rose-200 text-rose-700 ml-auto">Sil</button>
        </div>
        <p data-uout class="hidden text-[11px] text-emerald-800 mt-1"></p>
      </div>`).join('') : `<p class="text-xs text-slate-400 text-center py-5">${q ? 'Tapılmadı.' : 'Hələ boşdur.'}</p>`;
  }

  // ================= Bağlamalar =================
  const origAnalysis = window.renderAnalysis;
  if (typeof origAnalysis === 'function') {
    window.renderAnalysis = renderAnalysis = function () { const r = origAnalysis.apply(this, arguments); try { renderAnalysisCards(); } catch (e) {} return r; };
  }
  const origSwitch = window.switchTab;
  if (typeof origSwitch === 'function') {
    window.switchTab = switchTab = function (tab) {
      const r = origSwitch.apply(this, arguments);
      try { if (tab === 'known') renderUnkCard(); if (tab === 'analysis') renderAnalysisCards(); if (tab === 'workspace') addDocQButton(); } catch (e) {}
      return r;
    };
  }
  paintAll();
})();
