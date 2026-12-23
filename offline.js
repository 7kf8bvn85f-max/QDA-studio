// QDA Studio — Oflayn rejim: 📥 sənədi oflayn hazırla, 📴 indikator, internet qayıdanda növbədəki tərcümələr
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const toast = (m) => { try { showToast(m); } catch (e) {} };
  const Q_KEY = 'qda_offline_queue_v1';
  const PREP_KEY = 'qda_offline_prep_v1';
  const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const online = () => navigator.onLine !== false;
  const cache = () => window.qdaTrCache;
  const inner = window.fetchTranslation;
  if (typeof inner !== 'function' || !cache()) return;

  // ---------- 4. Növbə: oflayn olanda toxunulan mətnlər ----------
  let queue = lsGet(Q_KEY, []);
  const saveQ = () => lsSet(Q_KEY, queue.slice(-500));
  function enqueue(text, pair) {
    if (!text || text.length > 600) return;
    if (queue.some(q => q[0] === text && q[1] === pair)) return;
    queue.push([text, pair]); saveQ(); paint();
  }
  let offWarn = 0;
  window.fetchTranslation = fetchTranslation = async function (text, langPair) {
    const clean = String(text || '').trim();
    if (!clean) return '';
    if (!online()) {
      const c = clean.length <= 2000 ? await cache().get((langPair || '') + '|' + clean) : '';
      if (c) return c;
      enqueue(clean, langPair || '');
      if (Date.now() - offWarn > 30000) { offWarn = Date.now(); toast('📴 İnternet yoxdur — internet qayıdanda avtomatik tərcümə olunacaq'); }
      return '';
    }
    return inner.apply(this, arguments);
  };

  // ---------- Fon işçisi: bir-bir, yavaş, interfeysi yükləmədən ----------
  let job = null; // { kind:'queue'|'prep', items:[[text,pair]], i, done, fail, docId }
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 60));
  let gen = 0;
  const run = () => { const g = ++gen; idle(() => step(g)); };
  async function step(g) {
    if (!job || g !== gen) return;
    if (!online()) { paint(); return; } // internet qayıdanda davam edəcək
    if (document.hidden) { setTimeout(() => step(g), 2000); return; }
    if (job.i >= job.items.length) return finish();
    const [t, pair] = job.items[job.i];
    const key = pair + '|' + t;
    let ok = !!(await cache().get(key));
    if (!ok) {
      const r = await inner(t, pair);
      ok = !!r;
      if (!ok) job.fail++; else job.fail = 0;
    }
    if (!job || g !== gen) return;
    job.i++;
    if (ok) { job.done++; note = ''; }
    if (job.kind === 'prep') savePrep();
    paint();
    if (job.fail >= 6) { // limit bitib və ya xidmət cavab vermir — dayan, sonra davam et
      const k = job.kind; job.i -= 6; job.fail = 0; paint('⏸ Limit/xidmət — 15 dəq sonra davam');
      toast(k === 'prep' ? '⏸ Oflayn hazırlıq dayandı (tərcümə limiti). 15 dəqiqə sonra özü davam edəcək' : '⏸ Növbə dayandı — sonra davam edəcək');
      setTimeout(() => { if (g === gen) idle(() => step(g)); }, 15 * 60000);
      return;
    }
    setTimeout(() => idle(() => step(g)), ok ? 120 : 800);
  }
  function finish() {
    const j = job; job = null;
    if (j.kind === 'queue') { queue = queue.filter(q => !j.items.some(x => x[0] === q[0] && x[1] === q[1])); saveQ(); if (j.done) toast(`✅ İnternet qayıtdı — ${j.done} gözləyən tərcümə hazırlandı`); }
    else { savePrep(j); toast(`📥 Oflayn hazırdır: ${j.done}/${j.items.length} söz yaddaşa yazıldı`); }
    paint();
    if (j.kind === 'prep' && queue.length) startQueue();
  }
  function startQueue() {
    if (job || !queue.length || !online()) return;
    job = { kind: 'queue', items: queue.slice(), i: 0, done: 0, fail: 0 };
    paint(); run();
  }

  // ---------- 1. Sənədi oflayn hazırla ----------
  const pairNow = () => $('translateLangPair')?.value || 'de|az';
  function docWords(doc) {
    const cnt = new Map();
    (doc.pages || []).forEach(p => (String(p.text || '').match(/\p{L}{2,}/gu) || []).forEach(w => cnt.set(w, (cnt.get(w) || 0) + 1)));
    // Ən çox işlənən sözlər əvvəl (faydası ən böyük olanlar)
    return [...cnt.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]).slice(0, 8000);
  }
  let prepState = lsGet(PREP_KEY, {}); // docId -> {pair, total, done, i}
  function savePrep(j) {
    j = j || job; if (!j || j.kind !== 'prep') return;
    prepState[j.docId] = { pair: j.pair, total: j.items.length, done: j.done, i: j.i, end: j === job ? 0 : 1 };
    lsSet(PREP_KEY, prepState);
  }
  function startPrep() {
    if (typeof state === 'undefined') return;
    const doc = state.docs.find(d => d.id === state.activeDocId);
    if (!doc) { toast('Əvvəl sənəd açın'); return; }
    if (job && job.kind === 'prep') { // ikinci toxunuş — dayandır
      savePrep(); job = null; gen++; paint(); toast('⏹ Oflayn hazırlıq dayandırıldı (irəliləyiş yadda qaldı)'); return;
    }
    if (!online()) { toast('📴 Hazırlıq üçün internet lazımdır'); return; }
    const pair = pairNow();
    const words = docWords(doc);
    if (!words.length) { toast('Sənəddə söz tapılmadı'); return; }
    const prev = prepState[doc.id];
    const start = prev && prev.pair === pair && !prev.end ? Math.min(prev.i || 0, words.length) : 0;
    if (job) { job = null; } // növbəni saxla, sonra davam edər
    job = { kind: 'prep', docId: doc.id, pair, items: words.map(w => [w, pair]), i: start, done: prev && prev.pair === pair && !prev.end ? prev.done || 0 : 0, fail: 0 };
    toast(`📥 ${words.length} söz oflayn üçün hazırlanır (${pair.replace('|', ' → ').toUpperCase()}). Proqramdan istifadəyə davam edə bilərsiniz`);
    paint(); run();
  }

  // ---------- 2. İndikator və düymə ----------
  const css = document.createElement('style');
  css.textContent = `#qdaOffPill{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 4px);z-index:60;font:700 11px/1 system-ui;padding:6px 10px;border-radius:999px;box-shadow:0 4px 12px rgba(0,0,0,.18);display:none;white-space:nowrap}
  #qdaOffPill.off{display:block;background:#0f172a;color:#fff}
  #qdaOffPill.busy{display:block;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe}`;
  document.head.appendChild(css);
  const pill = document.createElement('div'); pill.id = 'qdaOffPill'; document.body.appendChild(pill);
  pill.onclick = () => { if (job && job.kind === 'prep') startPrep(); };
  let note = '';
  function paint(msg) {
    if (msg !== undefined) note = msg;
    const off = !online();
    pill.className = off ? 'off' : (job ? 'busy' : '');
    if (off) pill.textContent = '📴 Oflayn' + (queue.length ? ` · ${queue.length} gözləyir` : '') + (job ? ' · hazırlıq dayanıb' : '');
    else if (job) pill.textContent = job.kind === 'prep' ? `📥 Oflayn hazırlıq ${Math.floor(job.i / job.items.length * 100)}% ${note ? '· ' + note : '· dayandırmaq üçün toxun'}` : `🔄 Gözləyən tərcümələr ${job.i}/${job.items.length}`;
    const b = $('docOfflineBtn');
    if (b) {
      const d = typeof state !== 'undefined' ? state.activeDocId : '';
      const ps = prepState[d];
      b.textContent = job && job.kind === 'prep' && job.docId === d ? `⏹ ${Math.floor(job.i / job.items.length * 100)}%` : ps && ps.end ? '📥 Oflayn ✓' : ps ? `📥 Oflayn ${Math.floor(ps.i / ps.total * 100)}%` : '📥 Oflayn hazırla';
    }
  }
  function addBtn() {
    const a = $('docFreqBtn') || $('docPlanBtn');
    if (!a || $('docOfflineBtn')) return;
    a.insertAdjacentHTML('afterend', '<button type="button" id="docOfflineBtn" class="px-2 py-1 rounded-lg border border-sky-300 bg-sky-50 text-sky-800 text-[11px] font-bold" title="Sənədin sözlərini əvvəlcədən tərcümə edib yaddaşa yazır — sonra internetsiz işləyir">📥 Oflayn hazırla</button>');
    $('docOfflineBtn').onclick = startPrep;
    paint();
  }
  addBtn(); setTimeout(addBtn, 1200);
  new MutationObserver(() => { if (!$('docOfflineBtn')) addBtn(); }).observe(document.body, { childList: true, subtree: false });
  const origRender = window.renderAll;
  if (typeof origRender === 'function') window.renderAll = renderAll = function () { const r = origRender.apply(this, arguments); setTimeout(() => { addBtn(); paint(); }, 0); return r; };

  window.addEventListener('online', () => { paint(''); toast('🌐 İnternet qayıtdı'); if (job) run(); else setTimeout(startQueue, 1500); });
  window.addEventListener('offline', () => { paint(); toast('📴 İnternet yoxdur — yaddaşdakı tərcümələr işləyir'); });
  paint();
  setTimeout(startQueue, 4000);
  window.qdaOffline = { startPrep, queue: () => queue.slice(), job: () => job };
})();
