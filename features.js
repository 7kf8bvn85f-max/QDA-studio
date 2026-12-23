// QDA Studio — əlavə funksiyalar: 4 dildə tərcümə, "Bilirəm" + bilmə faizi, təkrarlanan cümlələr
(function () {
  const KNOWN_KEY = 'qda_known_words_v1';
  let known = new Set();
  try { known = new Set(JSON.parse(localStorage.getItem(KNOWN_KEY) || '[]')); } catch (e) {}
  const KLANG_KEY = 'qda_known_lang_v1';
  let knownLang = {};
  try { knownLang = JSON.parse(localStorage.getItem(KLANG_KEY) || '{}') || {}; } catch (e) {}
  const saveKnown = () => { try { localStorage.setItem(KNOWN_KEY, JSON.stringify([...known])); localStorage.setItem(KLANG_KEY, JSON.stringify(knownLang)); } catch (e) {} };
  // Mətnin dilini təxmin et (köhnə qeydlər və sənədlər üçün)
  // Nəticə yadda saxlanır: eyni cümlə üçün dil təkrar hesablanmır (böyük kitablarda sürət)
  const glCache = new Map();
  function guessLang(text) {
    const key = String(text || '');
    if (key.length <= 400) { const c = glCache.get(key); if (c !== undefined) return c; }
    const r = guessLangRaw(key);
    if (key.length <= 400) { if (glCache.size > 30000) glCache.clear(); glCache.set(key, r); }
    return r;
  }
  function guessLangRaw(text) {
    const t = String(text || '').toLowerCase();
    if (/[а-яё]/.test(t)) return 'ru';
    const ws = t.match(/\p{L}+/gu) || [];
    const sc = { de: 0, en: 0, tr: 0, az: 0 };
    ws.forEach(w => {
      if (/ə/.test(w)) sc.az += 2;
      if (/[äöüß]/.test(w) && !/[ğışç]/.test(w)) sc.de += 2;
      if (/[ğış]/.test(w)) { sc.tr += 1; sc.az += 1; }
      try { if (DE_CORE_WORDS.has(w)) sc.de += 1; } catch (e) {}
      try { if (EN_CORE_WORDS.has(w)) sc.en += 1; } catch (e) {}
      if (/^(the|and|is|are|of|to|in|that|it|you|with|for|this|was|have)$/.test(w)) sc.en += 1;
      if (/^(ve|bir|bu|için|ile|da|de|çok|ne|ama)$/.test(w)) sc.tr += 1;
      if (/^(və|bir|bu|üçün|ilə|da|də|çox|nə|amma)$/.test(w)) sc.az += 1;
    });
    const best = Object.entries(sc).sort((a, b) => b[1] - a[1])[0];
    return best && best[1] > 0 ? best[0] : null;
  }
  // ===== Hər mətnin (söz/cümlə) dilini ayrıca təyin etmək — ikidilli kitablar üçün =====
  const CYR = /[а-яё]/i;
  function latinFallback() {
    const a = document.getElementById('analysisLangFilter')?.value;
    if (a && a !== 'all' && a !== 'ru') return a;
    return 'de';
  }
  function langScores(t) {
    const sc = { de: 0, en: 0, tr: 0, az: 0 };
    (t.match(/\p{L}+/gu) || []).forEach(w => {
      if (/ə/.test(w)) sc.az += 2;
      if (/[äöüß]/.test(w)) sc.de += 2;
      if (/[ğış]/.test(w)) { sc.tr += 1; sc.az += 1; }
      let inDe = false, inEn = false;
      try { inDe = DE_CORE_WORDS.has(w); inEn = EN_CORE_WORDS.has(w); } catch (e) {}
      if (inDe && !inEn) sc.de += 1;
      if (inEn && !inDe) sc.en += 1;
      if (/^(ve|için|ile|çok|ama|değil|gibi|daha)$/.test(w)) sc.tr += 1;
      if (/^(və|üçün|ilə|çox|amma|deyil|kimi|daha)$/.test(w)) sc.az += 1;
    });
    return sc;
  }
  function detectSrc(text, src) {
    const t = String(text || '').trim().toLowerCase();
    if (!t) return src;
    if (CYR.test(t)) return 'ru';
    const sc = langScores(t);
    if (src === 'ru') {
      const b = Object.entries(sc).sort((x, y) => y[1] - x[1])[0];
      return b[1] > 0 ? b[0] : latinFallback();
    }
    const words = t.match(/\p{L}+/gu) || [];
    const best = Object.entries(sc).sort((x, y) => y[1] - x[1])[0];
    if (words.length <= 2) {
      if (best[1] > 0 && best[0] !== src && (sc[src] || 0) === 0) {
        if ((best[0] === 'tr' || best[0] === 'az') && (src === 'tr' || src === 'az')) return src;
        return best[0];
      }
      return src;
    }
    if (best[0] !== src && best[1] >= 2 && best[1] >= (sc[src] || 0) + 2) return best[0];
    return src;
  }
  // Google Translate (pulsuz, qeydiyyatsız). Alınmasa MyMemory-yə qayıdır.
  const gCache = new Map();
  let gFailUntil = 0;
  async function googleTr(text, sl, tl) {
    const clean = String(text || '').trim().slice(0, 1800);
    if (!clean || Date.now() < gFailUntil) return '';
    const key = sl + '|' + tl + '|' + clean;
    if (gCache.has(key)) return gCache.get(key);
    const urls = [
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl || 'auto')}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(clean)}`,
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(sl || 'auto')}&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(clean)}`
    ];
    for (const url of urls) {
      try {
        const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 6000);
        const r = await fetch(url, { signal: ctl.signal });
        clearTimeout(to);
        if (!r.ok) throw new Error('http ' + r.status);
        const data = await r.json();
        let out = '';
        if (Array.isArray(data?.[0]) && Array.isArray(data[0][0])) out = data[0].map(x => (x && x[0]) || '').join('');
        else if (Array.isArray(data)) out = data.map(x => Array.isArray(x) ? x[0] : (typeof x === 'string' ? x : '')).join(' ');
        else if (data?.sentences) out = data.sentences.map(x => x.trans || '').join('');
        out = String(out || '').trim();
        if (!out) throw new Error('empty');
        if (gCache.size > 3000) gCache.clear();
        gCache.set(key, out);
        return out;
      } catch (e) { /* növbəti ünvan */ }
    }
    gFailUntil = Date.now() + 20000; // 20 san. ehtiyat (MyMemory) ilə davam et
    return '';
  }
  window.qdaGoogleTr = googleTr;
  const _fetchTr = fetchTranslation;
  window.fetchTranslation = fetchTranslation = async function (text, langPair) {
    const [s0, tg] = String(langPair || 'de|az').split('|');
    const s1 = detectSrc(text, s0);
    if (s1 === tg) return String(text || '').trim();
    const g = await googleTr(text, s1, tg);
    if (g) return g;
    return _fetchTr(text, s1 + '|' + tg);
  };
  const _speak = speakText;
  window.speakText = speakText = function (text, langPair) {
    const [s0, tg] = String(langPair || 'de|az').split('|');
    return _speak(text, detectSrc(text, s0) + '|' + (tg || 'az'));
  };
  window.qdaLang = { guess: (t) => guessLang(t), detect: detectSrc };
  // Analiz dil filtrini yadda saxla
  (() => {
    const sel = document.getElementById('analysisLangFilter'); if (!sel) return;
    const v = localStorage.getItem('qda_analysis_lang');
    if (v && [...sel.options].some(o => o.value === v)) sel.value = v;
    sel.addEventListener('change', () => { localStorage.setItem('qda_analysis_lang', sel.value); try { updateKnowBadge(); } catch (e) {} });
  })();

  const langOf = (k) => knownLang[k] || guessLang(k) || 'de';
  const docLangCache = new Map();
  function docLang(d) {
    const key = d.id + ':' + d.pages.length;
    if (!docLangCache.has(key)) docLangCache.set(key, guessLang(d.pages.slice(0, 5).map(p => p.text).join(' ').slice(0, 6000)) || 'de');
    return docLangCache.get(key);
  }
  const LANGS = ['az', 'ru', 'tr', 'en', 'de'];
  const srcLang = () => (getPair().split('|')[0] || 'de');
  const norm = (w) => String(w || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!?…;:,"“”„'»«]+$/g, '').trim();
  const knownBtn = (text, extra = '') => {
    const on = known.has(norm(text));
    return `<button type="button" data-known-toggle="${escapeHtml(text)}" class="text-[10px] font-bold px-1.5 py-0.5 rounded border ${on ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-emerald-700 border-emerald-300'} ${extra}">${on ? '✓ Bilirəm' : '+ Bilirəm'}</button>`;
  };

  document.head.insertAdjacentHTML('beforeend', `<style>
    .known-sent{background:#ecfdf5!important;box-shadow:inset 3px 0 0 #10b981}
    .tap-sentence.known-sent{background:#ecfdf5;border-radius:8px;box-shadow:inset 3px 0 0 #10b981}
    .tap-word.known-word{color:#047857;text-decoration:underline dotted #10b981}
    .ml-chip{display:inline-flex;gap:3px;align-items:baseline;font-size:11px;padding:2px 6px;border-radius:6px;background:#fff;border:1px solid #e2e8f0}
    .ml-chip b{font-size:9px;color:#6366f1;text-transform:uppercase}
  </style>`);

  // ===== 1) 4 dildə birdən tərcümə + "Bilirəm" düyməsi =====
  function multiRowHtml(id, word) {
    const isKnown = known.has(norm(word));
    const wsrc = detectSrc(word, srcLang());
    return `<div id="${id}" class="flex flex-wrap items-center gap-1 pt-1" data-ml-word="${escapeHtml(word)}">
      ${LANGS.filter(l => l !== wsrc).map(l => `<span class="ml-chip"><b>${l}</b><span data-ml-out="${l}">…</span></span>`).join('')}
      ${knownBtn(word)}
      ${window.qdaUnknown ? window.qdaUnknown.btn(word) + window.qdaUnknown.explainBtn(word, '') : ''}
    </div>`;
  }

  async function fillMulti(el) {
    const word = el.dataset.mlWord;
    const src = detectSrc(word, srcLang());
    await Promise.all(LANGS.filter(l => l !== src).map(async (l) => {
      const out = el.querySelector(`[data-ml-out="${l}"]`);
      const tr = await fetchTranslation(word, `${src}|${l}`);
      if (out && el.isConnected && el.dataset.mlWord === word) out.textContent = tr || '—';
    }));
  }

  function showMulti(afterEl, id, word) {
    if (!afterEl || !word) return;
    document.getElementById(id)?.remove();
    afterEl.insertAdjacentHTML('afterend', multiRowHtml(id, word));
    fillMulti(document.getElementById(id));
  }

  // Sənəddə sözə toxunanda (mövcud işləyicidən sonra)
  document.addEventListener('click', (e) => {
    const w = e.target.closest('#docViewer .tap-word');
    if (!w) return;
    const sent = w.closest('[data-tap-sid]');
    if (!sent) return;
    const sid = sent.dataset.tapSid;
    const word = (w.dataset.tapWord || w.textContent || '').trim();
    setTimeout(() => showMulti(document.getElementById(`tapWordRow-${sid}`), `tapMulti-${sid}`, word), 0);
  });

  // KWIC-də söz seçiləndə
  const origKWIC = window.renderKWIC;
  if (typeof origKWIC === 'function') {
    window.renderKWIC = renderKWIC = function (rawQuery) {
      const r = origKWIC.apply(this, arguments);
      const q = String(rawQuery || '').trim();
      const sub = document.getElementById('kwicSubtitle');
      document.getElementById('kwicMulti')?.remove();
      if (q && !/\s/.test(q)) showMulti(sub, 'kwicMulti', q);
      else if (q && sub) sub.insertAdjacentHTML('afterend', `<div id="kwicMulti" class="pt-1">${knownBtn(q)}</div>`);
      return r;
    };
  }

  // "Bilirəm" düyməsi
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-known-toggle]');
    if (!btn) return;
    e.stopPropagation();
    const k = norm(btn.dataset.knownToggle);
    if (!k || k === '-') return;
    if (known.has(k)) { known.delete(k); delete knownLang[k]; }
    else { known.add(k); knownLang[k] = /[а-яё]/.test(k) ? 'ru' : (guessLang(k) && /\s/.test(k) ? guessLang(k) : srcLang()); }
    saveKnown();
    const on = known.has(k);
    document.querySelectorAll('[data-known-toggle]').forEach(b => {
      if (norm(b.dataset.knownToggle) !== k) return;
      b.textContent = on ? '✓ Bilirəm' : '+ Bilirəm';
      b.classList.toggle('bg-emerald-600', on); b.classList.toggle('text-white', on); b.classList.toggle('border-emerald-600', on);
      b.classList.toggle('bg-white', !on); b.classList.toggle('text-emerald-700', !on); b.classList.toggle('border-emerald-300', !on);
    });
    markKnown();
    document.querySelectorAll('#tab-analysis [data-kwic-card], #tab-analysis [data-fq-card], [id^="splitOccBox-"] .space-y-1 > div').forEach(c => c.classList.toggle('known-sent', known.has(norm(c.querySelector('p')?.textContent || ''))));
    if (state.activeTab === 'known') renderKnownCard();
    const short = k.length > 40 ? k.slice(0, 40) + '…' : k;
    showToast(on ? `✓ "${short}" bilinənlərə əlavə olundu` : `"${short}" bilinənlərdən çıxarıldı`);
  }, true);

  // ===== Görünən dil seçimi (telefon üçün) + bütün seçimlərin eyniləşdirilməsi =====
  const PAIR_SELECTS = ['translateLangPair', 'kwicLangPair', 'globalFloatLang', 'translateModalLang'];
  const PAIR_KEY = 'qda_pair_v1';
  function setPairEverywhere(pair, silent) {
    [...PAIR_SELECTS, 'docLangPair'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      if (![...el.options].some(o => o.value === pair)) el.insertAdjacentHTML('beforeend', `<option value="${pair}">${pair.replace('|', ' → ').toUpperCase()}</option>`);
      el.value = pair;
    });
    try { localStorage.setItem(PAIR_KEY, pair); } catch (e) {}
    if (!silent) showToast(`Tərcümə dili: ${pair.replace('|', ' → ').toUpperCase()}`);
  }
  (function addDocLangSelect() {
    const tog = document.getElementById('tapTranslateToggle')?.closest('label');
    const src = document.getElementById('translateLangPair');
    if (!tog || !src || document.getElementById('docLangPair')) return;
    tog.insertAdjacentHTML('afterend', `<select id="docLangPair" title="Tərcümə dili" class="px-1.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-800 text-[11px] font-semibold focus:outline-none">${src.innerHTML}</select>`);
    document.getElementById('docLangPair').addEventListener('change', (e) => setPairEverywhere(e.target.value));
    PAIR_SELECTS.forEach(id => document.getElementById(id)?.addEventListener('change', (e) => setPairEverywhere(e.target.value, true)));
    const saved = localStorage.getItem(PAIR_KEY);
    setPairEverywhere(saved && [...src.options].some(o => o.value === saved) ? saved : src.value, true);
  })();
  // Sənəd açılanda dilini avtomatik təyin et
  let lastAutoDoc = null;
  function autoPairForDoc() {
    const doc = state.docs.find(d => d.id === state.activeDocId);
    if (!doc || doc.id === lastAutoDoc) return;
    lastAutoDoc = doc.id;
    const dl = docLang(doc);
    const cur = getPair();
    const [cs, ct] = cur.split('|');
    if (!dl || dl === cs) return;
    const opts = [...document.getElementById('translateLangPair').options].map(o => o.value);
    const target = [`${dl}|${ct}`, `${dl}|az`, `${dl}|tr`, `${dl}|en`].find(x => opts.includes(x) && x.split('|')[0] !== x.split('|')[1]);
    if (target) setPairEverywhere(target);
  }

  // ===== 2) Bilinən sözləri rəngləmək + mətni bilmə faizi =====
  function markKnown() {
    document.querySelectorAll('#docViewer .tap-word').forEach(el => {
      el.classList.toggle('known-word', known.has(norm(el.dataset.tapWord || el.textContent)));
    });
    document.querySelectorAll('#docViewer [data-tap-sid]').forEach(el => {
      const txt = el.dataset.tapText || '';
      el.classList.toggle('known-sent', known.has(norm(txt)));
      const sid = el.dataset.tapSid;
      const row = el.querySelector('[data-tap-share]')?.parentElement;
      if (row && !row.querySelector('[data-known-toggle]')) row.insertAdjacentHTML('afterbegin', knownBtn(txt));
    });
    updateKnowBadge();
  }

  function updateKnowBadge() {
    const viewer = document.getElementById('docViewer');
    if (!viewer) return;
    let badge = document.getElementById('knowPctBadge');
    const doc = state.docs.find(d => d.id === state.activeDocId);
    if (!doc) { badge?.remove(); return; }
    if (!badge) {
      viewer.insertAdjacentHTML('beforebegin', '<div id="knowPctBadge" class="cursor-pointer mx-4 mt-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900"></div>');
      badge = document.getElementById('knowPctBadge');
    }
    const tokens = (getAllText(doc).toLowerCase().match(/\p{L}{2,}/gu) || []).filter(t => { try { return matchesAnalysisLanguage(t); } catch (e) { return true; } });
    const uniq = new Set(tokens);
    const kTok = tokens.filter(t => known.has(t)).length;
    const kUniq = [...uniq].filter(t => known.has(t)).length;
    const pct = tokens.length ? Math.round(kTok / tokens.length * 100) : 0;
    const sents = []; doc.pages.forEach(p => splitIntoSentences(p.text).forEach(x => sents.push(x)));
    const kS = sents.filter(x => known.has(norm(x))).length;
    badge.innerHTML = `<div class="flex items-center justify-between gap-2 mb-1"><b>Bu mətnin ${pct}%-ni bilirsiniz</b><span class="text-[10px] text-emerald-700">${kUniq} / ${uniq.size} fərqli söz</span></div>
      <div class="h-1.5 rounded-full bg-emerald-100 overflow-hidden"><div class="h-full bg-emerald-500" style="width:${pct}%"></div></div>
      <p class="text-[10px] text-emerald-800 mt-1">Cümlələr: <b>${kS} / ${sents.length}</b> bilinir</p>
      <p class="text-[10px] text-emerald-700">Söz, cümlə və ya ifadəyə toxunun → "+ Bilirəm". Bu qutuya toxunun → <b>Bildiklərim</b> siyahısı.</p>`;
  }

  const origViewer = window.renderDocViewer;
  if (typeof origViewer === 'function') {
    window.renderDocViewer = renderDocViewer = function () {
      try { autoPairForDoc(); } catch (e) {}
      const r = origViewer.apply(this, arguments);
      markKnown();
      return r;
    };
  }

  // ===== 3) Təkrarlanan cümlələr =====
  function repeatedSentences() {
    const map = new Map();
    state.docs.forEach(d => d.pages.forEach(p => splitIntoSentences(p.text).forEach(s => {
      const t = s.trim();
      if (t.split(/\s+/).length < 2) return;
      const key = t.toLowerCase().replace(/\s+/g, ' ').replace(/[.!?…;:,"“”„'»«]+$/g, '').trim();
      const e = map.get(key) || { text: t, count: 0, docs: new Set() };
      e.count++; e.docs.add(d.name);
      map.set(key, e);
    })));
    return [...map.values()].filter(e => e.count >= 2).sort((a, b) => b.count - a.count).slice(0, 60);
  }

  function renderRepeated() {
    const host = document.getElementById('tab-analysis');
    if (!host) return;
    let card = document.getElementById('repSentCard');
    if (!card) {
      host.insertAdjacentHTML('beforeend', `<div id="repSentCard" class="bg-white border border-slate-200 rounded-xl p-4">
        <div class="flex items-center justify-between gap-2 mb-2">
          <div><h3 class="text-sm font-bold text-slate-900">Təkrarlanan cümlələr</h3>
          <p class="text-[11px] text-slate-500">Bütün sənədlərdə 2 və daha çox dəfə keçən cümlələr</p></div>
          <div class="flex gap-1">
            <button type="button" id="repSentCopyBtn" class="text-[11px] font-semibold px-2 py-1 rounded-lg bg-slate-100 text-slate-700">Kopyala</button>
            <button type="button" id="repSentShareBtn" class="text-[11px] font-semibold px-2 py-1 rounded-lg bg-emerald-600 text-white">Paylaş / Fayl</button>
          </div>
        </div>
        <div id="repSentList" class="space-y-1.5 max-h-[380px] overflow-y-auto scroll-thin"></div>
      </div>`);
      card = document.getElementById('repSentCard');
      const asText = () => repeatedSentences().map(e => `${e.count}× ${e.text}`).join('\n');
      document.getElementById('repSentCopyBtn').onclick = () => { const t = asText(); t ? copyToClipboard(t, 'Təkrarlanan cümlələr kopyalandı') : showToast('Təkrarlanan cümlə yoxdur'); };
      document.getElementById('repSentShareBtn').onclick = () => exportTextAsFileOrShare(asText(), 'tekrarlanan_cumleler.txt', 'Təkrarlanan cümlələr');
      document.getElementById('repSentList').onclick = async (e) => {
        const b = e.target.closest('button[data-rs]');
        if (!b) return;
        const row = b.closest('[data-rs-text]');
        const text = row.dataset.rsText;
        const act = b.dataset.rs;
        if (act === 'speak') speakText(text, getPair());
        else if (act === 'copy') copyToClipboard(text, 'Cümlə kopyalandı');
        else if (act === 'save') addWordToVocab(text);
        else if (act === 'kwic') { renderKWIC(text.split(/\s+/).slice(0, 3).join(' ')); document.getElementById('kwicPanel')?.scrollIntoView({ behavior: 'smooth' }); }
        else if (act === 'tr') {
          const out = row.querySelector('[data-rs-out]');
          out.classList.remove('hidden');
          out.textContent = 'Tərcümə edilir...';
          out.textContent = (await fetchTranslation(text, getPair())) || 'Tərcümə tapılmadı';
        }
      };
    }
    const list = repeatedSentences();
    document.getElementById('repSentList').innerHTML = list.length ? list.map(e => `
      <div class="p-2 rounded-lg bg-slate-50 border border-slate-100" data-rs-text="${escapeHtml(e.text)}">
        <div class="flex items-start gap-2">
          <span class="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800">${e.count}×</span>
          <p class="text-xs text-slate-800 flex-1">${escapeHtml(e.text)}</p>
        </div>
        <p data-rs-out class="hidden text-xs text-emerald-800 mt-1 pl-8"></p>
        <div class="flex flex-wrap gap-1 mt-1 pl-8">
          <button type="button" data-rs="tr" class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-emerald-200 text-emerald-700">Tərcümə</button>
          <button type="button" data-rs="speak" class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-indigo-200 text-indigo-700">🔊</button>
          <button type="button" data-rs="copy" class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">Kopyala</button>
          ${knownBtn(e.text)}
          <button type="button" data-rs="save" class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-amber-200 text-amber-700">★ Dəftər</button>
          <span class="text-[10px] text-slate-400 self-center">${escapeHtml([...e.docs].join(', '))}</span>
        </div>
      </div>`).join('') : '<p class="text-xs text-slate-400 text-center py-6">Təkrarlanan cümlə tapılmadı.</p>';
  }

  const origAnalysis = window.renderAnalysis;
  if (typeof origAnalysis === 'function') {
    window.renderAnalysis = renderAnalysis = function () {
      const r = origAnalysis.apply(this, arguments);
      try { renderRepeated(); } catch (e) {}
      return r;
    };
  }

  // ===== Analiz bölməsi: cümlə qutularında söz və cümlə üçün "Bilirəm" =====
  function setKnownBtnState(b) {
    const on = known.has(norm(b.dataset.knownToggle || ''));
    b.textContent = on ? '✓ Bilirəm' : '+ Bilirəm';
    b.classList.toggle('bg-emerald-600', on); b.classList.toggle('text-white', on); b.classList.toggle('border-emerald-600', on);
    b.classList.toggle('bg-white', !on); b.classList.toggle('text-emerald-700', !on); b.classList.toggle('border-emerald-300', !on);
  }
  const SENT_CARDS = [
    // [kart seçicisi, düymə qrupunu tapmaq üçün seçici]
    ['#kwicSentences [data-kwic-card]', '[data-kwic-speak-idx]'],
    ['#freqQuickList [data-fq-card]', '[data-fq-save]'],
    ['[id^="splitOccBox-"] .space-y-1 > div', '[data-sp-occ-sp]']
  ];
  const WORD_ROWS = [
    ['[data-kwic-word-save]', (b) => document.getElementById(`kwicWordOrig-${b.dataset.kwicWordSave}`)],
    ['[data-fq-word-save]', (b) => document.getElementById(`fqWordOrig-${b.dataset.fqWordSave}`)]
  ];
  function decorateAnalysis() {
    SENT_CARDS.forEach(([cardSel, grpSel]) => {
      document.querySelectorAll(cardSel).forEach(card => {
        const grp = card.querySelector(grpSel)?.parentElement;
        if (!grp || grp.querySelector('[data-known-toggle]')) return;
        const text = (card.querySelector('p')?.textContent || '').trim();
        if (text) grp.insertAdjacentHTML('afterbegin', knownBtn(text, 'shrink-0'));
        if (known.has(norm(text))) card.classList.add('known-sent');
      });
    });
    WORD_ROWS.forEach(([sel, getEl]) => {
      document.querySelectorAll('#tab-analysis ' + sel).forEach(b => {
        const w = (getEl(b)?.textContent || '').trim();
        let kb = b.parentElement.querySelector('[data-known-toggle]');
        if (!kb) { b.insertAdjacentHTML('beforebegin', knownBtn(w || '-', 'shrink-0')); kb = b.parentElement.querySelector('[data-known-toggle]'); }
        if (w && kb.dataset.knownToggle !== w) { kb.dataset.knownToggle = w; setKnownBtnState(kb); }
      });
    });
    document.querySelectorAll('[id^="splitOccBox-"] [data-split-occ-close]').forEach(x => {
      if (x.parentElement.querySelector('[data-known-toggle]')) return;
      const m = (x.parentElement.textContent || '').match(/"([^"]+)"/);
      if (m) x.insertAdjacentHTML('beforebegin', knownBtn(m[1], 'shrink-0'));
    });
  }
  let decoTimer = null;
  const decoObs = new MutationObserver(() => { clearTimeout(decoTimer); decoTimer = setTimeout(decorateAnalysis, 30); });
  const anaTab = document.getElementById('tab-analysis');
  if (anaTab) decoObs.observe(anaTab, { childList: true, subtree: true, characterData: true });
  // Kartda sözə toxunanda söz sətri dolur — sonra yenilə
  document.addEventListener('click', (e) => { if (e.target.closest('#tab-analysis .tap-word')) setTimeout(decorateAnalysis, 60); });

  // İfadələr (n-gram) siyahısına "Bilirəm"
  const origNgrams = window.renderNgrams;
  if (typeof origNgrams === 'function') {
    window.renderNgrams = renderNgrams = function () {
      const r = origNgrams.apply(this, arguments);
      document.querySelectorAll('#ngramList [data-kwic-phrase]').forEach(b => {
        if (!b.parentElement.querySelector('[data-known-toggle]')) b.insertAdjacentHTML('afterend', knownBtn(b.dataset.kwicPhrase, 'shrink-0'));
      });
      return r;
    };
  }

  // ===== 4) "Bildiklərim" bölməsi (Dəftər tabında) =====
  let kTab = 'words';
  let kLang = localStorage.getItem('qda_known_filter_v1') || 'all';
  const LANG_NAMES = { all: 'Hamısı', de: '🇩🇪 DE', en: '🇬🇧 EN', ru: '🇷🇺 RU', tr: '🇹🇷 TR', az: '🇦🇿 AZ' };
  function knownStats() {
    const all = [...known].filter(x => kLang === 'all' || langOf(x) === kLang);
    const words = all.filter(x => !/\s/.test(x)).sort();
    const sents = all.filter(x => /\s/.test(x)).sort();
    const tokens = [], sentAll = [];
    const addText = (t, sentList) => {
      (String(t).toLowerCase().match(/\p{L}{2,}/gu) || []).forEach(w => tokens.push(w));
      sentList.forEach(x => sentAll.push(norm(x)));
    };
    // Sənədlər
    state.docs.filter(d => kLang === 'all' || docLang(d) === kLang).forEach(d => d.pages.forEach(p => addText(p.text, splitIntoSentences(p.text))));
    // Video altyazıları (kitabxanadakı bütün videolar)
    let vids = [];
    try { vids = JSON.parse(localStorage.getItem('qda_videos_v1') || '[]'); } catch (e) {}
    let vCues = 0;
    vids.forEach(v => {
      const cues = v.cues || [];
      if (!cues.length) return;
      const vl = v.lang || guessLang(cues.slice(0, 200).map(c => c.t).join(' ')) || 'de';
      if (kLang !== 'all' && vl !== kLang) return;
      cues.forEach(c => { addText(c.t, [c.t]); vCues++; });
    });
    const uniq = new Set(tokens);
    const kTok = tokens.filter(t => known.has(t)).length;
    const kUniq = [...uniq].filter(t => known.has(t)).length;
    const kSent = sentAll.filter(x => known.has(x)).length;
    const pct = (a, b) => { if (!b) return 0; const v = a / b * 100; return v > 0 && v < 10 ? Math.round(v * 10) / 10 : Math.round(v); };
    return { words, sents, wPct: pct(kTok, tokens.length), uPct: pct(kUniq, uniq.size), kUniq, uniq: uniq.size, sPct: pct(kSent, sentAll.length), kSent, sTotal: sentAll.length,
      nDocs: state.docs.length, nVids: vids.filter(v => (v.cues || []).length).length, vCues };
  }

  function renderKnownCard() {
    const host = document.getElementById('tab-known');
    if (!host) return;
    let card = document.getElementById('knownCard');
    if (!card) {
      host.insertAdjacentHTML('afterbegin', `<div id="knownCard" class="bg-white border border-emerald-200 rounded-xl p-4 mb-4 max-w-3xl mx-auto">
        <div class="flex items-center justify-between gap-2 mb-3">
          <h3 class="text-sm font-bold text-emerald-900">✓ Bildiklərim</h3>
          <div class="flex gap-1">
            <button type="button" id="knownCopyBtn" class="text-[11px] font-semibold px-2 py-1 rounded-lg bg-slate-100 text-slate-700">Kopyala</button>
            <button type="button" id="knownShareBtn" class="text-[11px] font-semibold px-2 py-1 rounded-lg bg-emerald-600 text-white">Paylaş / TXT</button>
          </div>
        </div>
        <div id="storageStatus" class="mb-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-50 text-slate-600 border border-slate-200">Yaddaş yoxlanılır...</div>
        <div id="knownLangFilter" class="flex flex-wrap gap-1 mb-2"></div>
        <div id="knownStats" class="grid grid-cols-2 gap-2 mb-3"></div>
        <div class="flex gap-1 mb-2">
          <button type="button" data-ktab="words" class="ktab flex-1 text-xs font-semibold py-1.5 rounded-lg"></button>
          <button type="button" data-ktab="sents" class="ktab flex-1 text-xs font-semibold py-1.5 rounded-lg"></button>
        </div>
        <input id="knownSearch" type="search" placeholder="Axtar..." class="w-full mb-2 px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-400">
        <div id="knownList" class="space-y-1 max-h-[360px] overflow-y-auto scroll-thin"></div>
      </div>`);
      card = document.getElementById('knownCard');
      const listText = () => { const st = knownStats(); return (kTab === 'words' ? st.words : st.sents).join('\n'); };
      document.getElementById('knownCopyBtn').onclick = () => { const t = listText(); t ? copyToClipboard(t, 'Siyahı kopyalandı') : showToast('Siyahı boşdur'); };
      document.getElementById('knownShareBtn').onclick = () => exportTextAsFileOrShare(listText(), `bildiyim_${kTab === 'words' ? 'sozler' : 'cumleler'}${kLang !== 'all' ? '_' + kLang : ''}.txt`, 'Bildiklərim');
      document.getElementById('knownSearch').oninput = () => renderKnownCard();
      card.addEventListener('click', async (e) => {
        const lf = e.target.closest('[data-klang]');
        if (lf) { kLang = lf.dataset.klang; localStorage.setItem('qda_known_filter_v1', kLang); renderKnownCard(); return; }
        const t = e.target.closest('[data-ktab]');
        if (t) { kTab = t.dataset.ktab; renderKnownCard(); return; }
        const b = e.target.closest('[data-kact]');
        if (!b) return;
        const row = b.closest('[data-kitem]');
        const text = row.dataset.kitem;
        const outEl = row.querySelector('[data-kout]');
        const withTr = () => (outEl && !outEl.classList.contains('hidden') && outEl.textContent && outEl.textContent !== '...') ? `${text} — ${outEl.textContent}` : text;
        if (b.dataset.kact === 'copy') { copyToClipboard(withTr(), 'Kopyalandı'); return; }
        if (b.dataset.kact === 'share') {
          const msg = withTr();
          if (navigator.share) { try { await navigator.share({ text: msg }); } catch (er) {} }
          else copyToClipboard(msg, 'Paylaşma yoxdur — kopyalandı');
          return;
        }
        if (b.dataset.kact === 'speak') speakText(text, getPair());
        else if (b.dataset.kact === 'del') {
          known.delete(text); delete knownLang[text]; saveKnown(); markKnown(); renderKnownCard();
          showToast('Bilinənlərdən çıxarıldı');
        } else if (b.dataset.kact === 'tr') {
          const out = row.querySelector('[data-kout]');
          out.classList.remove('hidden'); out.textContent = '...';
          out.textContent = (await fetchTranslation(text, getPair())) || 'Tərcümə tapılmadı';
        }
      });
    }
    updateStorageStatus();
    const counts = { all: known.size };
    [...known].forEach(x => { const l = langOf(x); counts[l] = (counts[l] || 0) + 1; });
    document.getElementById('knownLangFilter').innerHTML = Object.keys(LANG_NAMES).filter(l => l === 'all' || counts[l] || l === kLang).map(l => `
      <button type="button" data-klang="${l}" class="text-[11px] font-semibold px-2.5 py-1 rounded-full border ${l === kLang ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200'}">${LANG_NAMES[l]} <span class="opacity-70">${counts[l] || 0}</span></button>`).join('');
    const st = knownStats();
    const box = (label, big, small) => `<div class="p-2.5 rounded-lg bg-emerald-50 border border-emerald-100"><p class="text-[10px] text-emerald-700">${label}</p><p class="text-lg font-bold text-emerald-900 leading-tight">${big}</p><p class="text-[10px] text-emerald-700">${small}</p></div>`;
    document.getElementById('knownStats').innerHTML =
      box(`Bildiyim sözlər${kLang !== 'all' ? ' · ' + kLang.toUpperCase() : ''}`, st.words.length, `Mətnlərdəki fərqli sözlərin ${st.uPct}%-i (${st.kUniq}/${st.uniq})`) +
      box(`Bildiyim cümlə / ifadə${kLang !== 'all' ? ' · ' + kLang.toUpperCase() : ''}`, st.sents.length, `Mətnlərdəki cümlələrin ${st.sPct}%-i (${st.kSent}/${st.sTotal})`) +
      `<div class="col-span-2 p-2.5 rounded-lg bg-emerald-600 text-white"><div class="flex justify-between text-xs font-semibold mb-1"><span>${kLang === 'all' ? 'Bütün mətnlərin' : kLang.toUpperCase() + ' mətnlərin'} bilinən hissəsi (sənəd + video)</span><span>${st.wPct}%</span></div><div class="h-1.5 rounded-full bg-emerald-800/40 overflow-hidden"><div class="h-full bg-white" style="width:${Math.max(st.wPct, st.wPct > 0 ? 1 : 0)}%"></div></div><p class="text-[10px] opacity-80 mt-1">Hesablanır: ${st.nDocs} sənəd + ${st.nVids} video (${st.vCues} altyazı cümləsi)${!st.nDocs && !st.nVids ? ' — faiz üçün sənəd və ya video yükləyin' : ''}</p></div>`;
    card.querySelectorAll('[data-ktab]').forEach(b => {
      const on = b.dataset.ktab === kTab;
      b.textContent = b.dataset.ktab === 'words' ? `Sözlər (${st.words.length})` : `Cümlələr / ifadələr (${st.sents.length})`;
      b.className = `ktab flex-1 text-xs font-semibold py-1.5 rounded-lg ${on ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`;
    });
    const q = norm(document.getElementById('knownSearch').value);
    const items = (kTab === 'words' ? st.words : st.sents).filter(x => !q || x.includes(q));
    document.getElementById('knownList').innerHTML = items.length ? items.map(x => `
      <div class="p-2 rounded-lg bg-slate-50 border border-slate-100" data-kitem="${escapeHtml(x)}">
        <p class="text-xs text-slate-800">${escapeHtml(x)}</p>
        <div class="flex flex-wrap gap-1 mt-1.5">
          <button type="button" data-kact="speak" class="text-[11px] px-2 py-1 rounded bg-white border border-indigo-200 text-indigo-700">🔊</button>
          <button type="button" data-kact="tr" class="text-[11px] px-2 py-1 rounded bg-white border border-emerald-200 text-emerald-700">Tərcümə</button>
          <button type="button" data-kact="copy" class="text-[11px] px-2 py-1 rounded bg-white border border-slate-300 text-slate-700">📋 Kopyala</button>
          <button type="button" data-kact="share" class="text-[11px] px-2 py-1 rounded bg-white border border-sky-300 text-sky-700">📤 Paylaş</button>
          <button type="button" data-kact="del" class="text-[11px] px-2 py-1 rounded bg-white border border-rose-200 text-rose-700 ml-auto">Sil</button>
        </div>
        <p data-kout class="hidden text-[11px] text-emerald-800 mt-1"></p>
      </div>`).join('') : `<p class="text-xs text-slate-400 text-center py-6">${q ? 'Tapılmadı.' : 'Hələ heç nə yoxdur. Sənəddə söz, cümlə və ya ifadəyə toxunub "+ Bilirəm" basın.'}</p>`;
  }

  async function updateStorageStatus() {
    const el = document.getElementById('storageStatus');
    if (!el) return;
    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    let persisted = false;
    try { if (navigator.storage?.persisted) { persisted = await navigator.storage.persisted(); if (!persisted && navigator.storage.persist) persisted = await navigator.storage.persist(); } } catch (e) {}
    const ok = persisted || standalone;
    el.className = `mb-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border ${ok ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-900 border-amber-300'}`;
    el.innerHTML = ok
      ? `🔒 Yaddaş qorunur${standalone ? ' (ana ekrandan açılıb)' : ''}. Yenə də həftədə bir yedək götürün.`
      : `⚠️ Yaddaş tam qorunmur. Proqramı <b>ana ekrana əlavə edib</b> oradan açın və yedək götürün.`;
  }

  const origSwitch = window.switchTab;
  if (typeof origSwitch === 'function') {
    window.switchTab = switchTab = function (tab) {
      const r = origSwitch.apply(this, arguments);
      if (tab === 'known') setTimeout(renderKnownCard, 40);
      return r;
    };
  }
  // Yaşıl faiz qutusuna toxunanda "Bildiklərim" açılsın
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#knowPctBadge')) return;
    switchTab('known');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Yedəkdə (JSON) bilinən sözlər də olsun
  window.qdaKnown = { has: (t) => known.has(norm(t)), btn: (t, extra) => knownBtn(t, extra),
    del: (t) => { const k = norm(t); if (!known.delete(k)) return; delete knownLang[k]; saveKnown(); markKnown();
      document.querySelectorAll('[data-known-toggle]').forEach(b => { if (norm(b.dataset.knownToggle) !== k) return; b.outerHTML = knownBtn(b.dataset.knownToggle, ''); });
      if (state.activeTab === 'known') renderKnownCard(); } };
  window.qdaKnownWords = {
    get: () => [...known],
    merge: (arr, langs) => { (arr || []).forEach(x => { const k = norm(x); known.add(k); if (langs && langs[k] && !knownLang[k]) knownLang[k] = langs[k]; }); saveKnown(); markKnown(); if (state.activeTab === 'known') renderKnownCard(); }
  };

  // ===== 5) Yedək: JSON (Bildiklərim daxil) + həftəlik xatırlatma =====
  const LAST_BK = 'qda_last_backup_v1', SNOOZE = 'qda_backup_snooze_v1', FIRST = 'qda_first_use_v1';
  const DAY = 86400000;
  if (!localStorage.getItem(FIRST)) localStorage.setItem(FIRST, String(Date.now()));

  window.qdaBackup = async function () {
    const payload = { app: 'QDA Studio', version: 5, exportedAt: new Date().toISOString(),
      docs: state.docs, codes: state.codes, segments: state.segments, vocab: state.vocab || [], known: [...known], knownLang, unknown: window.qdaUnknown ? window.qdaUnknown.list() : [] };
    const d = new Date();
    const name = `qda_yedek_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    const text = JSON.stringify(payload);
    localStorage.setItem(LAST_BK, String(Date.now()));
    document.getElementById('backupBanner')?.remove();
    try {
      const file = new File([text], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: 'QDA Studio yedəyi', files: [file] });
        showToast('Yedək hazırdır ✓');
        return;
      }
    } catch (e) { if (e?.name === 'AbortError') return; }
    downloadBlob(text, name, 'application/json;charset=utf-8;');
    showToast(`Yedək endirildi: ${name} (Bildiklərim daxil)`);
  };

  function checkBackupReminder() {
    if (!state.docs.length && !(state.vocab || []).length && !known.size) return;
    const now = Date.now();
    const last = +localStorage.getItem(LAST_BK) || 0;
    const first = +localStorage.getItem(FIRST) || now;
    const snooze = +localStorage.getItem(SNOOZE) || 0;
    if (now < snooze) return;
    const due = last ? (now - last > 7 * DAY) : (now - first > 2 * DAY);
    if (!due || document.getElementById('backupBanner')) return;
    const ago = last ? `Son yedək: ${Math.floor((now - last) / DAY)} gün əvvəl.` : 'Hələ heç yedək götürülməyib.';
    document.body.insertAdjacentHTML('beforeend', `<div id="backupBanner" style="position:fixed;left:12px;right:12px;bottom:84px;z-index:60" class="max-w-md mx-auto p-3 rounded-xl bg-slate-900 text-white shadow-xl">
      <p class="text-sm font-bold">💾 Yedək götürməyin vaxtıdır</p>
      <p class="text-[11px] text-slate-300 mb-2">${ago} Faylı Drive, iCloud və ya Telegram-a saxlayın — telefon itsə də məlumat itməz.</p>
      <div class="flex gap-2"><button type="button" id="backupNowBtn" class="flex-1 text-xs font-bold py-2 rounded-lg bg-emerald-500">Yedək götür</button>
      <button type="button" id="backupLaterBtn" class="text-xs font-semibold px-3 py-2 rounded-lg bg-slate-700">Sonra</button></div></div>`);
    document.getElementById('backupNowBtn').onclick = () => window.qdaBackup();
    document.getElementById('backupLaterBtn').onclick = () => { localStorage.setItem(SNOOZE, String(Date.now() + DAY)); document.getElementById('backupBanner')?.remove(); };
  }
  setTimeout(checkBackupReminder, 4000);

  // ===== 6) Məlumatların itməməsi: bağlananda dərhal saxla + daimi yaddaş icazəsi =====
  const flush = () => { try { saveStateAsync(); } catch (e) {} saveKnown(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => { if (!p) navigator.storage.persist(); }); } catch (e) {}

  markKnown();
  if (state.activeTab === 'analysis') renderRepeated();
  if (state.activeTab === 'known') renderKnownCard();
})();
