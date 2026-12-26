// QDA Studio — Danışıq bölməsi: tərsinə tərcümə, sual-cavab, hazır ifadələr, 1 dəqiqəlik sərbəst danışıq
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (m) => { try { showToast(m); } catch (e) {} };
  const host = $('tab-speak');
  if (!host) return;
  const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const P_KEY = 'qda_speak_v1';
  const P = lsGet(P_KEY, { mode: 'rev', lang: 'de', src: 'all', scores: {}, minute: [] });
  const saveP = () => lsSet(P_KEY, P);
  const LOC = { de: 'de-DE', en: 'en-US', ru: 'ru-RU', tr: 'tr-TR' };
  const LN = { de: 'Alman', en: 'İngilis', ru: 'Rus', tr: 'Türk' };
  const tl = () => localStorage.getItem('qda_vid_tl') || 'az';

  // ---------- Nitq tanıma və səs yazma ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recog = null;
  function listen({ continuous = false, onPart, onEnd } = {}) {
    if (!SR) return null;
    stopListen();
    const r = new SR();
    r.lang = LOC[P.lang] || 'de-DE';
    r.interimResults = true; r.continuous = continuous; r.maxAlternatives = 1;
    let finalTxt = '';
    r.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalTxt += (finalTxt ? ' ' : '') + t.trim(); else interim += t;
      }
      onPart && onPart((finalTxt + ' ' + interim).trim());
    };
    r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('🎤 Mikrofona icazə verilmədi: iPhone Ayarlar → Safari → Mikrofon'); else if (e.error !== 'no-speech' && e.error !== 'aborted') toast('🎤 Nitq tanıma xətası: ' + e.error); };
    r.onend = () => { if (recog === r) recog = null; onEnd && onEnd(finalTxt.trim()); };
    try { r.start(); recog = r; } catch (e) { toast('🎤 Nitq tanıma başlamadı'); return null; }
    return r;
  }
  function stopListen() { if (recog) { const r = recog; recog = null; try { r.stop(); } catch (e) {} } }
  // Səsini yaz → dinlə (nitq tanıma olmayanda da işləyir)
  let mrec = null, mchunks = [], lastUrl = '';
  async function recToggle(btn, onDone) {
    if (mrec && mrec.state === 'recording') { mrec.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mchunks = [];
      mrec = new MediaRecorder(stream);
      mrec.ondataavailable = (e) => e.data.size && mchunks.push(e.data);
      mrec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (lastUrl) URL.revokeObjectURL(lastUrl);
        lastUrl = URL.createObjectURL(new Blob(mchunks, { type: mrec.mimeType || 'audio/mp4' }));
        btn.textContent = '🎙 Yaz'; btn.style.cssText = '';
        onDone && onDone(lastUrl);
      };
      mrec.start();
      btn.textContent = '⏹ Dayandır'; btn.style.cssText = 'background:#e11d48;color:#fff;border-color:#e11d48';
    } catch (e) { toast('🎙 Səs yazmaq mümkün olmadı (mikrofon icazəsi?)'); }
  }
  const say = (t) => { try { speakText(t, P.lang + '|' + tl()); } catch (e) {} };

  // ---------- Müqayisə ----------
  const words = (s) => (String(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
  function compare(target, spoken) {
    const a = words(target), b = words(spoken);
    const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const ok = new Set(); let i = 0, j = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { ok.add(i); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
    const toks = String(target).match(/[\p{L}\p{N}]+|[^\p{L}\p{N}]+/gu) || [];
    let k = -1;
    const html = toks.map(t => /[\p{L}\p{N}]/u.test(t) ? (k++, `<span style="color:${ok.has(k) ? '#059669' : '#dc2626'};font-weight:700">${esc(t)}</span>`) : esc(t)).join('');
    return { score: a.length ? Math.round(ok.size / a.length * 100) : 0, html };
  }

  // ---------- Mənbə cümlələri ----------
  let sentCache = { key: '', list: [] };
  function sentences() {
    const src = P.src;
    const nd = (typeof state !== 'undefined' && state.docs) ? state.docs.reduce((a, d) => a + d.id + (d.pages?.length || 0), '') : '';
    const key = src + P.lang + nd + '|' + (localStorage.getItem('qda_videos_v1') || '').length;
    if (sentCache.key === key) return sentCache.list;
    let arr = [];
    if (src === 'all' || src === 'docs') arr = arr.concat(window.qdaAllSentences ? window.qdaAllSentences('docs') : []);
    if (src === 'all' || src === 'video') arr = arr.concat(window.qdaAllSentences ? window.qdaAllSentences('video') : []);
    const seen = new Set();
    const out = arr.filter(x => {
      const t = x.text.trim(); const n = words(t).length;
      if (n < 3 || n > 16 || seen.has(t)) return false;
      seen.add(t);
      const g = window.qdaLang?.guess(t) || '';
      return g ? g === P.lang : P.lang === 'de';
    });
    sentCache = { key, list: out };
    return out;
  }
  // Zəif cümlələrə üstünlük ver (aralıqlı təkrar sadə forması)
  function pickSentence(list) {
    if (!list.length) return null;
    const w = list.map(x => { const s = P.scores[x.text]; return !s ? 3 : s.best >= 90 ? 0.3 : s.best >= 70 ? 1 : 2.5; });
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
    return list[list.length - 1];
  }
  function saveScore(t, sc) {
    const s = P.scores[t] || { n: 0, best: 0 };
    s.n++; s.best = Math.max(s.best, sc); P.scores[t] = s;
    const ks = Object.keys(P.scores); if (ks.length > 3000) delete P.scores[ks[0]];
    saveP();
  }

  // ---------- Ümumi görünüş ----------
  const MODES = [['rev', '🔁 Tərcümədən danış'], ['qa', '❓ Sual-cavab'], ['chunk', '🧩 İfadələr'], ['min', '⏱ 1 dəqiqə'], ['start', '🚀 Cümlə başlanğıcları'], ['build', '🧱 Cümlə qur (qarışıq)']];
  function shell() {
    const tab = (k, t) => `<button type="button" data-sp-mode="${k}" class="text-[11.5px] font-bold px-2 py-2 rounded-lg border " style="${P.mode === k ? 'background:#4f46e5;color:#fff;border-color:#4f46e5' : 'background:#fff;color:#334155;border-color:#cbd5e1'}">${t}</button>`;
    host.innerHTML = `<div class="max-w-3xl mx-auto space-y-3">
      <div class="bg-white border border-indigo-200 rounded-xl p-3">
        <div class="flex items-center gap-2"><h2 class="text-sm font-bold text-slate-900">🗣 Danışıq məşqi</h2>
          <button type="button" data-sp-undo class="ml-auto text-[11px] font-bold px-2.5 py-1 rounded-lg border" style="${undoStack.length ? 'background:#fff7ed;border-color:#fdba74;color:#9a3412' : 'background:#f8fafc;border-color:#e2e8f0;color:#cbd5e1'}" ${undoStack.length ? '' : 'disabled'}>↶ Geri al${undoStack.length ? ` (${undoStack.length})` : ''}</button></div>
        <p class="text-[11px] text-slate-500 mb-2">Sənəd və video altyazılarınızdakı cümlələrlə səsli məşq. ${SR ? '' : '<b class="text-rose-600">Bu cihazda nitq tanıma yoxdur — "🎙 Yaz" ilə öz səsinizi yazıb dinləyə bilərsiniz.</b>'}</p>
        <div class="grid grid-cols-2 gap-1.5 mb-2">${MODES.map(m => tab(m[0], m[1])).join('')}</div>
        <div class="flex gap-1.5">
          <select data-sp-lang class="flex-1 text-xs px-2 py-1.5 rounded-lg border border-slate-200 bg-white">${Object.keys(LN).map(l => `<option value="${l}" ${P.lang === l ? 'selected' : ''}>Dil: ${LN[l]}</option>`).join('')}</select>
          <select data-sp-src class="flex-1 text-xs px-2 py-1.5 rounded-lg border border-slate-200 bg-white">
            <option value="all" ${P.src === 'all' ? 'selected' : ''}>Mənbə: hamısı</option><option value="docs" ${P.src === 'docs' ? 'selected' : ''}>Mənbə: sənədlər</option><option value="video" ${P.src === 'video' ? 'selected' : ''}>Mənbə: videolar</option></select>
        </div>
      </div>
      <div id="spBody" class="bg-white border border-slate-200 rounded-xl p-3"></div></div>`;
    host.querySelectorAll('[data-sp-mode]').forEach(b => b.onclick = () => { stopListen(); stopMinute(); P.mode = b.dataset.spMode; saveP(); render(); });
    host.querySelector('[data-sp-undo]').onclick = undo;
    host.querySelector('[data-sp-lang]').onchange = (e) => { P.lang = e.target.value; saveP(); render(); };
    host.querySelector('[data-sp-src]').onchange = (e) => { P.src = e.target.value; saveP(); render(); };
  }
  const empty = (msg) => `<p class="text-xs text-slate-500 text-center py-6">${msg || `${LN[P.lang]} dilində uyğun cümlə tapılmadı. Sənədlər və ya Video bölməsinə mətn/altyazı yükləyin.`}</p>`;
  const btn = (attr, t, style) => `<button type="button" ${attr} class="text-xs font-bold px-3 py-2 rounded-lg border" style="${style || 'background:#fff;border-color:#cbd5e1;color:#334155'}">${t}</button>`;
  const MIC = 'background:#4f46e5;color:#fff;border-color:#4f46e5';
  function micUi(box, target, onScore) {
    const mic = box.querySelector('[data-sp-mic]'), out = box.querySelector('[data-sp-out]');
    if (!mic) return;
    mic.onclick = () => {
      if (recog) { stopListen(); return; }
      if (!SR) { toast('Bu cihazda nitq tanıma yoxdur — "🎙 Yaz" düyməsindən istifadə edin'); return; }
      mic.textContent = '⏹ Dinləyirəm... (bitir)'; mic.style.cssText = 'background:#e11d48;color:#fff;border-color:#e11d48';
      out.innerHTML = '<p class="text-xs text-slate-400">Danışın...</p>';
      listen({
        onPart: (t) => { out.innerHTML = `<p class="text-sm text-slate-600">🎤 ${esc(t)}</p>`; },
        onEnd: (t) => {
          mic.textContent = '🎤 Danış'; mic.style.cssText = MIC;
          if (!t) { out.innerHTML = '<p class="text-xs text-slate-400">Səs eşidilmədi — yenə cəhd edin.</p>'; return; }
          if (target == null) { onScore && onScore(t); return; }
          const c = compare(target, t);
          out.innerHTML = `<div class="rounded-lg p-2 ${c.score >= 85 ? 'bg-emerald-50 border border-emerald-200' : c.score >= 60 ? 'bg-amber-50 border border-amber-200' : 'bg-rose-50 border border-rose-200'}">
            <p class="text-lg font-black">${c.score >= 85 ? '🎉' : c.score >= 60 ? '👍' : '🔁'} ${c.score}%</p>
            <p class="text-[11px] text-slate-500">Siz dediniz: ${esc(t)}</p><p class="text-sm mt-1">${c.html}</p>
            <p class="text-[10px] text-slate-400 mt-1">Yaşıl = düzgün tanındı · qırmızı = buraxıldı və ya səhv tələffüz olundu</p></div>`;
          onScore && onScore(c.score, t);
        }
      });
    };
    const rb = box.querySelector('[data-sp-rec]');
    if (rb) rb.onclick = () => recToggle(rb, (url) => { const a = box.querySelector('[data-sp-play]'); if (a) { a.src = url; a.classList.remove('hidden'); } });
  }

  // ---------- 3. Tərcümədən danış ----------
  let revCur = null;
  async function renderRev() {
    const body = $('spBody');
    const list = sentences();
    if (!list.length) { body.innerHTML = empty(); return; }
    if (!revCur || !list.some(x => x.text === revCur.text)) revCur = pickSentence(list);
    const s = revCur, sc = P.scores[s.text];
    body.innerHTML = `<p class="text-[11px] text-slate-500 mb-1">Azərbaycanca cümləni <b>${LN[P.lang]}</b> dilində səsli deyin · ${esc(s.meta || '')}${sc ? ` · ən yaxşı nəticə: ${sc.best}%` : ''}</p>
      <div class="rounded-xl p-3 mb-2" style="background:#eef2ff;border:1px solid #c7d2fe"><p data-sp-tr class="text-base font-bold text-indigo-900">Tərcümə olunur...</p></div>
      <div class="flex flex-wrap gap-1.5 mb-2">${btn('data-sp-mic', '🎤 Danış', MIC)}${btn('data-sp-show', '👁 Cavab')}${btn('data-sp-say', '🔊 Dinlə')}${btn('data-sp-rec', '🎙 Yaz')}${btn('data-sp-next', '➡ Növbəti', 'background:#f1f5f9;border-color:#cbd5e1;color:#0f172a')}</div>
      <audio data-sp-play controls class="hidden w-full mb-2"></audio>
      <p data-sp-ans class="hidden text-sm text-slate-800 mb-2 p-2 rounded-lg bg-slate-50 border border-slate-200">${esc(s.text)}</p>
      <div data-sp-out></div>
      <p class="text-[10px] text-slate-400 mt-2">Məsləhət: əvvəl özünüz deyin, sonra "👁 Cavab" ilə yoxlayın. Zəif nəticə aldığınız cümlələr daha tez-tez qarşınıza çıxacaq.</p>`;
    fetchTranslation(s.text, P.lang + '|' + tl()).then(t => { const el = body.querySelector('[data-sp-tr]'); if (el) el.textContent = t || '(tərcümə alınmadı — "👁 Cavab" basın)'; });
    micUi(body, s.text, (score) => saveScore(s.text, score));
    body.querySelector('[data-sp-show]').onclick = () => body.querySelector('[data-sp-ans]').classList.toggle('hidden');
    body.querySelector('[data-sp-say]').onclick = () => say(s.text);
    body.querySelector('[data-sp-next]').onclick = () => { stopListen(); revCur = pickSentence(list.length > 1 ? list.filter(x => x.text !== s.text) : list); renderRev(); };
  }

  // ---------- 4. Sual-cavab ----------
  let qaCur = null, qaShow = false;
  function renderQa() {
    const body = $('spBody');
    const list = sentences().filter(x => (window.qdaSentType ? window.qdaSentType(x.text) : /\?$/.test(x.text) ? 'question' : '') === 'question');
    if (!list.length) { body.innerHTML = empty(`${LN[P.lang]} dilində sual cümləsi tapılmadı.`); return; }
    if (!qaCur || !list.some(x => x.text === qaCur.text)) qaCur = list[Math.floor(Math.random() * list.length)];
    const q = qaCur;
    body.innerHTML = `<p class="text-[11px] text-slate-500 mb-1">Sualı dinləyin və səsli cavab verin (${list.length} sual) · ${esc(q.meta || '')}</p>
      <div class="rounded-xl p-3 mb-2" style="background:#fffbeb;border:1px solid #fde68a">
        <p data-sp-q class="text-base font-bold text-amber-900 ${qaShow ? '' : 'blur-sm'}" style="${qaShow ? '' : 'filter:blur(5px)'}">${esc(q.text)}</p>
        <p data-sp-qtr class="text-[12px] text-amber-800 mt-1 ${qaShow ? '' : 'hidden'}"></p></div>
      <div class="flex flex-wrap gap-1.5 mb-2">${btn('data-sp-say', '🔊 Sualı dinlə', 'background:#f59e0b;color:#fff;border-color:#f59e0b')}${btn('data-sp-toggle', qaShow ? '🙈 Gizlət' : '👁 Mətni göstər')}${btn('data-sp-mic', '🎤 Cavab ver', MIC)}${btn('data-sp-rec', '🎙 Yaz')}${btn('data-sp-next', '➡ Növbəti', 'background:#f1f5f9;border-color:#cbd5e1;color:#0f172a')}</div>
      <audio data-sp-play controls class="hidden w-full mb-2"></audio>
      <div data-sp-out></div>
      <p class="text-[10px] text-slate-400 mt-2">Məsləhət: tam cümlə ilə cavab verin. Sualdakı feli cavabda işlədin (Wo wohnst du? → Ich wohne in Baku.). Əvvəl mətnə baxmadan, yalnız dinləyərək cavab verməyə çalışın.</p>`;
    const showTr = () => fetchTranslation(q.text, P.lang + '|' + tl()).then(t => { const el = body.querySelector('[data-sp-qtr]'); if (el) el.textContent = t || ''; });
    if (qaShow) showTr();
    body.querySelector('[data-sp-say]').onclick = () => say(q.text);
    body.querySelector('[data-sp-toggle]').onclick = () => { qaShow = !qaShow; renderQa(); };
    body.querySelector('[data-sp-next]').onclick = () => { stopListen(); qaCur = list.length > 1 ? list.filter(x => x.text !== q.text)[Math.floor(Math.random() * (list.length - 1))] : list[0]; renderQa(); setTimeout(() => say(qaCur.text), 200); };
    micUi(body, null, (t) => {
      const n = words(t).length, qv = words(q.text), used = words(t).filter(w => qv.includes(w) && w.length > 2);
      body.querySelector('[data-sp-out]').innerHTML = `<div class="rounded-lg p-2 bg-indigo-50 border border-indigo-200 text-sm">
        <p class="text-[11px] text-slate-500">Sizin cavabınız (${n} söz):</p><p class="font-semibold text-slate-900">${esc(t)}</p>
        <p class="text-[11px] mt-1 ${n >= 4 ? 'text-emerald-700' : 'text-amber-700'}">${n >= 4 ? '✓ Tam cümlə ilə cavab verdiniz' : 'Daha uzun, tam cümlə ilə cavab verməyə çalışın'}${used.length ? ' · sualdan işlətdiyiniz sözlər: ' + esc([...new Set(used)].join(', ')) : ''}</p></div>`;
    });
  }

  // ---------- 5. Hazır ifadələr (chunks) ----------
  const STOP = new Set('der die das den dem des ein eine einen einem einer und oder aber ist sind war es er sie ich du wir ihr the a an and or of to is are was it i you he she we they и в на не что это я ты он она мы bir ve bu da de ile'.split(' '));
  let chunkLimit = 30, chunkOpen = '';
  let chunkCache = { key: '', list: [] };
  function chunks() {
    const sents = sentences();
    const key = P.src + P.lang + sents.length + ':' + (sents[0]?.text || '') + (sents[sents.length - 1]?.text || '');
    if (chunkCache.key === key) return chunkCache.list;
    const cnt = new Map();
    sents.forEach(x => {
      const w = String(x.text).match(/[\p{L}']+/gu) || [];
      const low = w.map(s => s.toLowerCase());
      for (let n = 2; n <= 4; n++) for (let i = 0; i + n <= w.length; i++) {
        const sl = low.slice(i, i + n);
        if (sl.every(s => STOP.has(s)) || (n === 2 && STOP.has(sl[1]))) continue;
        const kk = sl.join(' ');
        const c = cnt.get(kk);
        if (c) c.n++; else cnt.set(kk, { t: w.slice(i, i + n).join(' '), n: 1, ex: x.text });
      }
    });
    const score = (c) => c.n * c.t.split(' ').length;
    // Yalnız ən güclü namizədlər (sürət üçün), sonra uzun ifadənin içində eyni sayda olan qısanı at
    let arr = [];
    cnt.forEach(c => { if (c.n >= 2) arr.push(c); });
    arr = arr.sort((a, b) => score(b) - score(a)).slice(0, 800);
    const lows = arr.map(c => c.t.toLowerCase());
    arr = arr.filter((c, i) => !arr.some((d, j) => j !== i && d.n >= c.n && lows[j].length > lows[i].length && (' ' + lows[j] + ' ').includes(' ' + lows[i] + ' ')));
    chunkCache = { key, list: arr };
    return arr;
  }
  function renderChunk() {
    const body = $('spBody');
    const list = chunks();
    if (!list.length) { body.innerHTML = empty('Təkrarlanan ifadə tapılmadı — daha çox mətn və ya altyazı yükləyin.'); return; }
    body.innerHTML = `<p class="text-[11px] text-slate-500 mb-2">Mətnlərinizdə ən çox təkrarlanan ifadələr. İfadəyə toxunun → tərcümə, nümunə, 🔊 dinlə və 🎤 təkrar et. Axıcı danışıq bu hazır bloklarla qurulur.</p>
      ${list.slice(0, chunkLimit).map((c, i) => `<div class="border-b border-slate-100 py-1.5" data-sp-ck="${i}">
        <button type="button" data-sp-cktap class="w-full text-left flex items-center justify-between gap-2"><span class="text-sm font-bold text-slate-900">${esc(c.t)}</span><span class="text-[10px] text-slate-400 shrink-0">${c.n}×</span></button>
        ${chunkOpen === c.t ? `<div class="mt-1.5 p-2 rounded-lg bg-slate-50 border border-slate-200">
          <p data-sp-cktr class="text-sm text-emerald-800 font-semibold">…</p>
          <p class="text-[11px] text-slate-500 mt-1">Nümunə: ${esc(c.ex)}</p>
          <div class="flex flex-wrap gap-1.5 mt-1.5">${btn('data-sp-cksay', '🔊 Dinlə')}${btn('data-sp-mic', '🎤 Təkrar et', MIC)}${btn('data-sp-ckex', '🔊 Nümunəni dinlə')}${window.qdaKnown ? window.qdaKnown.btn(c.t) : ''}</div>
          <div data-sp-out class="mt-1.5"></div></div>` : ''}</div>`).join('')}
      ${list.length > chunkLimit ? `<button type="button" data-sp-ckmore class="w-full mt-2 text-xs font-semibold py-2 rounded-lg bg-slate-100">Daha 30 göstər (${list.length - chunkLimit} qalıb)</button>` : ''}`;
    body.querySelectorAll('[data-sp-cktap]').forEach(b => b.onclick = () => { const c = list[+b.closest('[data-sp-ck]').dataset.spCk]; chunkOpen = chunkOpen === c.t ? '' : c.t; stopListen(); renderChunk(); });
    const more = body.querySelector('[data-sp-ckmore]'); if (more) more.onclick = () => { chunkLimit += 30; renderChunk(); };
    const open = list.find(c => c.t === chunkOpen);
    if (open) {
      const box = body.querySelector(`[data-sp-ck="${list.indexOf(open)}"]`);
      fetchTranslation(open.t, P.lang + '|' + tl()).then(t => { const el = box.querySelector('[data-sp-cktr]'); if (el) el.textContent = t || '—'; });
      box.querySelector('[data-sp-cksay]').onclick = () => say(open.t);
      box.querySelector('[data-sp-ckex]').onclick = () => say(open.ex);
      micUi(box, open.t, (sc) => saveScore('⧉' + open.t, sc));
    }
  }

  // ---------- 7. 1 dəqiqəlik sərbəst danışıq ----------
  let minTimer = 0, minLeft = 0, minText = '', minWords = [], minRunning = false;
  function stopMinute() { clearInterval(minTimer); minRunning = false; stopListen(); }
  function pickWords() {
    let pool = [];
    // Dəftərdən yalnız seçilmiş dildəki mətnlərdə həqiqətən keçən sözlər (başqa dildəki qeydlər qarışmasın)
    const inText = new Set(); sentences().forEach(x => words(x.text).forEach(w => inText.add(w)));
    if (typeof state !== 'undefined' && Array.isArray(state.vocab)) pool = state.vocab.map(v => String(v.word || '').trim()).filter(w => w && words(w).length && words(w).every(x => inText.has(x)));
    if (pool.length < 5 && window.qdaFreq) {
      const txt = sentences().map(x => x.text).join('\n');
      pool = pool.concat(window.qdaFreq.data(txt).list.filter(([w]) => w.length > 3).slice(0, 40).map(([w]) => w));
    }
    pool = [...new Set(pool)];
    const out = [];
    while (pool.length && out.length < 5) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return out;
  }
  const mwTr = new Map();
  function renderMin() {
    const body = $('spBody');
    if (!minWords.length) minWords = pickWords();
    const hist = (P.minute || []).slice(-7);
    const used = new Set(words(minText));
    body.innerHTML = `<p class="text-[11px] text-slate-500 mb-2">Bu 5 sözü işlədərək <b>1 dəqiqə</b> ${LN[P.lang]} dilində danışın. Dayanmadan, səhvdən qorxmadan — əsas məqsəd axıcılıqdır. <button type="button" data-sp-gobuild class="underline font-bold text-indigo-700">🧱 Mətndəki cümlənin qarışıq sözlərindən cümlə qurmaq →</button></p>
      <div class="flex flex-wrap gap-1.5 mb-2">${minWords.map((w, k) => { const u = used.has(w.toLowerCase()); const tr = mwTr.get(w); return `<button type="button" data-sp-mw="${k}" class="text-left px-2.5 py-1 rounded-lg border" style="${u ? 'background:#d1fae5;border-color:#6ee7b7;color:#065f46' : 'background:#fff;border-color:#cbd5e1;color:#0f172a'}"><span class="text-sm font-bold block">${u ? '✓ ' : ''}${esc(w)}</span>${tr != null ? `<span data-sp-mwt class="text-[11px] font-semibold block" style="color:#047857">${esc(tr || '…')}</span>` : ''}</button>`; }).join('') || '<span class="text-xs text-slate-400">Söz tapılmadı — Dəftərə söz əlavə edin</span>'}</div>
      <p class="text-[10px] text-slate-400 -mt-1 mb-1">Sözə toxunun → tərcüməsi altında görünür və səsləndirilir.</p>
      <div class="text-center my-3"><p data-sp-clock class="text-4xl font-black ${minRunning ? 'text-rose-600' : 'text-slate-800'}">${minRunning ? minLeft : 60}</p><p class="text-[10px] text-slate-400">saniyə</p></div>
      <div class="flex flex-wrap gap-1.5 justify-center mb-2">${btn('data-sp-start', minRunning ? '⏹ Bitir' : '▶ Başla', minRunning ? 'background:#e11d48;color:#fff;border-color:#e11d48' : MIC)}${btn('data-sp-new', '🔀 Yeni sözlər')}${btn('data-sp-rec', '🎙 Yaz')}</div>
      <audio data-sp-play controls class="hidden w-full mb-2"></audio>
      <div data-sp-live class="text-sm text-slate-700 p-2 rounded-lg bg-slate-50 border border-slate-200 min-h-[48px]">${esc(minText) || '<span class="text-slate-400 text-xs">Danışdıqlarınız burada yazılacaq...</span>'}</div>
      ${hist.length ? `<p class="text-[11px] font-bold text-slate-700 mt-3 mb-1">📈 Son nəticələr (dəqiqədə söz)</p><div class="flex items-end gap-1 h-20">${hist.map(h => { const mx = Math.max(...hist.map(x => x.wpm), 1); return `<div class="flex-1 text-center"><div class="mx-auto w-full rounded-t" style="height:${Math.max(4, h.wpm / mx * 60)}px;background:#6366f1"></div><div class="text-[9px] text-slate-500">${h.wpm}</div><div class="text-[8px] text-slate-400">${h.d.slice(5)}</div></div>`; }).join('')}</div>` : ''}
      ${SR ? '' : '<p class="text-[11px] text-rose-600 mt-2">Nitq tanıma yoxdur: taymer və "🎙 Yaz" ilə öz səsinizi yazıb sonra dinləyin.</p>'}`;
    body.querySelectorAll('[data-sp-mw]').forEach(b => b.onclick = () => {
      const w = minWords[+b.dataset.spMw]; if (!w) return;
      say(w);
      if (mwTr.has(w) && mwTr.get(w)) return;
      mwTr.set(w, '');
      let t = b.querySelector('[data-sp-mwt]');
      if (!t) { b.insertAdjacentHTML('beforeend', '<span data-sp-mwt class="text-[11px] font-semibold block" style="color:#047857">…</span>'); t = b.querySelector('[data-sp-mwt]'); }
      fetchTranslation(w, P.lang + '|' + tl()).then(r => { mwTr.set(w, r || ''); if (t.isConnected) t.textContent = r || 'tapılmadı'; else if (P.mode === 'min' && !minRunning) renderMin(); });
    });
    body.querySelector('[data-sp-gobuild]').onclick = () => { P.mode = 'build'; saveP(); render(); };
    body.querySelector('[data-sp-new]').onclick = () => { if (minRunning) return; minWords = pickWords(); minText = ''; renderMin(); };
    const rb = body.querySelector('[data-sp-rec]');
    rb.onclick = () => recToggle(rb, (url) => { const a = body.querySelector('[data-sp-play]'); a.src = url; a.classList.remove('hidden'); });
    body.querySelector('[data-sp-start]').onclick = () => { if (minRunning) finishMinute(); else startMinute(); };
  }
  function startMinute() {
    minText = ''; minLeft = 60; minRunning = true; renderMin();
    let base = '';
    const go = () => listen({ continuous: true, onPart: (t) => { minText = (base + ' ' + t).trim(); const el = document.querySelector('#spBody [data-sp-live]'); if (el) el.textContent = minText; },
      onEnd: (t) => { base = (base + ' ' + t).trim(); minText = base; if (minRunning && minLeft > 1) setTimeout(() => minRunning && go(), 150); } });
    if (SR) go();
    minTimer = setInterval(() => {
      minLeft--;
      const c = document.querySelector('#spBody [data-sp-clock]'); if (c) c.textContent = minLeft;
      if (minLeft <= 0) finishMinute();
    }, 1000);
  }
  function finishMinute() {
    const spent = 60 - minLeft;
    stopMinute();
    setTimeout(() => {
      const n = words(minText).length;
      if (n && spent >= 10) {
        const wpm = Math.round(n / spent * 60);
        const d = new Date(); const ds = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        P.minute = (P.minute || []).concat({ d: ds, wpm, n }).slice(-30); saveP();
        const usedN = minWords.filter(w => words(minText).includes(w.toLowerCase())).length;
        toast(`⏱ ${n} söz · dəqiqədə ${wpm} söz · ${usedN}/${minWords.length} söz işlədildi`);
      }
      renderMin();
    }, 400);
  }


  // ---------- Qarışıq sözlərdən cümlə qur ----------
  let bCur = null, bPool = [], bPicked = [], bDone = false, bHint = false, bRes = '';
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function bStat() {
    const b = P.build && P.build.v === 2 ? P.build : (P.build = { v: 2, ok: 0, bad: 0, day: dayKey(), dok: 0, dbad: 0 });
    if (b.day !== dayKey()) { b.day = dayKey(); b.dok = 0; b.dbad = 0; }
    return b;
  }
  let bCounted = false; // hər cümlə yalnız bir dəfə sayılır: ilk yoxlama nəticəsi
  function bCount(ok) {
    if (bCounted) return; bCounted = true;
    const b = bStat(); if (ok) { b.ok++; b.dok++; } else { b.bad++; b.dbad++; } saveP();
  }
  function bScoreHtml() {
    const b = bStat(), all = b.ok + b.bad, dall = b.dok + b.dbad;
    const pc = all ? Math.round(b.ok / all * 100) : 0;
    return `<div class="rounded-xl p-2 mb-2 border border-slate-200 bg-slate-50">
      <div class="flex items-center gap-2 text-[12px] font-bold">
        <span style="color:#059669">✅ Düz: ${b.dok}</span><span style="color:#e11d48">❌ Səhv: ${b.dbad}</span><span class="text-slate-500 font-semibold">bu gün</span>
        <button type="button" data-sp-breset class="ml-auto text-[10px] font-semibold text-slate-400 underline">sıfırla</button></div>
      ${all ? `<div class="flex h-2 rounded-full overflow-hidden mt-1.5 bg-slate-200"><div style="width:${pc}%;background:#10b981"></div><div style="width:${100 - pc}%;background:#f43f5e"></div></div>
      <p class="text-[10px] text-slate-500 mt-1">Ümumi: ${b.ok} düz, ${b.bad} səhv — <b>${pc}%</b> düzgün (${all} cümlə)</p>` : '<p class="text-[10px] text-slate-400 mt-1">Hər cümlənin ilk yoxlaması sayılır. "👁 Cavab"a baxmaq səhv sayılır.</p>'}
    </div>`;
  }
  function bTokens(t) { return String(t).match(/[\p{L}\p{N}'’-]+/gu) || []; }
  function bNew(list) {
    const cand = list.filter(x => { const n = bTokens(x.text).length; return n >= 3 && n <= 12; });
    if (!cand.length) { bCur = null; return; }
    let pick = cand[Math.floor(Math.random() * cand.length)];
    if (bCur && cand.length > 1) { let g = 0; while (pick.text === bCur.text && g++ < 10) pick = cand[Math.floor(Math.random() * cand.length)]; }
    bCur = pick;
    const toks = bTokens(pick.text);
    // Birinci sözün böyük hərfi ipucu verməsin: mətndə kiçik hərflə də işlənirsə, kiçik yaz
    const lowSet = bLowSet();
    const shown = toks.map((w, i) => (i === 0 && /^\p{Lu}/u.test(w) && !lowSet.has(w)) ? w.toLowerCase() : w);
    let order = shown.map((w, i) => ({ w, i }));
    for (let g = 0; g < 8; g++) {
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      if (order.some((o, k) => o.i !== k)) break;
    }
    bPool = order; bPicked = []; bDone = false; bHint = false; bCounted = false;
  }
  let lowCache = { key: '', set: new Set() };
  function bLowSet() {
    const list = sentences();
    const key = list.length + (list[0]?.text || '');
    if (lowCache.key === key) return lowCache.set;
    const set = new Set();
    // cümlə ortasında da böyük hərflə yazılan sözlər (isimlər, adlar) böyük qalır, qalanı kiçik göstərilir
    list.forEach(x => bTokens(x.text).forEach((w, i) => { if (i > 0 && /^\p{Lu}/u.test(w)) set.add(w); }));
    lowCache = { key, set };
    return set;
  }

  // ---------- Səhvin izahı (qaydalara əsaslanır, internetsiz) ----------
  const q = (w) => `<b>«${esc(w)}»</b>`;
  const ordN = (n) => n + (n === 1 ? '-ci' : n === 2 ? '-ci' : n === 3 ? '-cü' : n === 4 ? '-cü' : n === 6 ? '-cı' : n === 9 ? '-cu' : n === 10 ? '-cu' : '-ci');
  const DE_ART = new Set('der die das den dem des ein eine einen einem einer eines kein keine keinen keinem keiner mein meine meinen meinem dein deine sein seine ihr ihre unser unsere dieser diese diesen diesem dieses jeden jede jedes jedem'.split(' '));
  const DE_AUX = new Set('bin bist ist sind seid war warst waren wart habe hast hat haben habt hatte hattest hatten werde wirst wird werden werdet wurde wurden'.split(' '));
  const DE_HABEN_SEIN = new Set('bin bist ist sind seid habe hast hat haben habt'.split(' '));
  const DE_SUB = new Set('weil dass wenn ob obwohl als damit bevor nachdem während bis seit sodass falls'.split(' '));
  const DE_W = new Set('wer wen wem wessen was wo wohin woher wann warum wieso weshalb wie welche welcher welches welchen'.split(' '));
  const DE_SEP = new Set('auf an ab aus ein mit zu zurück vor weg los fern her hin fest statt teil vorbei weiter zusammen nach'.split(' '));
  const DE_MOD = new Set('kann kannst können könnt konnte konntest konnten muss musst müssen müsst musste mussten will willst wollen wollt wollte wollten soll sollst sollen sollt sollte sollten darf darfst dürfen dürft durfte durften mag magst mögen mögt möchte möchtest möchten möchtet'.split(' '));
  function deFinite(toks) {
    const low = toks.map(w => w.toLowerCase());
    for (let i = 0; i < Math.min(low.length, 4); i++) {
      const w = low[i];
      if (DE_ART.has(w) || (window.qdaPrep && window.qdaPrep.list.includes(w)) || DE_W.has(w) || DE_SUB.has(w)) continue;
      if (i > 0 && /^\p{Lu}/u.test(toks[i])) continue; // isim
      if (DE_AUX.has(w) || DE_MOD.has(w)) return i;
      const lm = window.qdaVerb && window.qdaVerb.lemma(w);
      if (lm && (lm.sure || i > 0)) return i;
    }
    return -1;
  }
  function bExplain(targetToks, gotToks, text) {
    const want = targetToks.map(w => w.toLowerCase()), got = gotToks.map(w => w.toLowerCase());
    const out = [];
    const posOf = (w, from) => { const i = got.indexOf(w, from || 0); return i; };
    // 1) Söz-söz: harada nə olmalı idi
    const wrong = [];
    want.forEach((w, k) => { if (got[k] !== w) wrong.push(k); });
    wrong.slice(0, 3).forEach(k => {
      if (k > 0 && got[k - 1] === want[k - 1]) out.push(`${q(targetToks[k - 1])} sözündən sonra ${q(targetToks[k])} gəlməli idi, siz ${q(gotToks[k])} qoydunuz.`);
      else if (k === 0) out.push(`Cümlə ${q(targetToks[0])} ilə başlamalı idi, siz ${q(gotToks[0])} ilə başladınız.`);
      else out.push(`${ordN(k + 1)} yerdə ${q(targetToks[k])} olmalı idi, siz ${q(gotToks[k])} qoydunuz.`);
    });
    if (wrong.length > 3) out.push(`Daha ${wrong.length - 3} söz yerində deyil.`);
    if (P.lang !== 'de') return out;
    // 2) Qrammatika qaydaları (alman dili)
    const rules = [];
    const isQ = /\?\s*$/.test(text);
    const fv = deFinite(targetToks);
    const subIdx = want.findIndex(w => DE_SUB.has(w));
    if (fv >= 0 && got[fv] !== want[fv]) {
      const v = targetToks[fv];
      if (isQ && fv === 0) rules.push(`Bəli/xeyr sualında fel ${q(v)} cümlənin <b>əvvəlinə</b> keçir.`);
      else if (isQ && DE_W.has(want[0])) rules.push(`Sual cümləsində sual sözü ${q(targetToks[0])} birinci, fel ${q(v)} <b>ikinci</b> yerdə gəlir.`);
      else if (fv > 0 && subIdx !== 0) rules.push(`Nəqli cümlədə dəyişən fel ${q(v)} <b>2-ci yerdə</b> durur. Ondan əvvəl yalnız bir hissə gəlir: ${q(targetToks.slice(0, fv).join(' '))}.`);
    }
    // Modal + məsdər sonda
    const modal = fv >= 0 && DE_MOD.has(want[fv]);
    const last = want.length - 1;
    if (modal && last > fv && got[last] !== want[last] && /n$/.test(want[last])) rules.push(`Modal fel ${q(targetToks[fv])} olanda əsas fel məsdər formasında ${q(targetToks[last])} cümlənin <b>sonuna</b> gedir.`);
    // Perfekt: köməkçi fel + Partizip II sonda
    else if (fv >= 0 && DE_HABEN_SEIN.has(want[fv]) && last > fv && /^ge|t$|en$/.test(want[last]) && !/^\p{Lu}/u.test(targetToks[last]) && got[last] !== want[last])
      rules.push(`Perfekt zamanında köməkçi fel ${q(targetToks[fv])} 2-ci yerdə, Partizip II ${q(targetToks[last])} isə cümlənin <b>sonunda</b> olur.`);
    // Ayrılan ön şəkilçi sonda
    else if (fv >= 0 && last > fv && DE_SEP.has(want[last]) && got[last] !== want[last] && subIdx < 0)
      rules.push(`${q(targetToks[last])} ayrılan felin hissəsidir (${esc(want[last] + (window.qdaVerb?.lemma(want[fv])?.inf || want[fv]))}): fel 2-ci yerdə, ${q(targetToks[last])} isə <b>sonda</b> durur.`);
    // Budaq cümlə: fel sonda
    if (subIdx >= 0 && got[last] !== want[last]) rules.push(`${q(targetToks[subIdx])} budaq cümlə açır — ondan sonrakı hissədə fel ${q(targetToks[last])} <b>sonda</b> gəlir.`);
    // Artikl + isim yanaşı
    for (let i = 0; i < want.length - 1 && rules.length < 4; i++) {
      if (!DE_ART.has(want[i])) continue;
      let j = i + 1; while (j < want.length - 1 && !/^\p{Lu}/u.test(targetToks[j])) j++;
      if (!/^\p{Lu}/u.test(targetToks[j]) || j - i > 2) continue;
      const grp = want.slice(i, j + 1), gi = posOf(grp[0]);
      const together = got.some((w, k) => grp.every((g, t) => got[k + t] === g));
      if (!together && gi >= 0) rules.push(`Artikl ${q(targetToks[i])} öz isminin qabağında, onunla yanaşı durur: ${q(targetToks.slice(i, j + 1).join(' '))}.`);
    }
    // Sözönü + söz qrupu
    if (window.qdaPrep) for (let i = 0; i < want.length - 1 && rules.length < 4; i++) {
      if (!window.qdaPrep.list.includes(want[i]) || DE_SEP.has(want[i]) && i === last) continue;
      const k = got.indexOf(want[i]);
      if (k >= 0 && got[k + 1] !== want[i + 1]) rules.push(`Sözönü ${q(targetToks[i])} özündən sonra gələn sözlə birlikdə işlənir: ${q(targetToks.slice(i, Math.min(i + 3, want.length)).join(' '))}.`);
    }
    if (rules.length) out.push('§rule', ...rules.slice(0, 4));
    else if (wrong.length) out.push('<span class="text-[11px]">Alman dilində söz sırası: <b>1) mübtəda və ya zaman/yer · 2) fel · 3) qalan hissə · sonda — ikinci fel/ayrılan hissə</b>.</span>');
    return out;
  }

  function renderBuild() {
    const body = $('spBody');
    const list = sentences();
    if (!bCur || !list.some(x => x.text === bCur.text)) bNew(list);
    if (!bCur) { body.innerHTML = empty(); return; }
    const st = bStat();
    const target = bTokens(bCur.text);
    const chip = (o, k, where) => `<button type="button" data-sp-b${where}="${k}" class="text-[15px] font-bold px-3 py-2 rounded-xl border shadow-sm" style="${where === 'pick' ? 'background:#eef2ff;border-color:#a5b4fc;color:#312e81' : 'background:#fff;border-color:#cbd5e1;color:#0f172a'}">${esc(o.w)}</button>`;
    const used = new Set(bPicked);
    body.innerHTML = bScoreHtml() + `<p class="text-[11px] text-slate-500 mb-1">Sözləri düzgün ardıcıllıqla toxunaraq cümləni qurun · ${esc(bCur.meta || '')} · ${target.length} söz</p>
      <div data-sp-bline class="min-h-[56px] p-2 mb-2 rounded-xl border-2 border-dashed flex flex-wrap gap-1.5 items-center" style="border-color:${bDone ? (bDone === 'ok' ? '#10b981' : '#f43f5e') : '#c7d2fe'};background:${bDone === 'ok' ? '#ecfdf5' : bDone === 'bad' ? '#fff1f2' : '#f8fafc'}">
        ${bPicked.length ? bPicked.map((pi, k) => chip(bPool[pi], k, 'pick')).join('') : '<span class="text-xs text-slate-400">Aşağıdakı sözlərə toxunun ↓ (geri qaytarmaq üçün buradakı sözə toxunun)</span>'}
      </div>
      <div class="flex flex-wrap gap-1.5 mb-3 min-h-[44px]">${bPool.map((o, k) => used.has(k) ? '' : chip(o, k, 'pool')).join('')}</div>
      <div data-sp-bres class="mb-2"></div>
      ${bHint ? `<p data-sp-btr class="text-[13px] text-emerald-800 font-semibold mb-2 p-2 rounded-lg bg-emerald-50 border border-emerald-200">…</p>` : ''}
      <div class="flex flex-wrap gap-1.5 mb-2">
        ${btn('data-sp-bcheck', '✔ Yoxla', MIC)}${btn('data-sp-bhint', '💡 Tərcümə')}${btn('data-sp-bshow', '👁 Cavab')}${btn('data-sp-bclear', '↺ Sıfırla')}${btn('data-sp-mic', '🎤 Səsli de')}${btn('data-sp-say', '🔊')}${btn('data-sp-bnext', '➡ Növbəti cümlə', 'background:#f1f5f9;border-color:#cbd5e1;color:#0f172a')}
      </div>
      <div data-sp-out></div>
      <p class="text-[10px] text-slate-400 mt-2">Məsləhət: cümləni qurandan sonra "🎤 Səsli de" ilə ucadan deyin — həm qrammatika, həm danışıq məşqi olur. Alman dilində fel adətən 2-ci yerdə durur.</p>`;
    body.querySelectorAll('[data-sp-bpool]').forEach(b => b.onclick = () => { if (bDone === 'ok') return; bPicked.push(+b.dataset.spBpool); bDone = false; renderBuild(); if (bPicked.length === bPool.length) check(); });
    body.querySelectorAll('[data-sp-bpick]').forEach(b => b.onclick = () => { if (bDone === 'ok') return; bPicked.splice(+b.dataset.spBpick, 1); bDone = false; renderBuild(); });
    body.querySelector('[data-sp-bclear]').onclick = () => { bPicked = []; bDone = false; renderBuild(); };
    body.querySelector('[data-sp-bnext]').onclick = () => { stopListen(); bNew(list); renderBuild(); };
    body.querySelector('[data-sp-say]').onclick = () => say(bCur.text);
    body.querySelector('[data-sp-bhint]').onclick = () => { bHint = !bHint; renderBuild(); };
    body.querySelector('[data-sp-bshow]').onclick = () => { bPicked = bPool.map((o, k) => k).sort((a, b) => bPool[a].i - bPool[b].i); bDone = 'shown'; bCount(false); bRes = `<p class="text-sm text-slate-700">Düzgün cümlə: <b>${esc(bCur.text)}</b></p>`; renderBuild(); };
    body.querySelector('[data-sp-bcheck]').onclick = check;
    body.querySelector('[data-sp-breset]').onclick = () => { if (!confirm('Düz/səhv nəticələri sıfırlansın?')) return; P.build = null; bStat(); saveP(); renderBuild(); };
    if (bHint) fetchTranslation(bCur.text, P.lang + '|' + tl()).then(t => { const el = body.querySelector('[data-sp-btr]'); if (el) el.textContent = '💡 ' + (t || 'tərcümə alınmadı'); });
    micUi(body, bCur.text, (sc) => saveScore(bCur.text, sc));
    if (!bDone) bRes = '';
    else if (bRes) body.querySelector('[data-sp-bres]').innerHTML = bRes; // yadda qalan nəticə/izah — yenidən hesablanmır
    function check() {
      if (bPicked.length < bPool.length) { body.querySelector('[data-sp-bres]').innerHTML = `<p class="text-xs text-amber-700">Hələ ${bPool.length - bPicked.length} söz qalıb.</p>`; return; }
      const got = bPicked.map(pi => bPool[pi].w.toLowerCase());
      const want = target.map(w => w.toLowerCase());
      const ok = got.every((w, k) => w === want[k]);
      bCount(ok);
      bDone = ok ? 'ok' : 'bad';
      renderBuild();
      const res = body.querySelector('[data-sp-bres]');
      if (ok) { res.innerHTML = `<p class="text-sm font-bold text-emerald-700">🎉 Düzgündür! ${esc(bCur.text)}</p>`; say(bCur.text); }
      else {
        const marks = got.map((w, k) => `<span style="color:${w === want[k] ? '#059669' : '#dc2626'};font-weight:700">${esc(bPool[bPicked[k]].w)}</span>`).join(' ');
        const ex = bExplain(target, bPicked.map(pi => bPool[pi].w), bCur.text);
        res.innerHTML = `<p class="text-sm">${marks}</p>
          <div class="mt-2 p-2 rounded-lg text-[12.5px] leading-snug" style="background:#fff7ed;border:1px solid #fed7aa;color:#7c2d12">
            <p class="font-bold mb-1">🧐 Niyə səhvdir?</p>${ex.map(x => x === '§rule' ? '<p class="font-bold mt-1.5 mb-0.5" style="color:#9a3412">📘 Qayda:</p>' : `<p class="mb-1">• ${x}</p>`).join('')}</div>
          <p class="text-[11px] text-rose-600 mt-1">Qırmızı sözə toxunub geri qaytarın və yenidən cəhd edin, və ya "👁 Cavab".</p>`;
      }
      bRes = res.innerHTML; saveCur();
    }
  }



  // ---------- 🚀 Cümlə başlanğıcları: cümlələrin ən çox hansı sözlərlə başladığı ----------
  let stN = 2, stOpen = '', stLimit = 25;
  let stCache = { key: '', data: null };
  function startsData() {
    const list = sentences();
    const key = list.length + ':' + (list[0]?.text || '') + (list[list.length - 1]?.text || '');
    if (stCache.key === key) return stCache.data;
    const maps = { 1: new Map(), 2: new Map(), 3: new Map() };
    list.forEach(x => {
      const t = String(x.text).match(/[\p{L}\p{N}'’-]+/gu) || [];
      for (let n = 1; n <= 3; n++) {
        if (t.length < n + 1) continue; // başlanğıcdan sonra ən azı bir söz olsun
        const seg = t.slice(0, n);
        const k = seg.join(' ').toLowerCase();
        const m = maps[n]; const c = m.get(k);
        if (c) { c.n++; if (c.ex.length < 6) c.ex.push(x); } else m.set(k, { t: seg.join(' '), n: 1, ex: [x] });
      }
    });
    const data = { total: list.length };
    [1, 2, 3].forEach(n => { data[n] = [...maps[n].values()].filter(c => c.n >= 2).sort((a, b) => b.n - a.n); });
    stCache = { key, data };
    return data;
  }
  function renderStart() {
    const body = $('spBody');
    const d = startsData();
    if (!d.total) { body.innerHTML = empty(); return; }
    const arr = d[stN] || [];
    const tabB = (n, t) => `<button type="button" data-sp-stn="${n}" class="flex-1 text-xs font-bold py-1.5 rounded-lg border" style="${stN === n ? 'background:#0ea5e9;color:#fff;border-color:#0ea5e9' : 'background:#fff;color:#334155;border-color:#cbd5e1'}">${t}</button>`;
    const max = arr[0]?.n || 1;
    body.innerHTML = `<p class="text-[11px] text-slate-500 mb-2">Mətnlərinizdəki ${d.total} cümlənin ən çox hansı sözlərlə başladığı. Danışığa bu hazır başlanğıclarla başlamaq ən asan yoldur. Toxunun → tərcümə, nümunələr, 🔊, 🎤.</p>
      <div class="flex gap-1.5 mb-2">${tabB(1, 'İlk 1 söz')}${tabB(2, 'İlk 2 söz')}${tabB(3, 'İlk 3 söz')}</div>
      ${arr.length ? arr.slice(0, stLimit).map((c, i) => `<div class="border-b border-slate-100 py-1.5" data-sp-st="${i}">
        <button type="button" data-sp-sttap class="w-full text-left">
          <div class="flex items-center justify-between gap-2"><span class="text-sm font-bold text-slate-900">${i + 1}. ${esc(c.t)} …</span><span class="text-[11px] text-slate-500 shrink-0">${c.n} cümlə · ${Math.round(c.n / d.total * 100)}%</span></div>
          <div class="h-1 rounded-full bg-slate-100 mt-1"><div class="h-1 rounded-full" style="width:${Math.max(4, c.n / max * 100)}%;background:#38bdf8"></div></div>
        </button>
        ${stOpen === c.t.toLowerCase() ? `<div class="mt-1.5 p-2 rounded-lg bg-sky-50 border border-sky-200">
          <p data-sp-sttr class="text-sm font-semibold text-emerald-800">…</p>
          <div class="flex flex-wrap gap-1.5 my-1.5">${btn('data-sp-stsay', '🔊 Dinlə')}${btn('data-sp-mic', '🎤 Təkrar et', MIC)}${window.qdaKnown ? window.qdaKnown.btn(c.t) : ''}</div>
          <div data-sp-out class="mb-1"></div>
          <p class="text-[11px] font-bold text-slate-600 mt-1">Nümunələr:</p>
          ${c.ex.map((x, k) => `<button type="button" data-sp-stex="${k}" class="block w-full text-left text-[12.5px] text-slate-800 py-1 border-b border-sky-100"><b>${esc(c.t)}</b>${esc(String(x.text).slice(String(x.text).toLowerCase().indexOf(c.t.toLowerCase()) + c.t.length))} <span class="text-[10px] text-slate-400">🔊 ${esc(x.meta || '')}</span></button>`).join('')}
        </div>` : ''}</div>`).join('') : '<p class="text-xs text-slate-400 text-center py-4">Ən azı 2 dəfə təkrarlanan başlanğıc tapılmadı.</p>'}
      ${arr.length > stLimit ? `<button type="button" data-sp-stmore class="w-full mt-2 text-xs font-semibold py-2 rounded-lg bg-slate-100">Daha 25 göstər (${arr.length - stLimit} qalıb)</button>` : ''}`;
    body.querySelectorAll('[data-sp-stn]').forEach(b => b.onclick = () => { stN = +b.dataset.spStn; stOpen = ''; stLimit = 25; renderStart(); });
    body.querySelectorAll('[data-sp-sttap]').forEach(b => b.onclick = () => { const c = arr[+b.closest('[data-sp-st]').dataset.spSt]; const k = c.t.toLowerCase(); stOpen = stOpen === k ? '' : k; stopListen(); renderStart(); });
    const more = body.querySelector('[data-sp-stmore]'); if (more) more.onclick = () => { stLimit += 25; renderStart(); };
    const open = arr.find(c => c.t.toLowerCase() === stOpen);
    if (open) {
      const box = body.querySelector(`[data-sp-st="${arr.indexOf(open)}"]`);
      if (!box) return;
      fetchTranslation(open.t, P.lang + '|' + tl()).then(t => { const el = box.querySelector('[data-sp-sttr]'); if (el) el.textContent = t || '—'; });
      box.querySelector('[data-sp-stsay]').onclick = () => say(open.t);
      box.querySelectorAll('[data-sp-stex]').forEach(b => b.onclick = () => say(open.ex[+b.dataset.spStex].text));
      micUi(box, open.t, (sc) => saveScore('⧉' + open.t, sc));
    }
  }

  // ---------- ↶ Geri al: Danışıq bölməsindəki son əməlləri geri qaytarır ----------
  const undoStack = [];
  function snap() {
    return {
      mode: P.mode, build: JSON.parse(JSON.stringify(P.build || null)),
      rev: revCur, qa: qaCur, qaShow, chunkOpen, chunkLimit, minWords: minWords.slice(),
      b: { cur: bCur, pool: bPool.slice(), picked: bPicked.slice(), done: bDone, hint: bHint, counted: bCounted, res: bRes },
      st: { n: stN, open: stOpen, limit: stLimit }
    };
  }
  const sig = (x) => JSON.stringify([x.mode, x.build, x.rev?.text, x.qa?.text, x.qaShow, x.chunkOpen, x.chunkLimit, x.minWords, x.b.cur?.text, x.b.pool, x.b.picked, x.b.done, x.b.hint, x.st]);
  function undo() {
    const x = undoStack.pop(); if (!x) return;
    stopListen(); if (minRunning) stopMinute();
    P.mode = x.mode; P.build = x.build; saveP();
    revCur = x.rev; qaCur = x.qa; qaShow = x.qaShow; chunkOpen = x.chunkOpen; chunkLimit = x.chunkLimit; minWords = x.minWords;
    bCur = x.b.cur; bPool = x.b.pool; bPicked = x.b.picked; bDone = x.b.done; bHint = x.b.hint; bCounted = x.b.counted; bRes = x.b.res;
    stN = x.st.n; stOpen = x.st.open; stLimit = x.st.limit;
    render();
    toast('↶ Geri qaytarıldı');
  }
  let pendingSnap = null;
  host.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.hasAttribute('data-sp-undo') || b.hasAttribute('data-sp-mic') || b.hasAttribute('data-sp-rec')) return;
    pendingSnap = snap();
  }, true);
  host.addEventListener('click', () => {
    const before = pendingSnap; pendingSnap = null; if (!before) return;
    setTimeout(() => {
      if (sig(snap()) === sig(before)) return;
      undoStack.push(before); if (undoStack.length > 30) undoStack.shift();
      const u = host.querySelector('[data-sp-undo]');
      if (u) { u.disabled = false; u.style.cssText = 'background:#fff7ed;border-color:#fdba74;color:#9a3412'; u.textContent = `↶ Geri al (${undoStack.length})`; }
    }, 40);
  });

  // ---------- Sessiyanın yadda saxlanması: proqramdan çıxıb girəndə məşq qaldığı yerdən davam edir ----------
  const CUR_KEY = 'qda_speak_cur_v1';
  let restored = false;
  function saveCur() {
    if (!restored) return;
    lsSet(CUR_KEY, {
      lang: P.lang, src: P.src, rev: revCur?.text || '', qa: qaCur?.text || '', qaShow, chunk: chunkOpen,
      minWords, mw: [...mwTr].filter(e => e[1]).slice(-40),
      st: { n: stN, open: stOpen },
      b: bCur ? { t: bCur.text, pool: bPool, picked: bPicked, done: bDone, hint: bHint, counted: bCounted, res: bRes } : null
    });
  }
  function restoreCur() {
    if (restored) return; restored = true;
    const c = lsGet(CUR_KEY, null);
    if (!c || c.lang !== P.lang || c.src !== P.src) return;
    const list = sentences();
    const find = (t) => t && list.find(x => x.text === t);
    revCur = find(c.rev) || null;
    qaCur = find(c.qa) || null; qaShow = !!c.qaShow;
    chunkOpen = c.chunk || '';
    if (c.st) { stN = c.st.n || 2; stOpen = c.st.open || ''; }
    if (Array.isArray(c.minWords)) minWords = c.minWords;
    (c.mw || []).forEach(e => mwTr.set(e[0], e[1]));
    const b = c.b && find(c.b.t);
    if (b && Array.isArray(c.b.pool)) { bCur = b; bPool = c.b.pool; bPicked = c.b.picked || []; bDone = c.b.done || false; bHint = !!c.b.hint; bCounted = !!c.b.counted; bRes = c.b.res || ''; }
  }
  host.addEventListener('click', () => setTimeout(saveCur, 60)); // hər toxunuşdan sonra vəziyyəti saxla

  function render() {
    restoreCur();
    shell();
    if (P.mode === 'qa') renderQa();
    else if (P.mode === 'chunk') renderChunk();
    else if (P.mode === 'min') renderMin();
    else if (P.mode === 'build') renderBuild();
    else if (P.mode === 'start') renderStart();
    else renderRev();
    saveCur();
  }
  const origSwitch = window.switchTab;
  if (typeof origSwitch === 'function') {
    window.switchTab = switchTab = function (tab) {
      if (tab !== 'speak') { stopListen(); if (minRunning) stopMinute(); }
      const r = origSwitch.apply(this, arguments);
      if (tab === 'speak') { try { render(); } catch (e) { console.error(e); } }
      return r;
    };
  }
  window.qdaSpeak = { render, compare };
})();
