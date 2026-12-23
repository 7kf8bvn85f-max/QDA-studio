// QDA Studio — düzəlişlər və tamamlamalar (index.html-dən sonra yüklənir)
(function () {
  // 1) Çatışmayan CSS
  const st = document.createElement('style');
  st.textContent = `.no-scrollbar{scrollbar-width:none}.no-scrollbar::-webkit-scrollbar{display:none}
  .tap-word-active{background-color:#fde68a;color:#78350f;font-weight:600}`;
  document.head.appendChild(st);

  // 2) Əlavə dil cütləri
  const extra = [['ru|az', 'RU → AZ'], ['ru|en', 'RU → EN'], ['tr|az', 'TR → AZ'], ['tr|en', 'TR → EN'], ['az|de', 'AZ → DE']];
  ['translateLangPair', 'globalFloatLang', 'kwicLangPair', 'translateModalLang'].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    extra.forEach(([v, t]) => {
      if (![...sel.options].some(o => o.value === v)) sel.add(new Option(t, v));
    });
  });

  // 3) Toxunma: Kiril hərfləri + HTML entity-lərini (&quot; &amp;) pozmamaq
  wrapWordsForTap = function (html) {
    return html.replace(/(<[^>]+>)|(&#?\w+;)|([^<&]+)/g, (m, tag, ent, txt) => {
      if (tag || ent) return m;
      return txt.replace(/(\p{L}{2,})/gu, w => `<span class="tap-word" data-tap-word="${w}">${w}</span>`);
    });
  };

  // 4) Tərcümə: limit/xəta mesajlarını tərcümə kimi göstərmə, uzun mətni hissələrə böl
  async function translateChunk(text, langPair) {
    const key = `${langPair}::${text}`;
    if (translationCache.has(key)) return translationCache.get(key);
    try {
      const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(langPair)}`);
      if (!res.ok) return '';
      const data = await res.json();
      const tr = data?.responseData?.translatedText || '';
      if (Number(data?.responseStatus) !== 200 || /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID LANGUAGE PAIR/i.test(tr)) {
        if (/MYMEMORY WARNING/i.test(tr)) window.__qdaQuota = Date.now(), showToast('Pulsuz gündəlik tərcümə limiti bitib — Google Translate linkindən istifadə edin');
        return '';
      }
      translationCache.set(key, tr);
      return tr;
    } catch (e) { return ''; }
  }
  fetchTranslation = async function (text, langPair) {
    const clean = String(text || '').trim();
    if (!clean) return '';
    if (clean.length <= 450) return translateChunk(clean, langPair);
    const chunks = [];
    let cur = '';
    splitIntoSentences(clean).forEach(s => {
      if ((cur + ' ' + s).length > 450 && cur) { chunks.push(cur); cur = ''; }
      cur = cur ? cur + ' ' + s : s.slice(0, 450);
    });
    if (cur) chunks.push(cur);
    const parts = [];
    for (const c of chunks.slice(0, 8)) parts.push(await translateChunk(c, langPair));
    return parts.filter(Boolean).join(' ');
  };

  // 5) "Geri al" dəstəyi olmayan əməliyyatlar
  const withUndo = (fnName, label) => {
    const orig = window[fnName];
    if (typeof orig !== 'function') return;
    window[fnName] = function (...args) { pushUndo(label); return orig.apply(this, args); };
  };
  withUndo('applyCodeToSelection', 'Kod vuruldu');
  withUndo('runAutoCode', 'Avto-kod');
  withUndo('applyTopicAsCode', 'Mövzu koda çevrildi');

  // 6) JSON saxla / yüklə — Söz Dəftəri də daxil
  const replaceListener = (id, evt, handler) => {
    const el = document.getElementById(id);
    if (!el) return null;
    const clone = el.cloneNode(true);
    el.replaceWith(clone);
    clone.addEventListener(evt, handler);
    return clone;
  };
  replaceListener('exportJsonBtn', 'click', () => {
    if (window.qdaBackup) { window.qdaBackup(); return; }
    const payload = { app: 'QDA Studio', version: 4, exportedAt: new Date().toISOString(),
      docs: state.docs, codes: state.codes, segments: state.segments, vocab: state.vocab || [] };
    downloadBlob(JSON.stringify(payload, null, 2), 'qda_layihe_yedek.json', 'application/json;charset=utf-8;');
    showToast('Layihə (Söz Dəftəri daxil) JSON kimi saxlanıldı');
  });
  replaceListener('importJsonInput', 'change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.docs) || !Array.isArray(data.codes) || !Array.isArray(data.segments)) {
        showToast('Yanlış JSON layihə formatı'); return;
      }
      pushUndo('JSON layihə yükləndi');
      applyParsedState({ ...data, vocab: Array.isArray(data.vocab) ? data.vocab : (state.vocab || []) });
      if (Array.isArray(data.known) && window.qdaKnownWords) window.qdaKnownWords.merge(data.known, data.knownLang);
      if (Array.isArray(data.unknown) && window.qdaUnknown) data.unknown.forEach(x => window.qdaUnknown.add(x));
      state.segmentFilter = 'all';
      saveState();
      renderAll();
      showToast(`Layihə bərpa olundu (${state.docs.length} sənəd, ${state.segments.length} sitat, ${(state.vocab || []).length} söz)`);
    } catch (err) { showToast('JSON faylı oxuna bilmədi'); }
  });

  // Yeni qaydalarla yenidən göstər
  renderAll();
})();
