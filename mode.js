// QDA Studio — Dil öyrənmə rejimi: tədqiqat (kodlaşdırma) hissələrini gizlədir, Analiz kartlarını yığılan edir
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const KEY = 'qda_lang_mode';
  const isOn = () => localStorage.getItem(KEY) !== '0';
  const toast = (m) => { try { showToast(m); } catch (e) {} };

  document.head.insertAdjacentHTML('beforeend', `<style>
    body.lm .lm-x, body.lm [data-tab="graph"], body.lm [data-tab="compare"], body.lm #tab-graph, body.lm #tab-compare { display: none !important; }
    body.lm #mobileBottomNav { grid-template-columns: repeat(6, minmax(0, 1fr)) !important; }
    @media (min-width: 1024px) { body.lm #docReaderCard { grid-column: span 9 / span 9; } }
    .lv-colhead { display:flex; width:100%; align-items:center; justify-content:space-between; gap:8px; text-align:left; font-size:14px; font-weight:700; color:#0f172a; }
    .lv-colhead .chev { font-size:12px; color:#64748b; transition:transform .15s; }
    .lv-colcard:not(.lv-closed) > .lv-colhead { margin-bottom:8px; }
    .lv-colcard:not(.lv-closed) > .lv-colhead .chev { transform:rotate(90deg); }
    .lv-closed > :not(.lv-colhead) { display:none !important; }
    .lv-colcard .lv-otitle, .lv-colcard [data-lv-daily] h3 { display:none !important; }
  </style>`);

  // ---- Gizlədilən tədqiqat hissələri ----
  function mark() {
    const pick = [
      $('statDocs')?.closest('.grid'),            // 4 statistika kartı
      $('addCodeForm')?.closest('aside'),        // Kod sistemi, Avto-kod, Kodlanmış sitatlar
      $('toggleDocMemoBtn'), $('docMemoPanel'),  // Memo
      $('quickCodeBtns')?.parentElement,         // seçilmiş mətnə kod vur
      $('restoreSampleBtn'), $('exportCsvBtn'), $('applyAllTopicsAsCodesBtn'),
      $('codeChart')?.closest('.rounded-xl'), $('matrixTable')?.closest('.rounded-xl'), $('cooccurTable')?.closest('.rounded-xl')
    ];
    pick.forEach(el => el && el.classList.add('lm-x'));
  }
  const SUB_ORIG = 'PDF kodlaşdırma, əlaqələndirmə və analiz';
  function removeSamples() {
    if (typeof state === 'undefined' || !Array.isArray(state.docs)) return;
    const ids = state.docs.filter(d => /\(nümunə\)/i.test(d.name || '')).map(d => d.id);
    if (!ids.length) return;
    state.docs = state.docs.filter(d => !ids.includes(d.id));
    state.segments = (state.segments || []).filter(s => !ids.includes(s.docId));
    if (ids.includes(state.activeDocId)) state.activeDocId = state.docs[0]?.id || null;
    try { saveState(); } catch (e) {}
    try { renderAll(); } catch (e) {}
  }
  function apply() {
    const on = isOn();
    document.body.classList.toggle('lm', on);
    const sub = document.querySelector('header h1 + p');
    if (sub) sub.textContent = on ? 'Dil öyrənmə: sənəd, video və sözlər' : SUB_ORIG;
    if (on) {
      removeSamples();
      if (typeof state !== 'undefined' && (state.activeTab === 'graph' || state.activeTab === 'compare')) { try { switchTab('workspace'); } catch (e) {} }
    }
  }

  // ---- Ayarlar ----
  function openSettings() {
    const on = isOn();
    window.qdaSheet?.open(`<p class="text-base font-bold text-slate-900 mb-2">⚙️ Ayarlar</p>
      <label class="flex items-start gap-3 p-3 rounded-xl border border-indigo-200 bg-indigo-50">
        <input type="checkbox" data-lm-toggle ${on ? 'checked' : ''} class="mt-1 w-5 h-5 rounded text-indigo-600">
        <span><b class="text-sm text-slate-900">Dil öyrənmə rejimi</b><br>
        <span class="text-[11.5px] text-slate-600">Açıq olanda Şəbəkə, Müqayisə, kod sistemi, kodlanmış sitatlar, Memo, statistika kartları və nümunə sənədlər gizlənir. Söndürsəniz hamısı geri qayıdır (məlumat silinmir).</span></span>
      </label>
      <p class="text-[10.5px] text-slate-400 mt-2">Qeyd: nümunə sənədlər rejim açıq olanda silinir; lazım olsa rejimi söndürüb "Nümunə" düyməsi ilə geri yükləyə bilərsiniz.</p>`);
    const cb = document.querySelector('#qdaSheet [data-lm-toggle]');
    if (cb) cb.onchange = () => { localStorage.setItem(KEY, cb.checked ? '1' : '0'); apply(); collapseAll(); toast(cb.checked ? 'Dil öyrənmə rejimi açıldı' : 'Tam rejim: bütün bölmələr göründü'); };
  }
  function addSettingsBtn() {
    if ($('qdaSettingsBtn')) return;
    const ref = document.querySelector('header h1')?.parentElement;
    if (!ref) return;
    ref.insertAdjacentHTML('afterend', `<button id="qdaSettingsBtn" type="button" class="ml-1 w-9 h-9 shrink-0 rounded-xl border border-slate-200 bg-white text-base" title="Ayarlar">⚙️</button>`);
    $('qdaSettingsBtn').onclick = openSettings;
  }

  // ---- Analiz kartları: yığılan ----
  const OPEN_KEY = 'qda_open_cards';
  const DEFAULT_OPEN = ['dailyCardA', 'wordExplainCard'];
  let openSet = null;
  try { const a = JSON.parse(localStorage.getItem(OPEN_KEY) || 'null'); if (Array.isArray(a)) openSet = new Set(a); } catch (e) {}
  const keyOf = (card, title) => card.id || title.slice(0, 40);
  const isOpen = (k) => openSet ? openSet.has(k) : DEFAULT_OPEN.includes(k);
  function setOpen(k, v) {
    if (!openSet) openSet = new Set(DEFAULT_OPEN);
    v ? openSet.add(k) : openSet.delete(k);
    localStorage.setItem(OPEN_KEY, JSON.stringify([...openSet]));
  }
  function cardsOf(host) {
    const out = [];
    [...host.children].forEach(ch => {
      if (ch.matches('.grid') && !ch.matches('.rounded-xl')) [...ch.children].forEach(x => x.matches('.rounded-xl') && out.push(x));
      else if (ch.matches('.rounded-xl')) out.push(ch);
    });
    return out;
  }
  function collapseAll() {
    const host = $('tab-analysis');
    if (!host) return;
    cardsOf(host).forEach(card => {
      if (card.querySelector(':scope > .lv-colhead')) return;
      const h = card.querySelector('h2, h3');
      if (!h) return;
      const title = h.textContent.trim().replace(/\s+/g, ' ');
      const k = keyOf(card, title);
      h.classList.add('lv-otitle');
      card.classList.add('lv-colcard');
      card.classList.toggle('lv-closed', !isOpen(k));
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'lv-colhead';
      btn.innerHTML = `<span>${title.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span><span class="chev">▶</span>`;
      btn.onclick = () => {
        const closed = card.classList.toggle('lv-closed');
        setOpen(k, !closed);
        if (!closed) window.dispatchEvent(new Event('resize'));
      };
      card.prepend(btn);
    });
  }
  let cq = false;
  const queue = () => { if (cq) return; cq = true; requestAnimationFrame(() => { cq = false; collapseAll(); }); };
  const ah = $('tab-analysis');
  if (ah) new MutationObserver(queue).observe(ah, { childList: true });

  const origSwitch = window.switchTab;
  if (typeof origSwitch === 'function') {
    window.switchTab = switchTab = function (tab) {
      if (isOn() && (tab === 'graph' || tab === 'compare')) tab = 'workspace';
      const r = origSwitch.call(this, tab);
      try { if (tab === 'analysis') collapseAll(); } catch (e) {}
      return r;
    };
  }
  const origAnalysis = window.renderAnalysis;
  if (typeof origAnalysis === 'function') {
    window.renderAnalysis = renderAnalysis = function () { const r = origAnalysis.apply(this, arguments); try { collapseAll(); } catch (e) {} return r; };
  }

  mark();
  addSettingsBtn();
  apply();
  collapseAll();
  window.qdaMode = { isOn, apply, openSettings };
})();
