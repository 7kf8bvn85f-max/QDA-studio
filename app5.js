    // ===== Export, paylaşma, tablar =====
    function downloadBlob(content, filename, mime) {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    }

    async function exportTextAsFileOrShare(text, filename, title) {
      if (!text) { showToast('Paylaşmaq üçün siyahı boşdur.'); return; }
      try {
        const file = new File([text], filename, { type: 'text/plain;charset=utf-8' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title, files: [file] });
          return;
        }
        downloadBlob(text, filename, 'text/plain;charset=utf-8;');
        showToast(`${filename} faylı endirildi.`);
      } catch (e) {
        if (e?.name !== 'AbortError') shareSingleText(text);
      }
    }

    function exportCSV() {
      if (!state.segments.length) { showToast('İxrac etmək üçün kodlanmış sitat yoxdur'); return; }
      const rows = [['Sənəd', 'Səhifə', 'Kod', 'Sitat', 'Memo', 'Tərcümə']];
      state.segments.forEach(s => {
        rows.push([state.docs.find(d => d.id === s.docId)?.name || '', s.page, state.codes.find(c => c.id === s.codeId)?.name || '', s.text, s.memo || '', s.translation || '']);
      });
      downloadBlob('\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n'), 'qda_analiz_neticesi.csv', 'text/csv;charset=utf-8;');
      showToast('CSV faylı endirildi (Memo və Tərcümə daxil)');
    }

    function exportJSON() {
      const payload = { app: 'QDA Studio', version: 4, exportedAt: new Date().toISOString(), docs: state.docs, codes: state.codes, segments: state.segments, vocab: state.vocab || [] };
      downloadBlob(JSON.stringify(payload, null, 2), 'qda_layihe_yedek.json', 'application/json;charset=utf-8;');
      showToast('Layihə (Söz Dəftəri daxil) JSON kimi saxlanıldı');
    }

    async function importJSON(file) {
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (!Array.isArray(data.docs) || !Array.isArray(data.codes) || !Array.isArray(data.segments)) {
          showToast('Yanlış JSON layihə formatı');
          return;
        }
        pushUndo('JSON layihə yükləndi');
        applyParsedState(data);
        state.segmentFilter = 'all';
        saveState();
        renderAll();
        showToast(`Layihə bərpa olundu (${state.docs.length} sənəd, ${state.segments.length} sitat, ${(state.vocab || []).length} söz)`);
      } catch (err) {
        showToast('JSON faylı oxuna bilmədi');
      }
    }

    function fallbackCopy(text, msg) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); showToast(msg); } catch (e) { showToast('Kopyalamaq mümkün olmadı'); }
      ta.remove();
    }

    function copyToClipboard(text, msg = 'Kopyalandı') {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast(msg)).catch(() => fallbackCopy(text, msg));
      } else {
        fallbackCopy(text, msg);
      }
    }

    function copyTextSafe(text) {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(() => fallbackCopy(text, 'Kopyalandı!'));
      else fallbackCopy(text, 'Kopyalandı!');
    }

    function shareSingleText(text) {
      if (!text) return;
      if (navigator.share) navigator.share({ title: 'QDA Studio', text }).catch(() => copyToClipboard(text, 'Paylaşma üçün kopyalandı'));
      else copyToClipboard(text, 'Paylaşma üçün kopyalandı');
    }

    function getShareItems() {
      const src = document.getElementById('shareSource')?.value || 'segments';
      const pair = document.getElementById('translateLangPair')?.value || 'de|az';
      const cached = (t) => translationCache.get(`${pair}::${String(t).trim().slice(0, 450)}`) || '';
      if (src === 'segments') {
        return state.segments.map(s => ({ orig: s.text, trans: s.translation || cached(s.text), meta: state.codes.find(c => c.id === s.codeId)?.name || '' }));
      }
      if (src === 'activeDoc') {
        const doc = state.docs.find(d => d.id === state.activeDocId);
        if (!doc) return [];
        const items = [];
        doc.pages.forEach(p => splitIntoSentences(p.text).forEach(sent => items.push({ orig: sent, trans: cached(sent), meta: `s. ${p.page}` })));
        return items;
      }
      if (src === 'kwic') {
        return (window.__currentKwicMatches || []).map(m => ({ orig: m.text, trans: cached(m.text), meta: `${m.docName} s.${m.page}` }));
      }
      if (src === 'vocab') {
        return (state.vocab || []).map(v => ({ orig: v.word, trans: v.translation || '', meta: v.example ? `Nümunə: ${v.example}` : `${v.freq || 1}×` }));
      }
      return getFullWordFrequencies().list.filter(item => matchesFreqFilter(item.count)).slice(0, 80)
        .map(item => ({ orig: item.word, trans: cached(item.word), meta: `${item.count}× (${item.pct.toFixed(2)}%)` }));
    }

    function buildShareOutput() {
      const fmt = document.getElementById('shareFormat')?.value || 'shortcuts';
      const incTr = document.getElementById('shareIncludeTrans')?.checked ?? true;
      const items = getShareItems();
      if (!items.length) return '';
      if (fmt === 'shortcuts') return items.map(it => incTr && it.trans ? `${it.orig} — ${it.trans}` : it.orig).join('\n');
      if (fmt === 'anki') {
        return items.map(it => `${it.orig.replace(/[;\n]/g, ' ')};${(incTr ? it.trans : it.meta).replace(/[;\n]/g, ' ')}`).join('\n');
      }
      const rows = [incTr ? ['Orijinal', 'Tərcümə', 'Qeyd/Say'] : ['Orijinal', 'Qeyd/Say']];
      items.forEach(it => rows.push(incTr ? [it.orig, it.trans, it.meta] : [it.orig, it.meta]));
      return '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    }

    function updateSharePreview() {
      document.getElementById('sharePreview').value = buildShareOutput() || '(Paylaşmaq üçün bu bölmədə məlumat yoxdur)';
    }

    function openShareModal(defaultSource) {
      if (defaultSource) document.getElementById('shareSource').value = defaultSource;
      document.getElementById('shareModal').classList.remove('hidden');
      updateSharePreview();
      if (window.lucide) lucide.createIcons();
    }

    function closeShareModal() {
      document.getElementById('shareModal').classList.add('hidden');
    }

    function switchTab(tab) {
      state.activeTab = tab;
      document.querySelectorAll('.tab-btn').forEach(btn => {
        const active = btn.dataset.tab === tab;
        btn.className = active
          ? 'tab-btn whitespace-nowrap px-2.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 bg-white text-brand-700 shadow-sm'
          : 'tab-btn whitespace-nowrap px-2.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 text-slate-600 hover:text-slate-900';
      });
      document.querySelectorAll('.tab-btn-mobile').forEach(btn => {
        const active = btn.dataset.tab === tab;
        btn.className = active
          ? 'tab-btn-mobile flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-semibold text-brand-700 bg-brand-50/70 transition'
          : 'tab-btn-mobile flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-semibold text-slate-500 transition';
      });
      ['workspace', 'graph', 'analysis', 'study', 'compare', 'known', 'video', 'speak'].forEach(t => {
        if (!document.getElementById('tab-' + t)) return;
        document.getElementById('tab-' + t).classList.toggle('hidden', t !== tab);
      });
      if (tab === 'graph') setTimeout(renderGraph, 30);
      if (tab === 'analysis') setTimeout(renderAnalysis, 30);
      if (tab === 'study') setTimeout(() => { renderVocabList(); buildFlashDeck(); }, 30);
      if (tab === 'compare') setTimeout(renderCompare, 30);
    }

    function renderAll() {
      renderStats();
      renderDocList();
      renderDocViewer();
      renderCodeList();
      renderSegments();
      if (state.activeTab === 'graph') renderGraph();
      if (state.activeTab === 'analysis') renderAnalysis();
      if (state.activeTab === 'study') { renderVocabList(); renderFlashCard(); }
      if (state.activeTab === 'compare') renderCompare();
    }

    // ===== Seçim və tərcümə =====
    async function runInlineAutoTranslate(text) {
      const box = document.getElementById('inlineTranslateBox');
      const out = document.getElementById('inlineTranslateText');
      if (!document.getElementById('autoTranslateToggle')?.checked || !text || text.length < 2) {
        box.classList.add('hidden');
        return;
      }
      box.classList.remove('hidden');
      out.textContent = 'Tərcümə edilir...';
      const translated = await fetchTranslation(text, document.getElementById('translateLangPair')?.value || 'de|az');
      out.textContent = translated || 'Tərcümə tapılmadı — "Tərcümə et" düyməsindən baxa bilərsiniz.';
    }

    function updateSelectionBar() {
      const text = window.getSelection()?.toString().trim() || '';
      if (text.length >= 2) {
        lastSelectedText = text;
        document.getElementById('selectionBar').classList.remove('hidden');
        if (document.getElementById('autoTranslateToggle')?.checked) {
          clearTimeout(autoTranslateTimer);
          autoTranslateTimer = setTimeout(() => runInlineAutoTranslate(text), 350);
        }
      }
    }

    async function showGlobalFloat(text, customPair) {
      const clean = String(text || '').trim();
      if (!clean || clean.length < 2) return;
      lastGlobalSelectedText = clean;
      const langSel = document.getElementById('globalFloatLang');
      const pair = customPair || langSel.value || 'de|az';
      if ([...langSel.options].some(o => o.value === pair)) langSel.value = pair;
      document.getElementById('globalFloatSource').textContent = clean;
      const resEl = document.getElementById('globalFloatResult');
      resEl.textContent = 'Tərcümə edilir...';
      document.getElementById('globalFloatBar').classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
      const tr = await fetchTranslation(clean, pair);
      resEl.textContent = tr || 'Tərcümə tapılmadı.';
    }

    function handleGlobalTextSelection() {
      if (state.activeTab === 'workspace') return;
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : '';
      if (text.length < 2 || text.length > 450) return;
      const anchor = sel.anchorNode;
      const targetEl = anchor ? (anchor.nodeType === 1 ? anchor : anchor.parentElement) : null;
      if (targetEl && (targetEl.closest('input') || targetEl.closest('textarea') || targetEl.closest('#globalFloatBar'))) return;
      clearTimeout(globalTranslateTimer);
      globalTranslateTimer = setTimeout(() => showGlobalFloat(text, getPair()), 300);
    }

    function deleteDocumentCompletely(docId) {
      const target = state.docs.find(d => d.id === docId);
      if (!target) { showToast('Silinəcək sənəd tapılmadı'); return; }
      pushUndo(`"${target.name}" silindi`);
      state.docs = state.docs.filter(d => d.id !== docId);
      state.segments = state.segments.filter(s => s.docId !== docId);
      if (state.activeDocId === docId) state.activeDocId = state.docs[0]?.id || null;
      lastAutoTopics = [];
      saveState();
      renderAll();
      showToast(`"${target.name}" proqramdan tamamilə silindi`);
    }

    // ===== Bildirişlər =====
    let notifyTimer = null;
    let notifyDailyCheckTimer = null;
    let lastDailyTriggeredKey = '';
    let notifyCursor = 0;
    let currentNotifyWord = '';

    function getNotifyWordList() {
      const src = document.getElementById('notifySource')?.value || 'segments';
      if (src === 'custom') {
        return (document.getElementById('notifyCustomText')?.value || '').split(/\n+/).map(x => x.trim()).filter(Boolean).map(text => ({ orig: text, trans: '' }));
      }
      if (src === 'wordFreq') return getFullWordFrequencies().list.slice(0, 60).map(item => ({ orig: item.word, trans: '' }));
      return state.segments.map(s => ({ orig: s.text, trans: s.translation || '' }));
    }

    async function showWordNotification() {
      const items = getNotifyWordList();
      if (!items.length) { showToast('Bildiriş üçün söz və ya sitat tapılmadı'); return; }
      const item = items[notifyCursor % items.length];
      notifyCursor++;
      currentNotifyWord = item.orig;
      const transEl = document.getElementById('wordNotifyTrans');
      document.getElementById('wordNotifyOrig').textContent = item.orig;
      transEl.textContent = item.trans || 'Tərcümə edilir...';
      document.getElementById('wordNotifyPopup').classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
      let finalTr = item.trans;
      if (!finalTr) {
        finalTr = await fetchTranslation(item.orig, document.getElementById('translateLangPair')?.value || 'de|az');
        transEl.textContent = finalTr || 'Tərcümə tapılmadı.';
      }
      if ('Notification' in window && Notification.permission === 'granted') {
        try { new Notification('QDA Studio — Söz Xatırladıcısı', { body: finalTr ? `${item.orig} — ${finalTr}` : item.orig }); } catch (e) {}
      }
    }

    function updateNotifyStatus(text, isActive) {
      const box = document.getElementById('notifyStatusBox');
      box.textContent = text;
      box.className = isActive
        ? 'text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800'
        : 'text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600';
    }

    function stopWordNotifications() {
      clearInterval(notifyTimer); notifyTimer = null;
      clearInterval(notifyDailyCheckTimer); notifyDailyCheckTimer = null;
      updateNotifyStatus('Status: Dayandırılıb', false);
    }

    function startWordNotifications() {
      stopWordNotifications();
      if (!getNotifyWordList().length) { showToast('Əvvəlcə söz mənbəyində ən azı 1 söz olmalıdır'); return; }
      if ('Notification' in window && Notification.permission === 'default') {
        try { Notification.requestPermission().catch(() => {}); } catch (e) {}
      }
      const intervalVal = document.getElementById('notifyInterval')?.value || '300';
      if (intervalVal === 'daily') {
        const hhmm = document.getElementById('notifyDailyTime')?.value || '09:00';
        notifyDailyCheckTimer = setInterval(() => {
          const now = new Date();
          const cur = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          const todayKey = `${now.toDateString()}_${cur}`;
          if (cur === hhmm && lastDailyTriggeredKey !== todayKey) {
            lastDailyTriggeredKey = todayKey;
            showWordNotification();
          }
        }, 15000);
        updateNotifyStatus(`Status: Aktivdir — hər gün saat ${hhmm}-da`, true);
        showToast(`Bildirişlər quruldu (hər gün ${hhmm})`);
      } else {
        const sec = parseInt(intervalVal, 10) || 300;
        notifyTimer = setInterval(showWordNotification, sec * 1000);
        const label = document.getElementById('notifyInterval').selectedOptions[0]?.textContent || `${sec} san.`;
        updateNotifyStatus(`Status: Aktivdir (${label})`, true);
        showToast(`Bildirişlər başladı: ${label}`);
      }
    }

    // ===== Söz Dəftəri və fleşkartlar =====
    async function addWordToVocab(word, translation = '', example = '') {
      const clean = String(word || '').trim();
      if (!clean) return;
      if (!Array.isArray(state.vocab)) state.vocab = [];
      if (state.vocab.some(v => v.word.toLowerCase() === clean.toLowerCase())) {
        showToast(`"${clean}" artıq Söz Dəftərində var`);
        return;
      }
      const occ = findWordOccurrences(clean, 1);
      const entry = { id: uid('v'), word: clean, translation: translation || '', example: example || occ.items[0]?.text || '', freq: occ.total || 1 };
      state.vocab.unshift(entry);
      saveState();
      if (state.activeTab === 'study') renderVocabList();
      showToast(`★ "${clean}" Söz Dəftərinə əlavə olundu!`);
      if (!entry.translation) {
        const tr = await fetchTranslation(clean, document.getElementById('translateLangPair')?.value || 'de|az');
        if (tr) {
          entry.translation = tr;
          saveState();
          if (state.activeTab === 'study') renderVocabList();
        }
      }
    }

    function renderVocabList() {
      const listEl = document.getElementById('vocabList');
      if (!Array.isArray(state.vocab)) state.vocab = [];
      const q = (document.getElementById('vocabSearchInput')?.value || '').trim().toLowerCase();
      const filtered = q ? state.vocab.filter(v => v.word.toLowerCase().includes(q) || (v.translation || '').toLowerCase().includes(q)) : state.vocab;
      document.getElementById('vocabCount').textContent = state.vocab.length;
      if (!filtered.length) {
        listEl.innerHTML = '<p class="text-xs text-slate-400 text-center py-8">Hələ saxlanılmış söz yoxdur. İstənilən bölmədə ★ düyməsinə toxunaraq əlavə edin.</p>';
        return;
      }
      listEl.innerHTML = filtered.map(v => `
        <div class="p-2.5 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-white transition space-y-1">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-sm font-bold text-slate-900">${escapeHtml(v.word)}</span>
                ${v.freq ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">${v.freq}×</span>` : ''}
              </div>
              <p class="text-xs font-medium text-emerald-800 mt-0.5">${escapeHtml(v.translation || 'Tərcümə yoxdur')}</p>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-vocab-speak="${v.id}" class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50" title="Səsləndir">🔊</button>
              <button type="button" data-vocab-yt="${v.id}" class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-rose-200 text-rose-700 hover:bg-rose-50" title="YouGlish/YouTube/Google">▶</button>
              <button type="button" data-vocab-share="${v.id}" class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50">Paylaş</button>
              <button type="button" data-vocab-del="${v.id}" class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-rose-200 text-rose-700 hover:bg-rose-100">Sil</button>
            </div>
          </div>
          ${v.example ? `
          <div class="pt-0.5 space-y-1">
            <div class="flex items-start justify-between gap-2">
              <p class="text-[11px] text-slate-600 italic leading-snug flex-1 cursor-pointer" data-vocab-tap-box="${v.id}">“${wrapWordsForTap(escapeHtml(v.example))}”</p>
              <button type="button" data-vocab-ex-speak="${v.id}" class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 shrink-0" title="Cümləni səsləndir">🔊</button>
            </div>
            <div id="vocabWordRow-${v.id}" class="hidden flex items-center justify-between gap-2 px-2 py-1 rounded bg-amber-50 border border-amber-200/70 text-[11px]">
              <div class="min-w-0">
                <span id="vocabWordOrig-${v.id}" class="font-bold text-amber-900"></span>
                <span id="vocabWordCount-${v.id}" class="ml-1 inline-flex items-center px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold whitespace-nowrap"></span>
                <span class="mx-1 text-amber-500">→</span>
                <span id="vocabWordTr-${v.id}" class="font-semibold text-emerald-900"></span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" data-vocab-word-speak="${v.id}" class="text-[10px] font-semibold text-indigo-700 hover:underline">🔊</button>
                <button type="button" data-vocab-word-save="${v.id}" class="text-[11px] font-bold text-amber-500 hover:text-amber-700">★</button>
                <button type="button" data-vocab-word-share="${v.id}" class="text-[10px] font-semibold text-emerald-700 hover:underline">Paylaş</button>
              </div>
            </div>
          </div>` : ''}
        </div>
      `).join('');

      listEl.onclick = async (e) => {
        const pair = document.getElementById('translateLangPair')?.value || 'de|az';
        const btn = e.target.closest('button');
        if (btn) {
          const d = btn.dataset;
          const byId = (id) => state.vocab.find(x => x.id === id);
          if (d.vocabSpeak) { const v = byId(d.vocabSpeak); if (v) speakText(v.word, pair); }
          else if (d.vocabYt) { const v = byId(d.vocabYt); if (v) openInYouTube(v.word, pair); }
          else if (d.vocabShare) {
            const v = byId(d.vocabShare);
            if (v) {
              const head = v.translation ? `${v.word} — ${v.translation}` : v.word;
              shareSingleText(v.example ? `${head}\n“${v.example}”` : head);
            }
          } else if (d.vocabDel) {
            pushUndo('Söz dəftərdən silindi');
            state.vocab = state.vocab.filter(x => x.id !== d.vocabDel);
            saveState();
            renderVocabList();
            showToast('Söz dəftərdən silindi');
          } else if (d.vocabExSpeak) { const v = byId(d.vocabExSpeak); if (v?.example) speakText(v.example, pair); }
          else if (d.vocabWordSpeak) {
            const w = document.getElementById(`vocabWordOrig-${d.vocabWordSpeak}`)?.textContent?.trim();
            if (w) speakText(w, pair);
          } else if (d.vocabWordSave) {
            const w = document.getElementById(`vocabWordOrig-${d.vocabWordSave}`)?.textContent?.trim();
            if (w) addWordToVocab(w, cleanTrText(document.getElementById(`vocabWordTr-${d.vocabWordSave}`)?.textContent), byId(d.vocabWordSave)?.example || '');
          } else if (d.vocabWordShare) {
            const w = document.getElementById(`vocabWordOrig-${d.vocabWordShare}`)?.textContent?.trim() || '';
            const tr = cleanTrText(document.getElementById(`vocabWordTr-${d.vocabWordShare}`)?.textContent);
            if (w) shareSingleText(tr ? `${w} — ${tr}` : w);
          }
          return;
        }
        const wordEl = e.target.closest('.tap-word');
        const box = e.target.closest('[data-vocab-tap-box]');
        if (!wordEl || !box) return;
        const id = box.dataset.vocabTapBox;
        const w = (wordEl.dataset.tapWord || wordEl.textContent || '').trim();
        box.querySelectorAll('.active-word').forEach(el => el.classList.remove('active-word'));
        wordEl.classList.add('active-word');
        document.getElementById(`vocabWordRow-${id}`).classList.remove('hidden');
        document.getElementById(`vocabWordOrig-${id}`).textContent = w;
        formatWordCountBadge(document.getElementById(`vocabWordCount-${id}`), w);
        const trEl = document.getElementById(`vocabWordTr-${id}`);
        trEl.textContent = '...';
        if (document.getElementById('autoSpeakToggle')?.checked) speakText(w, pair);
        trEl.textContent = (await fetchTranslation(w, pair)) || 'tapılmadı';
      };
    }

    function buildFlashDeck() {
      const src = document.getElementById('flashSource')?.value || 'vocab';
      flashKnownCount = 0;
      flashIndex = 0;
      flashFlipped = false;
      if (src === 'vocab') {
        flashDeck = (state.vocab || []).map(v => ({ id: v.id, type: 'vocab', front: v.word, back: v.translation || '', extra: v.example || '' }));
      } else if (src === 'segments') {
        flashDeck = state.segments.map(seg => ({ id: seg.id, type: 'segment', front: seg.text, back: seg.translation || '', extra: seg.memo || '' }));
      } else if (src === 'lte5') {
        flashDeck = getFullWordFrequencies().list.filter(i => i.count <= 5).slice(0, 50).map(i => ({ id: 'w-' + i.word, type: 'word', front: i.word, back: '', extra: `Tezlik: ${i.count}×` }));
      } else {
        flashDeck = getFullWordFrequencies().list.slice(0, 40).map(i => ({ id: 'w-' + i.word, type: 'word', front: i.word, back: '', extra: `Tezlik: ${i.count}× (${i.pct.toFixed(1)}%)` }));
      }
      renderFlashCard();
    }

    async function renderFlashCard() {
      const badge = document.getElementById('flashSideBadge');
      const main = document.getElementById('flashMainText');
      const sub = document.getElementById('flashSubText');
      const prog = document.getElementById('flashProgress');
      if (!flashDeck.length) {
        badge.textContent = 'Boş';
        main.textContent = flashKnownCount > 0 ? 'Bütün kartları tamamladınız! 🎉' : 'Dəstə boşdur';
        sub.textContent = 'Başqa mənbə seçin və ya Söz Dəftərinə söz əlavə edin.';
        prog.textContent = `Bildiyiniz: ${flashKnownCount}`;
        return;
      }
      const card = flashDeck[0];
      prog.textContent = `Qalan: ${flashDeck.length} kart • Bildiyiniz: ${flashKnownCount}`;
      if (!flashFlipped) {
        badge.textContent = 'Ön tərəf (kliklə → çevir)';
        main.textContent = card.front;
        sub.textContent = '';
      } else {
        badge.textContent = 'Arxa tərəf (Tərcümə)';
        if (!card.back) {
          main.textContent = 'Tərcümə edilir...';
          card.back = (await fetchTranslation(card.front, document.getElementById('translateLangPair')?.value || 'de|az')) || 'Tərcümə tapılmadı';
        }
        main.textContent = card.back;
        sub.textContent = card.extra || '';
      }
    }

    function buildDeckShareText(items, frontKey, backKey, extraKey) {
      return items.map((c, idx) => {
        const front = String(c[frontKey] || '').toUpperCase();
        const head = c[backKey] ? `${idx + 1}. **«${front}»** — ${c[backKey]}` : `${idx + 1}. **«${front}»**`;
        return c[extraKey] ? `${head}\n${c[extraKey]}` : head;
      }).join('\n\n');
    }

    // ===== Müqayisə və hesabat =====
    function renderCompare() {
      const selA = document.getElementById('compareDocA');
      const selB = document.getElementById('compareDocB');
      const prevA = selA.value;
      const prevB = selB.value;
      const opts = state.docs.map(d => `<option value="${d.id}">${escapeHtml(d.name)}</option>`).join('');
      selA.innerHTML = opts;
      selB.innerHTML = opts;
      selA.value = state.docs.some(d => d.id === prevA) ? prevA : (state.docs[0]?.id || '');
      selB.value = state.docs.some(d => d.id === prevB) ? prevB : (state.docs[1]?.id || state.docs[0]?.id || '');

      const docA = state.docs.find(d => d.id === selA.value);
      const docB = state.docs.find(d => d.id === selB.value);
      const viewA = document.getElementById('compareViewA');
      const viewB = document.getElementById('compareViewB');
      const badge = document.getElementById('compareSimBadge');
      const sumEl = document.getElementById('compareCodesSummary');
      if (!docA || !docB) {
        viewA.innerHTML = viewB.innerHTML = '<p class="text-slate-400">Sənəd yoxdur.</p>';
        sumEl.innerHTML = '';
        badge.textContent = 'Oxşarlıq: 0%';
        return;
      }
      const codesA = new Set(state.segments.filter(s => s.docId === docA.id).map(s => s.codeId));
      const codesB = new Set(state.segments.filter(s => s.docId === docB.id).map(s => s.codeId));
      const codeSim = jaccard(codesA, codesB);
      const kwSim = jaccard(getKeywordSet(getAllText(docA)), getKeywordSet(getAllText(docB)));
      badge.textContent = `Oxşarlıq: ${Math.round(((codesA.size || codesB.size) ? (codeSim * 0.6 + kwSim * 0.4) : kwSim) * 100)}%`;
      const meta = (d) => `${d.pages.length} səh • ${countWords(getAllText(d))} söz • ${state.segments.filter(s => s.docId === d.id).length} kod`;
      document.getElementById('compareMetaA').textContent = meta(docA);
      document.getElementById('compareMetaB').textContent = meta(docB);
      const pagesHtml = (d) => d.pages.slice(0, 30).map(p => `<div class="p-2 rounded-lg bg-slate-50 border border-slate-100"><p class="text-[10px] font-bold text-slate-400 mb-1">Səhifə ${p.page}</p><p>${applyHighlights(p.text, d.id, p.page)}</p></div>`).join('')
        + (d.pages.length > 30 ? `<p class="text-[10px] text-center text-slate-400">İlk 30 səhifə göstərilir (cəmi ${d.pages.length}).</p>` : '');
      viewA.innerHTML = pagesHtml(docA);
      viewB.innerHTML = pagesHtml(docB);
      const pill = (c, solid) => solid
        ? `<span class="px-2 py-0.5 rounded-full text-white text-[10px] font-semibold" style="background:${c.color}">${escapeHtml(c.name)}</span>`
        : `<span class="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px]">${escapeHtml(c.name)}</span>`;
      const group = (label, list, solid, cls) => `<span class="font-bold ${cls}">${label} (${list.length}):</span> ${list.length ? list.map(c => pill(c, solid)).join(' ') : '<span class="text-slate-400">—</span>'}`;
      sumEl.innerHTML = [
        group('Ortaq', state.codes.filter(c => codesA.has(c.id) && codesB.has(c.id)), true, 'text-emerald-700'),
        group('Yalnız A', state.codes.filter(c => codesA.has(c.id) && !codesB.has(c.id)), false, 'text-slate-600 ml-2'),
        group('Yalnız B', state.codes.filter(c => !codesA.has(c.id) && codesB.has(c.id)), false, 'text-slate-600 ml-2')
      ].join('');
    }

    function exportHtmlReport() {
      const codeRows = state.codes.map(c => {
        const p = state.codes.find(x => x.id === c.parentId);
        return `<tr><td><span style="display:inline-block;width:10px;height:10px;border-radius:99px;background:${c.color};margin-right:6px"></span>${p ? escapeHtml(p.name) + ' → ' : ''}${escapeHtml(c.name)}</td><td>${escapeHtml(c.description || '')}</td><td style="text-align:right">${state.segments.filter(s => s.codeId === c.id).length}</td></tr>`;
      }).join('');
      const segRows = state.segments.map(s => `<tr><td>${escapeHtml(state.docs.find(x => x.id === s.docId)?.name || '')} (s.${s.page})</td><td>${escapeHtml(state.codes.find(x => x.id === s.codeId)?.name || '')}</td><td>${escapeHtml(s.text)}</td><td>${escapeHtml(s.translation || '')}</td><td>${escapeHtml(s.memo || '')}</td></tr>`).join('');
      const vocabRows = (state.vocab || []).map(v => `<tr><td><b>${escapeHtml(v.word)}</b></td><td>${escapeHtml(v.translation || '')}</td><td>${escapeHtml(v.example || '')}</td></tr>`).join('');
      const html = `<!DOCTYPE html><html lang="az"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>QDA Studio Hesabat</title>
        <style>body{font-family:Inter,Arial,sans-serif;max-width:1000px;margin:24px auto;padding:0 16px;color:#0f172a;line-height:1.5}h1{font-size:22px;margin-bottom:4px}h2{font-size:16px;margin-top:24px;border-bottom:2px solid #e2e8f0;padding-bottom:4px}table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}th{background:#f1f5f9}@media print{button{display:none}}</style></head><body>
        <button onclick="window.print()" style="float:right;padding:6px 12px;background:#4f46e5;color:#fff;border:none;border-radius:6px;cursor:pointer">Çap et / PDF kimi saxla</button>
        <h1>QDA Studio — Analiz Hesabatı</h1><p style="color:#64748b;font-size:12px">Tarix: ${escapeHtml(new Date().toLocaleString('az-AZ'))} • Sənədlər: ${state.docs.length} • Kodlar: ${state.codes.length} • Sitatlar: ${state.segments.length} • Söz Dəftəri: ${(state.vocab || []).length}</p>
        <h2>Kod Sistemi</h2><table><thead><tr><th>Kod</th><th>Təsvir</th><th>Sitat sayı</th></tr></thead><tbody>${codeRows || '<tr><td colspan="3">Kod yoxdur</td></tr>'}</tbody></table>
        <h2>Kodlanmış Sitatlar</h2><table><thead><tr><th>Sənəd</th><th>Kod</th><th>Sitat</th><th>Tərcümə</th><th>Memo</th></tr></thead><tbody>${segRows || '<tr><td colspan="5">Sitat yoxdur</td></tr>'}</tbody></table>
        <h2>Şəxsi Söz Dəftəri</h2><table><thead><tr><th>Söz</th><th>Tərcümə</th><th>Nümunə cümlə</th></tr></thead><tbody>${vocabRows || '<tr><td colspan="3">Söz yoxdur</td></tr>'}</tbody></table></body></html>`;
      downloadBlob(html, 'qda_hesabat.html', 'text/html;charset=utf-8;');
      showToast('Çap oluna bilən hesabat (HTML) endirildi!');
    }
