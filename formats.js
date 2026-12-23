// QDA Studio — əlavə fayl növləri (Word .docx, EPUB, ODT, HTML, SRT/VTT, RTF) və tərcümə etibarlılığı, Dəftərdə toxunuşla tərcümə
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (m) => { try { showToast(m); } catch (e) {} };

  // ================= Fayl növləri =================
  const fi = $('fileInput');
  if (fi) fi.setAttribute('accept', '.pdf,.txt,.md,.docx,.epub,.odt,.html,.htm,.srt,.vtt,.rtf,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/epub+zip');
  let zipP = null;
  function loadZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    if (zipP) return zipP;
    const one = (src) => new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => window.JSZip ? res(window.JSZip) : rej(new Error('JSZip'));
      s.onerror = () => rej(new Error('JSZip yüklənmədi'));
      document.head.appendChild(s);
    });
    zipP = one('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js')
      .catch(() => one('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'))
      .catch((e) => { zipP = null; throw new Error('Word/EPUB oxuyucusu yüklənmədi — internetə qoşulub yenidən cəhd edin'); });
    return zipP;
  }
  const BLOCK = /^(p|div|h[1-6]|li|tr|br|section|article|blockquote|pre|dd|dt|title)$/i;
  function htmlToText(html) {
    const doc = new DOMParser().parseFromString(html, /<\?xml|xmlns=/.test(html.slice(0, 500)) ? 'application/xhtml+xml' : 'text/html');
    if (doc.querySelector('parsererror')) return htmlToText2(html);
    doc.querySelectorAll('script,style,head').forEach(n => n.remove());
    const out = [];
    let line = '';
    (function walk(n) {
      n.childNodes.forEach(c => {
        if (c.nodeType === 3) line += c.nodeValue.replace(/\s+/g, ' ');
        else if (c.nodeType === 1) {
          const b = BLOCK.test(c.localName || c.nodeName);
          if (b && line.trim()) { out.push(line.trim()); line = ''; }
          walk(c);
          if (b && line.trim()) { out.push(line.trim()); line = ''; }
        }
      });
    })(doc.body || doc.documentElement);
    if (line.trim()) out.push(line.trim());
    return out.join('\n');
  }
  const htmlToText2 = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<\/(p|div|h\d|li|br)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/[ \t]+/g, ' ');
  const dec = (buf) => new TextDecoder('utf-8').decode(buf);
  async function extractText(ext, buf, progress) {
    ext = String(ext).toLowerCase();
    if (ext === 'html' || ext === 'htm' || ext === 'xhtml') return htmlToText(dec(buf));
    if (ext === 'srt' || ext === 'vtt') {
      return dec(buf).replace(/\r/g, '').split('\n').filter(l => l.trim() && !/^\d+$/.test(l.trim()) && !/-->/.test(l) && !/^WEBVTT/.test(l)).map(l => l.replace(/<[^>]+>/g, '').trim()).join('\n');
    }
    if (ext === 'rtf') {
      return dec(buf).replace(/\\par[d]?/g, '\n').replace(/\\'([0-9a-f]{2})/gi, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\u(-?\d+)\??/g, (m, n) => String.fromCharCode(n < 0 ? 65536 + +n : +n)).replace(/\{\\\*[^{}]*\}|\\[a-z]+-?\d* ?|[{}]/gi, '').replace(/\n{3,}/g, '\n\n');
    }
    progress && progress('açılır...');
    const JSZip = await loadZip();
    const zip = await JSZip.loadAsync(buf);
    if (ext === 'docx') {
      const xml = await zip.file('word/document.xml')?.async('string');
      if (!xml) throw new Error('docx oxunmadı');
      return xml.replace(/<w:tab\/>/g, ' ').replace(/<w:br[^>]*\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '')
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
    }
    if (ext === 'odt') {
      const xml = await zip.file('content.xml')?.async('string');
      if (!xml) throw new Error('odt oxunmadı');
      return xml.replace(/<text:tab\/>/g, ' ').replace(/<text:line-break\/>/g, '\n').replace(/<\/text:(p|h)>/g, '\n').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
    }
    if (ext === 'epub') {
      const cont = await zip.file('META-INF/container.xml')?.async('string');
      const opfPath = (cont && (cont.match(/full-path="([^"]+)"/) || [])[1]) || Object.keys(zip.files).find(f => f.endsWith('.opf'));
      let files = [];
      if (opfPath && zip.file(opfPath)) {
        const opf = await zip.file(opfPath).async('string');
        const base = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
        const man = {};
        opf.replace(/<item\b[^>]*>/g, (tag) => { const id = (tag.match(/\bid="([^"]+)"/) || [])[1]; const href = (tag.match(/\bhref="([^"]+)"/) || [])[1]; if (id && href) man[id] = base + decodeURIComponent(href); return tag; });
        opf.replace(/<itemref\b[^>]*idref="([^"]+)"/g, (m, id) => { if (man[id]) files.push(man[id]); return m; });
      }
      if (!files.length) files = Object.keys(zip.files).filter(f => /\.x?html?$/i.test(f)).sort();
      const parts = [];
      for (let i = 0; i < files.length; i++) {
        const f = zip.file(files[i]); if (!f) continue;
        if (i % 5 === 0) { progress && progress(`fəsil ${i + 1}/${files.length}`); await new Promise(r => setTimeout(r, 0)); }
        parts.push(htmlToText(await f.async('string')));
      }
      return parts.join('\n');
    }
    return dec(buf);
  }
  window.qdaExtractText = extractText;

  // ================= Tərcümə: daimi keş + limit xəbərdarlığı =================
  // Əsas yaddaş: IndexedDB (~50 MB-a qədər). Alınmasa — köhnə kiçik yaddaş (localStorage).
  const TC_KEY = 'qda_tr_cache_v1';
  const MAX_ENTRIES = 400000;          // təxminən 50 MB
  const mem = new Map();               // son istifadə olunanlar (sürət üçün)
  const memPut = (k, v) => { mem.delete(k); mem.set(k, v); if (mem.size > 3000) mem.delete(mem.keys().next().value); };
  let lsTc = null;                     // ehtiyat rejimi
  const lsSave = () => { try { localStorage.setItem(TC_KEY, JSON.stringify(lsTc)); } catch (e) { const ks = Object.keys(lsTc); ks.slice(0, ks.length >> 1).forEach(k => delete lsTc[k]); try { localStorage.setItem(TC_KEY, JSON.stringify(lsTc)); } catch (er) {} } };
  let lsTimer = 0;
  const useLs = () => { if (!lsTc) { try { lsTc = JSON.parse(localStorage.getItem(TC_KEY) || '{}') || {}; } catch (e) { lsTc = {}; } } };
  let dbP = null, puts = 0;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('no idb'));
      const rq = indexedDB.open('qda_tr_v1', 1);
      rq.onupgradeneeded = () => { const st = rq.result.createObjectStore('tr'); st.createIndex('t', 't'); };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
      rq.onblocked = () => rej(new Error('blocked'));
    }).catch((e) => { useLs(); return null; });
    return dbP;
  }
  const reqP = (rq) => new Promise((res, rej) => { rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
  async function tcGet(k) {
    if (mem.has(k)) return mem.get(k);
    const d = await db();
    if (!d) { useLs(); return lsTc[k] || ''; }
    try { const r = await reqP(d.transaction('tr').objectStore('tr').get(k)); if (r && r.v) { memPut(k, r.v); return r.v; } } catch (e) {}
    return '';
  }
  async function tcPut(k, v) {
    memPut(k, v);
    const d = await db();
    if (!d) { useLs(); lsTc[k] = v; clearTimeout(lsTimer); lsTimer = setTimeout(lsSave, 800); return; }
    try { d.transaction('tr', 'readwrite').objectStore('tr').put({ v, t: Date.now() }, k); } catch (e) {}
    if (++puts % 500 === 0) trim();
  }
  async function tcCount() {
    const d = await db();
    if (!d) { useLs(); return Object.keys(lsTc).length; }
    try { return await reqP(d.transaction('tr').objectStore('tr').count()); } catch (e) { return 0; }
  }
  async function trim() {
    const d = await db(); if (!d) return;
    const n = await tcCount();
    if (n <= MAX_ENTRIES) return;
    let del = n - Math.floor(MAX_ENTRIES * 0.9);
    const tx = d.transaction('tr', 'readwrite');
    tx.objectStore('tr').index('t').openCursor().onsuccess = (e) => { const c = e.target.result; if (c && del-- > 0) { c.delete(); c.continue(); } };
  }
  // Köhnə kiçik yaddaşdakı tərcümələri IndexedDB-yə köçür (bir dəfə)
  (async () => {
    let old = null;
    try { old = JSON.parse(localStorage.getItem(TC_KEY) || 'null'); } catch (e) {}
    if (!old || typeof old !== 'object') return;
    const d = await db(); if (!d) return;
    const tx = d.transaction('tr', 'readwrite'); const st = tx.objectStore('tr');
    const now = Date.now(); let i = 0;
    Object.entries(old).forEach(([k, v]) => { if (v) st.put({ v, t: now - 1e6 + (i++) }, k); });
    tx.oncomplete = () => { try { localStorage.removeItem(TC_KEY); } catch (e) {} };
  })();
  window.qdaTrCache = { get: tcGet, put: tcPut, count: tcCount };
  const stats = { ok: 0, fail: 0, lastErr: '', quota: false };
  let warned = 0;
  const _ft = window.fetchTranslation;
  if (typeof _ft === 'function') {
    const inflight = new Map(), failed = new Map(); let failStreak = 0;
    window.addEventListener('online', () => { failed.clear(); failStreak = 0; });
    window.fetchTranslation = fetchTranslation = async function (text, langPair) {
      const clean = String(text || '').trim();
      if (!clean) return '';
      const key = (langPair || '') + '|' + clean;
      if (clean.length <= 2000) { const c = await tcGet(key); if (c) { stats.hit = (stats.hit || 0) + 1; return c; } }
      // Eyni mətn artıq sorğudadırsa — ikinci sorğu göndərmə, eyni cavabı gözlə
      if (inflight.has(key)) return inflight.get(key);
      // Bu yaxında alınmayıbsa (və ya limit bitibsə / internet yoxdursa) — şəbəkəni təkrar yükləmə
      const f = failed.get(key);
      if ((f && Date.now() - f < 60000) || (navigator.onLine === false) || (stats.quota && Date.now() - (stats.quotaAt || 0) < 600000 && failStreak > 5)) { stats.skip = (stats.skip || 0) + 1; return ''; }
      const pr = runNet(key, clean, this, arguments);
      inflight.set(key, pr);
      try { return await pr; } finally { inflight.delete(key); }
    };
    async function runNet(key, clean, self, args) {
      let out = '';
      try { out = await _ft.apply(self, args); } catch (e) { out = ''; }
      if (out && /MYMEMORY WARNING|YOU USED ALL AVAILABLE FREE|QUERY LENGTH LIMIT|INVALID LANGUAGE PAIR/i.test(out)) { stats.quota = /FREE/i.test(out); stats.lastErr = out.slice(0, 120); out = ''; }
      if (out) { stats.ok++; failStreak = 0; failed.delete(key); if (clean.length <= 2000) tcPut(key, out); }
      else {
        stats.fail++; failStreak++;
        failed.set(key, Date.now()); if (failed.size > 2000) failed.clear();
        if (window.__qdaQuota && Date.now() - window.__qdaQuota < 10000) { stats.quota = true; stats.quotaAt = Date.now(); }
        if (Date.now() - warned > 120000) { warned = Date.now(); toast(stats.quota ? '⚠️ Pulsuz tərcümə limiti bu gün üçün bitib. ⚙️ Ayarlar → "Tərcüməni yoxla"' : '⚠️ Tərcümə alınmadı (internet və ya xidmət). ⚙️ Ayarlar → "Tərcüməni yoxla"'); }
      }
      return out;
    }
  }
  async function probe(url, pick) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch(url, { signal: ctl.signal }); clearTimeout(t);
      if (!r.ok) return `❌ HTTP ${r.status}${r.status === 429 ? ' (çox sorğu — bir az gözləyin)' : ''}`;
      const d = await r.json(); const v = pick(d);
      if (/MYMEMORY WARNING|FREE TRANSLATIONS/i.test(v || '')) return '❌ Günlük pulsuz limit bitib';
      return v ? `✅ İşləyir ("Hund" → "${esc(v)}")` : '❌ Boş cavab';
    } catch (e) { clearTimeout(t); return '❌ Əlaqə yoxdur (' + esc(e.name === 'AbortError' ? 'vaxt bitdi' : e.message) + ')'; }
  }
  async function testTranslation(box) {
    box.innerHTML = '<p class="text-xs text-slate-500">Yoxlanılır...</p>';
    const [g, m] = await Promise.all([
      probe('https://translate.googleapis.com/translate_a/single?client=gtx&sl=de&tl=az&dt=t&q=Hund', d => (d?.[0] || []).map(x => x?.[0] || '').join('')),
      probe('https://api.mymemory.translated.net/get?q=Hund&langpair=de|az', d => d?.responseData?.translatedText)
    ]);
    box.innerHTML = `<div class="text-xs space-y-1"><p><b>Google:</b> ${g}</p><p><b>MyMemory (ehtiyat):</b> ${m}</p>
      <p class="text-slate-500">Bu sessiyada: ${stats.ok} uğurlu, ${stats.fail} alınmayan tərcümə${stats.lastErr ? ' · son xəta: ' + esc(stats.lastErr) : ''}. Yaddaşdan götürülən: ${stats.hit || 0}. Telefonda yadda saxlanmış tərcümə: ${await tcCount()} (yaddaş: ${dbP && lsTc === null ? 'böyük, ~50 MB' : 'kiçik, ehtiyat'}).</p>
      <p class="text-[10.5px] text-slate-400">Google pulsuzdur, amma çox sorğu olanda müvəqqəti (adətən 10–60 dəq.) bloklaya bilər. MyMemory gündə ~5000 sözlük limitlidir. Hər ikisi ❌ olarsa — internet və ya limit; bir müddət sonra yenə yoxlayın. Bir dəfə tərcümə olunan sözlər telefonda yadda qalır və yenidən internet tələb etmir.</p></div>`;
  }
  window.qdaTrTest = testTranslation;
  window.qdaTrStats = stats;
  // Ayarlar pəncərəsinə "Tərcüməni yoxla" əlavə et
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#qdaSettingsBtn')) return;
    setTimeout(() => {
      const body = $('qdaSheetBody'); if (!body || body.querySelector('[data-trtest]')) return;
      body.insertAdjacentHTML('beforeend', `<div class="mt-3 p-3 rounded-xl border border-emerald-200 bg-emerald-50">
        <div class="flex items-center justify-between gap-2"><b class="text-sm text-slate-900">🌐 Tərcümə xidməti</b>
        <button type="button" data-trtest class="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-600 text-white">Tərcüməni yoxla</button></div>
        <div data-trout class="mt-2"></div></div>`);
      body.querySelector('[data-trtest]').onclick = () => testTranslation(body.querySelector('[data-trout]'));
    }, 50);
  });

  // ================= Dəftər: sözə toxunanda tərcümə =================
  const LN = { az: 'AZ', ru: 'RU', tr: 'TR', en: 'EN', de: 'DE' };
  const srcOf = (w) => (window.qdaLang?.guess(w)) || ($('translateLangPair')?.value || 'de|az').split('|')[0];
  async function showVocabTr(item, entry) {
    let box = item.querySelector('[data-vtr]');
    if (box) { box.remove(); return; }
    const src = srcOf(entry.word);
    const tls = Object.keys(LN).filter(l => l !== src);
    item.querySelector('.min-w-0.flex-1')?.insertAdjacentHTML('beforeend', `<div data-vtr class="mt-1.5 grid grid-cols-2 gap-1">${tls.map(l => `<div class="text-[11.5px] px-2 py-1 rounded-lg bg-white border border-emerald-200"><b class="text-[10px] text-slate-400">${LN[l]}</b> <span data-vtr-l="${l}" class="text-emerald-800 font-semibold">…</span></div>`).join('')}</div>`);
    box = item.querySelector('[data-vtr]');
    const main = ($('translateLangPair')?.value || 'de|az').split('|')[1] || 'az';
    await Promise.all(tls.map(async (l) => {
      const t = await fetchTranslation(entry.word, src + '|' + l);
      const el = box.querySelector(`[data-vtr-l="${l}"]`); if (el) el.textContent = t || '—';
      if (t && l === main && (!entry.translation || /^\[|Tərcümə yoxdur/.test(entry.translation))) {
        entry.translation = t;
        try { saveState(); } catch (e) {}
        const p = item.querySelector('p.text-emerald-800'); if (p) p.textContent = t;
      }
    }));
  }
  document.addEventListener('click', (e) => {
    const list = e.target.closest('#vocabList'); if (!list) return;
    const hit = e.target.closest('span.text-sm.font-bold, p.text-xs.font-medium.text-emerald-800');
    if (!hit) return;
    const item = hit.closest('#vocabList > div'); if (!item) return;
    const id = item.querySelector('[data-vocab-speak]')?.dataset.vocabSpeak;
    const entry = (typeof state !== 'undefined' && Array.isArray(state.vocab)) ? state.vocab.find(v => v.id === id) : null;
    if (!entry) return;
    showVocabTr(item, entry);
  });
  // Dəftər açılanda: tərcüməsi olmayan sözlərə (ilk 15) avtomatik tərcümə
  async function fillMissing() {
    if (typeof state === 'undefined' || !Array.isArray(state.vocab)) return;
    const miss = state.vocab.filter(v => !v.translation || /Tərcümə yoxdur/.test(v.translation)).slice(0, 15);
    if (!miss.length) return;
    const main = ($('translateLangPair')?.value || 'de|az').split('|')[1] || 'az';
    let changed = false;
    for (const v of miss) {
      const t = await fetchTranslation(v.word, srcOf(v.word) + '|' + main);
      if (t) { v.translation = t; changed = true; } else break;
    }
    if (changed) { try { saveState(); } catch (e) {} try { if (state.activeTab === 'study') renderVocabList(); } catch (e) {} }
  }
  const origSwitch = window.switchTab;
  if (typeof origSwitch === 'function') {
    window.switchTab = switchTab = function (tab) {
      const r = origSwitch.apply(this, arguments);
      if (tab === 'study') setTimeout(fillMissing, 300);
      return r;
    };
  }
  document.head.insertAdjacentHTML('beforeend', '<style>#vocabList span.text-sm.font-bold,#vocabList p.text-xs.font-medium.text-emerald-800{cursor:pointer;text-decoration:underline dotted #10b981;text-underline-offset:3px}</style>');
})();
