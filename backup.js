// QDA Studio — Tam ehtiyat nüsxə (ZIP, bölmələrə ayrılmış qovluqlar) və bərpa
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const toast = (m) => { try { showToast(m); } catch (e) {} };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const VER = 1;
  const MAGIC = 'qda-studio-backup';

  // ---------- JSZip (formats.js-dəki kimi, tənbəl yükləmə) ----------
  let zipP = null;
  function loadZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    if (zipP) return zipP;
    const one = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = () => window.JSZip ? res(window.JSZip) : rej(new Error('JSZip')); s.onerror = () => rej(new Error('JSZip yüklənmədi')); document.head.appendChild(s); });
    zipP = one('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js').catch(() => one('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js')).catch(e => { zipP = null; throw e; });
    return zipP;
  }

  // ---------- IndexedDB köməkçiləri ----------
  function openDb(name) {
    // Mövcud olmayan bazanı yaratmamaq üçün: yaranma anında ləğv et
    return new Promise((res) => { try { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = (e) => { e.preventDefault && e.preventDefault(); res(null); }; r.onupgradeneeded = () => { try { r.transaction.abort(); } catch (e) {} }; } catch (e) { res(null); } });
  }
  async function readAll(dbName, store) {
    const db = await openDb(dbName); if (!db || !db.objectStoreNames.contains(store)) return [];
    return new Promise((res) => {
      const out = [];
      try {
        const rq = db.transaction(store, 'readonly').objectStore(store).openCursor();
        rq.onsuccess = () => { const c = rq.result; if (c) { out.push([c.key, c.value]); c.continue(); } else res(out); };
        rq.onerror = () => res(out);
      } catch (e) { res(out); }
    });
  }
  async function writeAll(dbName, store, rows) {
    const db = await openDb(dbName); if (!db || !db.objectStoreNames.contains(store)) return false;
    return new Promise((res) => {
      try {
        const tx = db.transaction(store, 'readwrite'); const st = tx.objectStore(store);
        rows.forEach(([k, v]) => st.put(v, k));
        tx.oncomplete = () => res(true); tx.onerror = () => res(false);
      } catch (e) { res(false); }
    });
  }

  // ---------- Oxunaqlı fayllar üçün köməkçilər ----------
  const safe = (s) => String(s || 'fayl').replace(/[\\/:*?"<>|\n\r\t]+/g, '_').replace(/\s+/g, ' ').trim().slice(0, 80) || 'fayl';
  const csvCell = (v) => { const s = String(v == null ? '' : v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = (rows) => '\uFEFF' + rows.map(r => r.map(csvCell).join(';')).join('\r\n');
  const lsJson = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const ts = (sec) => { sec = Math.max(0, +sec || 0); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = Math.floor(sec % 60), ms = Math.round((sec % 1) * 1000); const p = (n, l = 2) => String(n).padStart(l, '0'); return `${p(h)}:${p(m)}:${p(s)},${p(ms, 3)}`; };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  function progress(msg) { const el = document.querySelector('#qdaSheet [data-bk-status]'); if (el) el.innerHTML = msg; }

  // ---------- Ehtiyat nüsxə yarat ----------
  async function makeBackup() {
    if (typeof state === 'undefined') return;
    progress('⏳ Hazırlanır...');
    let JSZip;
    try { JSZip = await loadZip(); } catch (e) { progress('❌ ZIP kitabxanası yüklənmədi (ilk dəfə internet lazımdır)'); return; }
    const zip = new JSZip();
    const counts = {};

    // 1) Sənədlər
    const docs = state.docs || [];
    const fDocs = zip.folder('1_Sənədlər');
    const used = new Set(); const uniq = (n) => { let x = n, i = 2; while (used.has(x.toLowerCase())) x = n + ' (' + (i++) + ')'; used.add(x.toLowerCase()); return x; };
    docs.forEach(d => fDocs.file(uniq(safe(d.name.replace(/\.[^.]+$/, ''))) + '.txt', (d.pages || []).map(p => `--- Səhifə ${p.page} ---\n${p.text || ''}`).join('\n\n')));
    progress('⏳ Orijinal fayllar oxunur...');
    const blobs = await readAll('qda_studio_db_v1', 'fileBlobs');
    const fOrig = fDocs.folder('orijinal_fayllar');
    const origPath = new Map(); used.clear();
    blobs.forEach(([id, v]) => { if (v && v.buffer) { const n = uniq(safe(v.name || id)); fOrig.file(n, v.buffer); origPath.set(id, '1_Sənədlər/orijinal_fayllar/' + n); } });
    counts.docs = docs.length; counts.orig = blobs.length;

    // 2) Dəftər
    const vocab = state.vocab || [];
    zip.folder('2_Dəftər').file('defter_sozler.csv', csv([['Söz', 'Tərcümə', 'Nümunə cümlə', 'Tezlik'], ...vocab.map(v => [v.word, v.translation, v.example, v.freq])]));
    counts.vocab = vocab.length;

    // 3) Bilirəm / Bilmirəm
    const known = lsJson('qda_known_words_v1', []), unknown = lsJson('qda_unknown_v1', []);
    const fK = zip.folder('3_Bilirəm_Bilmirəm');
    fK.file('bilirem.txt', (Array.isArray(known) ? known : []).join('\n'));
    fK.file('bilmirem.txt', (Array.isArray(unknown) ? unknown : Object.keys(unknown || {})).map(x => typeof x === 'string' ? x : (x.t || x.text || JSON.stringify(x))).join('\n'));
    counts.known = Array.isArray(known) ? known.length : 0;

    // 4) Video və altyazılar
    const vids = lsJson('qda_videos_v1', []);
    const fV = zip.folder('4_Video_altyazılar');
    used.clear();
    (Array.isArray(vids) ? vids : []).forEach(v => {
      if (!v.cues || !v.cues.length) return;
      fV.file(uniq(safe(v.title || v.fileName || v.id)) + '.srt', v.cues.map((c, i) => `${i + 1}\n${ts(c.s)} --> ${ts(c.e)}\n${c.t}\n`).join('\n'));
    });
    fV.file('video_siyahisi.csv', csv([['Ad', 'Növ', 'Link / fayl', 'Cümlə sayı'], ...(Array.isArray(vids) ? vids : []).map(v => [v.title, v.type, v.url || v.ytId || v.fileName || '', (v.cues || []).length])]));
    counts.vids = Array.isArray(vids) ? vids.length : 0;

    // 5) Analiz, plan, gündəlik hədəf
    const fA = zip.folder('5_Analiz_Plan_Hədəf');
    fA.file('kodlar_ve_seqmentler.json', JSON.stringify({ codes: state.codes || [], segments: state.segments || [] }, null, 1));
    fA.file('plan.json', JSON.stringify(lsJson('qda_plan_v1', {}), null, 1));
    fA.file('gundelik_hedef.json', JSON.stringify(lsJson('qda_daily_v1', {}), null, 1));

    // 6) Danışıq nəticələri
    const sp = lsJson('qda_speak_v1', {});
    const fS = zip.folder('6_Danışıq');
    fS.file('neticeler.csv', csv([['Cümlə / ifadə', 'Cəhd sayı', 'Ən yaxşı nəticə %'], ...Object.entries(sp.scores || {}).map(([t, s]) => [t.replace(/^⧉/, ''), s.n, s.best])]));
    fS.file('1_deqiqe_tarixce.csv', csv([['Tarix', 'Söz sayı', 'Dəqiqədə söz'], ...(sp.minute || []).map(m => [m.d, m.n, m.wpm])]));
    fS.file('cumle_qur_hesab.json', JSON.stringify(sp.build || {}, null, 1));

    // 7) Tərcümə yaddaşı
    progress('⏳ Tərcümə yaddaşı oxunur...');
    const tr = await readAll('qda_tr_v1', 'tr');
    const trRows = tr.filter(([k]) => !String(k).startsWith('wk|')).map(([k, v]) => { const s = String(k); const i = s.indexOf('|', s.indexOf('|') + 1); return [s.slice(0, i), s.slice(i + 1), v && v.v]; });
    zip.folder('7_Tərcümə_yaddaşı').file('tercumeler.csv', csv([['Dil cütü', 'Mətn', 'Tərcümə'], ...trRows]));
    counts.tr = trRows.length;

    // 8) Bərpa üçün tam məlumat (proqram bunu oxuyur)
    const ls = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^qda_/.test(k) && k !== 'qda_studio_state_v3' && k !== 'qda_tr_cache_v1') ls[k] = localStorage.getItem(k); }
    const blobMeta = blobs.filter(([id]) => origPath.has(id)).map(([id, v]) => ({ id, name: v.name, type: v.type, size: v.size, path: origPath.get(id) }));
    const fR = zip.folder('8_Bərpa_üçün (dəyişməyin)');
    fR.file('data.json', JSON.stringify({ magic: MAGIC, ver: VER, date: new Date().toISOString(), state: buildSerializableState(), ls, blobs: blobMeta, tr: tr.map(([k, v]) => [k, v]) }));

    zip.file('0_OXU_MƏNİ.txt', [
      'QDA Studio — tam ehtiyat nüsxə',
      'Tarix: ' + new Date().toLocaleString(),
      '',
      'Qovluqlar:',
      `1_Sənədlər — ${counts.docs} sənədin mətni (.txt) və orijinal_fayllar (${counts.orig} fayl: PDF, Word...)`,
      `2_Dəftər — ${counts.vocab} söz (Excel-də açılır)`,
      `3_Bilirəm_Bilmirəm — bildiyiniz (${counts.known}) və bilmədiyiniz sözlər`,
      `4_Video_altyazılar — ${counts.vids} video, altyazılar .srt faylı kimi`,
      '5_Analiz_Plan_Hədəf — kodlar, plan və gündəlik hədəf',
      '6_Danışıq — danışıq məşqlərinin nəticələri',
      `7_Tərcümə_yaddaşı — ${counts.tr} saxlanmış tərcümə`,
      '8_Bərpa_üçün — proqramın özü bu qovluqdan bərpa edir, dəyişməyin.',
      '',
      'Bərpa: proqramda ⚙️ Ayarlar → "♻️ Ehtiyat nüsxədən bərpa et" → bu ZIP faylını seçin.'
    ].join('\r\n'));

    progress('⏳ ZIP sıxılır...');
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }, (m) => progress(`⏳ ZIP sıxılır... ${Math.round(m.percent)}%`));
    const name = `QDA_ehtiyat_${today()}.zip`;
    const mb = (blob.size / 1048576).toFixed(1);
    let shared = false;
    try {
      const file = new File([blob], name, { type: 'application/zip' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        progress(`✅ Hazırdır (${mb} MB). Açılan pəncərədə <b>"Fayllarda saxla"</b> seçin.`);
        await navigator.share({ files: [file], title: name });
        shared = true;
      }
    } catch (e) { if (e && e.name === 'AbortError') { progress(`Paylaşma ləğv edildi. Yenidən cəhd edin və ya aşağıdakı linkdən yükləyin.`); } }
    if (!shared) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
    localStorage.setItem('qda_last_backup_v1', String(Date.now())); document.getElementById('backupBanner')?.remove();
    toast(`✅ Ehtiyat nüsxə hazırdır (${mb} MB)`);
    progress(`✅ Ehtiyat nüsxə hazırdır: <b>${esc(name)}</b> (${mb} MB) — ${counts.docs} sənəd, ${counts.vocab} söz, ${counts.vids} video, ${counts.tr} tərcümə.`);
    paintLast();
  }

  // ---------- Bərpa ----------
  async function restore(file) {
    progress('⏳ Fayl oxunur...');
    let data = null, zip = null;
    try {
      if (/\.json$/i.test(file.name)) data = JSON.parse(await file.text());
      else {
        const JSZip = await loadZip();
        zip = await JSZip.loadAsync(await file.arrayBuffer());
        const f = Object.values(zip.files).find(x => /8_B.*\/data\.json$/.test(x.name) || /(^|\/)data\.json$/.test(x.name));
        if (f) data = JSON.parse(await f.async('string'));
      }
    } catch (e) { progress('❌ Fayl oxunmadı: ' + esc(e.message || e)); return; }
    if (data && data.app === 'QDA Studio' && Array.isArray(data.docs)) { // köhnə JSON yedək formatı
      const ls = {};
      if (Array.isArray(data.known)) ls.qda_known_words_v1 = JSON.stringify(data.known);
      if (data.knownLang) ls.qda_known_lang_v1 = JSON.stringify(data.knownLang);
      data = { magic: MAGIC, ver: 0, date: data.exportedAt || new Date().toISOString(), state: { docs: data.docs, codes: data.codes || [], segments: data.segments || [], vocab: data.vocab || [], activeDocId: data.docs[0]?.id }, ls, blobs: [], tr: [] };
    }
    if (!data || data.magic !== MAGIC) { progress('❌ Bu QDA Studio ehtiyat nüsxəsi deyil.'); return; }
    const st = data.state || {};
    const msg = `Ehtiyat nüsxə: ${new Date(data.date).toLocaleString()}\n${(st.docs || []).length} sənəd, ${(st.vocab || []).length} söz, ${(data.tr || []).length} tərcümə.\n\nİndiki məlumatlar bununla ƏVƏZ olunacaq. Davam edilsin?`;
    if (!confirm(msg)) { progress('Bərpa ləğv edildi.'); return; }
    progress('⏳ Bərpa olunur...');
    // localStorage
    Object.entries(data.ls || {}).forEach(([k, v]) => { try { localStorage.setItem(k, v); } catch (e) {} });
    // Bildiklərim siyahısı yaddaşda (açıq proqramda) da əvəz olunsun
    try {
      if (data.ls && data.ls.qda_known_words_v1 && window.qdaKnownWords && window.qdaKnown) {
        window.qdaKnownWords.get().forEach(w => window.qdaKnown.del(w));
        window.qdaKnownWords.merge(JSON.parse(data.ls.qda_known_words_v1), JSON.parse(data.ls.qda_known_lang_v1 || '{}'));
      }
    } catch (e) {}
    // əsas vəziyyət (sənədlər, dəftər, kodlar)
    try { localStorage.removeItem('qda_studio_state_v3'); } catch (e) {}
    try { if (typeof applyParsedState === 'function') applyParsedState(st); } catch (e) {}
    const okState = await writeAll('qda_studio_db_v1', 'stateStore', [['main_state', st]]);
    try { const s = JSON.stringify(st); if (s.length < 3500000) localStorage.setItem('qda_studio_state_v3', s); } catch (e) {}
    // orijinal fayllar
    if (zip && Array.isArray(data.blobs) && data.blobs.length) {
      const rows = [];
      for (const b of data.blobs) {
        const f = zip.file(b.path);
        if (f) rows.push([b.id, { name: b.name, type: b.type, size: b.size, buffer: await f.async('arraybuffer') }]);
      }
      await writeAll('qda_studio_db_v1', 'fileBlobs', rows);
    }
    // tərcümə yaddaşı
    if (Array.isArray(data.tr) && data.tr.length) {
      try { await window.qdaTrCache?.count(); } catch (e) {} // tərcümə bazası yoxdursa — yaradılsın
      progress(`⏳ ${data.tr.length} tərcümə bərpa olunur...`);
      for (let i = 0; i < data.tr.length; i += 5000) await writeAll('qda_tr_v1', 'tr', data.tr.slice(i, i + 5000));
    }
    progress(okState ? '✅ Bərpa olundu. Proqram yenidən açılır...' : '⚠️ Qismən bərpa olundu. Proqram yenidən açılır...');
    // Digər bölmələr bağlanarkən köhnə (yaddaşdakı) dəyərləri yazmasın deyə — sonda yenidən yaz
    const reapply = () => Object.entries(data.ls || {}).forEach(([k, v]) => { try { localStorage.setItem(k, v); } catch (e) {} });
    window.addEventListener('pagehide', reapply);
    window.addEventListener('beforeunload', reapply);
    setTimeout(() => { reapply(); location.reload(); }, 1200);
  }

  // ---------- Ayarlar pəncərəsində bölmə ----------
  function lastText() {
    const t = +localStorage.getItem('qda_last_backup_v1') || 0;
    if (!t) return '<span style="color:#b45309">Hələ ehtiyat nüsxə götürülməyib.</span>';
    const days = Math.floor((Date.now() - t) / 86400000);
    return `Son ehtiyat nüsxə: <b>${days === 0 ? 'bu gün' : days + ' gün əvvəl'}</b>${days >= 7 ? ' <span style="color:#b45309">— yenisini götürmək vaxtıdır</span>' : ''}`;
  }
  function paintLast() { const el = document.querySelector('#qdaSheet [data-bk-last]'); if (el) el.innerHTML = lastText(); }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#qdaSettingsBtn')) return;
    setTimeout(() => {
      const body = $('qdaSheetBody'); if (!body || body.querySelector('[data-bk-make]')) return;
      body.insertAdjacentHTML('beforeend', `<div class="mt-3 p-3 rounded-xl" style="border:1px solid #bae6fd;background:#f0f9ff">
        <b class="text-sm text-slate-900">💾 Ehtiyat nüsxə</b>
        <p class="text-[11px] text-slate-600 mt-0.5">Bütün məlumatlar bir ZIP faylında, bölmələrə ayrılmış qovluqlarla: Sənədlər, Dəftər, Bilirəm, Video, Analiz, Danışıq, Tərcümə yaddaşı. iCloud Drive-da saxlayın.</p>
        <p data-bk-last class="text-[11px] mt-1">${lastText()}</p>
        <div class="flex flex-wrap gap-1.5 mt-2">
          <button type="button" data-bk-make class="text-[12px] font-bold px-3 py-2 rounded-lg" style="background:#0284c7;color:#fff">💾 Ehtiyat nüsxə yarat</button>
          <label class="text-[12px] font-bold px-3 py-2 rounded-lg cursor-pointer" style="background:#fff;border:1px solid #7dd3fc;color:#075985">♻️ Ehtiyat nüsxədən bərpa et<input data-bk-file type="file" accept=".zip,.json,application/zip,application/json" class="hidden"></label>
        </div>
        <div data-bk-status class="text-[11.5px] mt-2 text-slate-700"></div></div>`);
      let busy = false;
      body.querySelector('[data-bk-make]').onclick = async () => { if (busy) return; busy = true; try { await makeBackup(); } catch (er) { progress('❌ Xəta: ' + esc(er.message || er)); } busy = false; };
      body.querySelector('[data-bk-file]').onchange = async (ev) => { const f = ev.target.files?.[0]; ev.target.value = ''; if (f) { try { await restore(f); } catch (er) { progress('❌ Xəta: ' + esc(er.message || er)); } } };
    }, 60);
  });

  // Köhnə "Yedək götür" düymələri də artıq tam ZIP ehtiyat nüsxəsi yaradır
  const full = async () => { try { await makeBackup(); } catch (e) { toast('❌ Ehtiyat nüsxə alınmadı: ' + (e.message || e)); } };
  full.make = makeBackup; full.restore = restore;
  window.qdaBackup = full;
})();
