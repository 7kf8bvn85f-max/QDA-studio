    let __freqShowAll = false;
    let __freqSortDir = 'desc';
    let __freqSelectedWord = '';
    let __freqTableBound = false;

    function getPair() {
      return document.getElementById('kwicLangPair')?.value || document.getElementById('translateLangPair')?.value || 'de|az';
    }

    function cleanTrText(t) {
      const s = String(t || '').replace(/^→\s*/, '').trim();
      return (s && s !== '...' && s !== 'tapılmadı' && s !== 'xəta' && !s.startsWith('Tərcümə')) ? s : '';
    }

    function updateFreqQuickStarUI() {
      const saveBtn = document.getElementById('freqQuickSaveBtn');
      if (!saveBtn || !__freqSelectedWord) return;
      const saved = (state.vocab || []).some(v => (v.word || '').toLowerCase() === __freqSelectedWord.toLowerCase());
      saveBtn.textContent = saved ? '★ Dəftərdə' : '☆ Dəftər';
      saveBtn.className = saved
        ? 'text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-amber-100 border border-amber-300 text-amber-800 hover:bg-amber-200'
        : 'text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-white border border-amber-300 text-amber-600 hover:bg-amber-50';
    }

    function openFreqQuickSentences(word) {
      const box = document.getElementById('freqQuickSentencesBox');
      const titleEl = document.getElementById('freqQuickWordTitle');
      const badgeEl = document.getElementById('freqQuickCountBadge');
      const listEl = document.getElementById('freqQuickList');
      if (!box || !titleEl || !badgeEl || !listEl || !word) return;

      __freqSelectedWord = word;
      updateFreqQuickStarUI();
      const docs = getScopedDocsForFreq();
      const safeQ = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rxHi = new RegExp(`(${safeQ})`, 'gi');
      const { matches: shown, total: totalSents } = findSentencesFast(word, docs, 30);
      const wordHits = countWordInAllDocs(word) || totalSents;

      const pairNow = getPair();
      const wTransEl = document.getElementById('freqQuickWordTrans');
      titleEl.textContent = `"${word}"`;
      badgeEl.textContent = `${wordHits}× • ${totalSents} cümlə`;
      box.classList.remove('hidden');
      if (wTransEl) {
        wTransEl.classList.remove('hidden');
        wTransEl.textContent = '→ ...';
        fetchTranslation(word, pairNow).then(tr => {
          if (__freqSelectedWord === word) wTransEl.textContent = tr ? `→ ${tr}` : '→ tapılmadı';
        }).catch(() => { if (__freqSelectedWord === word) wTransEl.textContent = '→ xəta'; });
      }

      window.__freqQuickMatches = shown;
      if (!totalSents) {
        listEl.innerHTML = '<p class="text-xs text-slate-400 py-2">Uyğun cümlə tapılmadı.</p>';
      } else {
        listEl.innerHTML = shown.map((m, i) => `
          <div class="p-2 rounded-lg bg-white border border-indigo-100 text-xs text-slate-800 space-y-1" data-fq-card="${i}">
            <p class="leading-relaxed">${wrapWordsForTap(escapeHtml(m.text).replace(rxHi, '<span class="search-hit">$1</span>'))}</p>
            <div id="fqWordRow-${i}" class="hidden flex items-center justify-between gap-2 px-2 py-1 rounded bg-amber-50 border border-amber-200/70 text-[11px]">
              <div class="min-w-0">
                <span id="fqWordOrig-${i}" class="font-bold text-amber-900"></span>
                <span id="fqWordCount-${i}" class="ml-1 inline-flex items-center px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold"></span>
                <span class="mx-1 text-amber-500">→</span>
                <span id="fqWordTr-${i}" class="font-semibold text-emerald-900"></span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" data-fq-word-save="${i}" class="text-[11px] font-bold text-amber-500 hover:text-amber-700" title="Bu sözü Söz Dəftərinə əlavə et">★</button>
                <button type="button" data-fq-word-share="${i}" class="text-[10px] font-semibold text-emerald-700 hover:underline shrink-0">Paylaş</button>
              </div>
            </div>
            <div class="flex items-center justify-between gap-2 text-[10px] text-slate-400">
              <span class="truncate">${escapeHtml(m.docName)} • s. ${m.page}</span>
              <div class="flex items-center gap-2 shrink-0">
                <button type="button" data-fq-save="${i}" class="text-amber-500 hover:text-amber-700 font-bold text-[12px] leading-none" title="Bu söz və cümləni Söz Dəftərinə əlavə et">★</button>
                <button type="button" data-fq-speak="${i}" class="text-indigo-700 font-semibold hover:underline">🔊</button>
                <button type="button" data-fq-tr="${i}" class="text-emerald-700 font-semibold hover:underline">Tərcümə</button>
                <button type="button" data-fq-copy="${i}" class="text-slate-600 font-semibold hover:underline">Kopyala</button>
                <button type="button" data-fq-share="${i}" class="text-brand-700 font-semibold hover:underline">Paylaş</button>
              </div>
            </div>
            <p id="fqTr-${i}" class="hidden text-[11px] font-medium text-emerald-900 bg-emerald-50 border border-emerald-100 rounded px-2 py-1"></p>
          </div>
        `).join('') + (totalSents > 30 ? `<p class="text-[10px] text-center text-slate-500 pt-1">İlk 30 cümlə göstərilir (cəmi ${totalSents} cümlə).</p>` : '');

        const formatSingle = (idx) => {
          const item = window.__freqQuickMatches?.[idx];
          if (!item) return '';
          const trEl = document.getElementById(`fqTr-${idx}`);
          const tr = trEl && !trEl.classList.contains('hidden') ? cleanTrText(trEl.textContent) : '';
          const hiText = emphasizeWordForShare(item.text, __freqSelectedWord);
          return `${tr ? `${hiText}\nTərcümə: ${tr}` : hiText}\n${item.docName}`;
        };

        listEl.onclick = async (ev) => {
          const svSent = ev.target.closest('[data-fq-save]');
          if (svSent) {
            const item = window.__freqQuickMatches?.[parseInt(svSent.dataset.fqSave, 10)];
            if (item && __freqSelectedWord) {
              const finalTr = cleanTrText(document.getElementById('freqQuickWordTrans')?.textContent);
              const existing = (state.vocab || []).find(v => (v.word || '').toLowerCase() === __freqSelectedWord.toLowerCase());
              if (existing) {
                existing.example = item.text;
                if (!existing.translation && finalTr) existing.translation = finalTr;
                saveState();
                if (state.activeTab === 'study') renderVocabList();
                showToast(`★ "${__freqSelectedWord}" üçün seçilən cümlə Dəftərdə yeniləndi!`);
              } else {
                addWordToVocab(__freqSelectedWord, finalTr, item.text);
              }
              updateFreqQuickStarUI();
            }
            return;
          }
          const svWord = ev.target.closest('[data-fq-word-save]');
          if (svWord) {
            const idx = parseInt(svWord.dataset.fqWordSave, 10);
            const w = document.getElementById(`fqWordOrig-${idx}`)?.textContent?.trim();
            if (w) {
              addWordToVocab(w, cleanTrText(document.getElementById(`fqWordTr-${idx}`)?.textContent), window.__freqQuickMatches?.[idx]?.text || '');
              updateFreqQuickStarUI();
            }
            return;
          }
          const sp = ev.target.closest('[data-fq-speak]');
          if (sp) {
            const item = window.__freqQuickMatches?.[parseInt(sp.dataset.fqSpeak, 10)];
            if (item) speakText(item.text, getPair());
            return;
          }
          const cp = ev.target.closest('[data-fq-copy]');
          if (cp) {
            const outTxt = formatSingle(parseInt(cp.dataset.fqCopy, 10));
            if (outTxt) { copyTextSafe(outTxt); showToast('Cümlə (fayl adı ilə) kopyalandı!'); }
            return;
          }
          const sh = ev.target.closest('[data-fq-share]');
          if (sh) {
            const outTxt = formatSingle(parseInt(sh.dataset.fqShare, 10));
            if (outTxt) shareSingleText(outTxt);
            return;
          }
          const wSh = ev.target.closest('[data-fq-word-share]');
          if (wSh) {
            const idx = parseInt(wSh.dataset.fqWordShare, 10);
            const wOrig = document.getElementById(`fqWordOrig-${idx}`)?.textContent || '';
            const wCnt = document.getElementById(`fqWordCount-${idx}`)?.textContent || '';
            const wTr = cleanTrText(document.getElementById(`fqWordTr-${idx}`)?.textContent);
            const label = wCnt ? `${wOrig} (${wCnt})` : wOrig;
            if (wOrig) shareSingleText(wTr ? `${label} — ${wTr}` : label);
            return;
          }
          const trBtn = ev.target.closest('[data-fq-tr]');
          if (trBtn) {
            const idx = parseInt(trBtn.dataset.fqTr, 10);
            const item = window.__freqQuickMatches?.[idx];
            const out = document.getElementById(`fqTr-${idx}`);
            if (!item || !out) return;
            out.classList.remove('hidden');
            out.textContent = 'Tərcümə edilir...';
            const res = await fetchTranslation(item.text, getPair());
            out.textContent = res || 'Tərcümə tapılmadı.';
            return;
          }
          const tappedWordEl = ev.target.closest('.tap-word');
          const cardEl = ev.target.closest('[data-fq-card]');
          if (tappedWordEl && cardEl) {
            const idx = parseInt(cardEl.dataset.fqCard, 10);
            const w = tappedWordEl.dataset.tapWord || '';
            if (!w) return;
            cardEl.querySelectorAll('.active-word').forEach(el => el.classList.remove('active-word'));
            tappedWordEl.classList.add('active-word');
            const wRow = document.getElementById(`fqWordRow-${idx}`);
            const wOrig = document.getElementById(`fqWordOrig-${idx}`);
            const wTr = document.getElementById(`fqWordTr-${idx}`);
            if (wRow && wOrig && wTr) {
              wRow.classList.remove('hidden');
              wOrig.textContent = w;
              formatWordCountBadge(document.getElementById(`fqWordCount-${idx}`), w);
              wTr.textContent = '...';
              fetchTranslation(w, getPair()).then(tr => { wTr.textContent = tr || 'tapılmadı'; }).catch(() => { wTr.textContent = 'xəta'; });
            }
          }
        };
      }

      const kwicInp = document.getElementById('kwicInput');
      if (kwicInp) kwicInp.value = word;
      renderKWIC(word);
      requestAnimationFrame(() => box.scrollIntoView({ behavior: 'auto', block: 'nearest' }));
    }

    function buildAllFreqPayload() {
      if (!__freqSelectedWord) return '';
      const cleanTr = cleanTrText(document.getElementById('freqQuickWordTrans')?.textContent);
      const { matches: allMatches } = findSentencesFast(__freqSelectedWord, getScopedDocsForFreq(), 5000);
      const header = cleanTr ? `${__freqSelectedWord} — ${cleanTr}` : __freqSelectedWord;
      const uniqueDocs = [...new Set(allMatches.map(m => m.docName))];
      const topLines = [header, ...(uniqueDocs.length ? [uniqueDocs.join(', ')] : [])];
      const body = allMatches.map(m => `${emphasizeWordForShare(m.text, __freqSelectedWord)}\n${m.docName}`).join('\n\n');
      return body ? `${topLines.join('\n')}\n\n${body}` : topLines.join('\n');
    }

    function renderWordFreqTable() {
      const table = document.getElementById('wordFreqTable');
      const summary = document.getElementById('wordFreqSummary');
      const moreRow = document.getElementById('freqMoreRow');
      if (!table || !summary) return;

      const { list, total, unique } = getFullWordFrequencies();
      const q = (document.getElementById('freqSearch')?.value || '').trim().toLowerCase();
      const filtered = list
        .filter(item => {
          const wLow = item.word.toLowerCase();
          if (splitExcludedSet.has(wLow)) return false;
          if (splitExcludeDigits && /\d/.test(wLow)) return false;
          return matchesFreqFilter(item.count) && (!q || wLow.includes(q));
        })
        .sort((a, b) => __freqSortDir === 'asc'
          ? (a.count - b.count) || a.word.localeCompare(b.word)
          : (b.count - a.count) || a.word.localeCompare(b.word));

      const langTag = getAnalysisLangLabel() ? ` • Dil: ${getAnalysisLangLabel()}` : '';
      summary.textContent = `Cəmi ${total.toLocaleString('az-AZ')} söz • ${unique.toLocaleString('az-AZ')} fərqli söz • Göstərilən: ${filtered.length}${getFreqFilterLabel()}${langTag}`;

      if (!filtered.length) {
        table.innerHTML = '<tbody><tr><td class="p-4 text-center text-slate-400 text-xs">Uyğun söz tapılmadı.</td></tr></tbody>';
        if (moreRow) moreRow.classList.add('hidden');
        return;
      }

      const cap = (__freqShowAll || q.length >= 1) ? filtered.length : Math.min(filtered.length, 150);
      const visible = filtered.slice(0, cap);
      const maxCount = Math.max(...filtered.map(x => x.count)) || 1;
      const rows = visible.map((item, idx) => {
        const barWidth = Math.max(3, Math.round((item.count / maxCount) * 100));
        const activeCls = item.word === __freqSelectedWord ? 'bg-indigo-50/90' : 'hover:bg-slate-50';
        return `
          <tr class="${activeCls} transition cursor-pointer" data-kwic-row="${escapeHtml(item.word)}">
            <td class="px-3 py-1.5 border-b border-slate-100 text-slate-400 w-10">${idx + 1}</td>
            <td class="px-3 py-1.5 border-b border-slate-100 font-semibold text-brand-700">
              <div class="flex items-center gap-1.5">
                <button type="button" data-freq-save="${escapeHtml(item.word)}" class="text-amber-500 hover:text-amber-700 shrink-0" title="Söz Dəftərinə əlavə et">★</button>
                <button type="button" data-freq-speak="${escapeHtml(item.word)}" class="text-indigo-500 hover:text-indigo-700 shrink-0" title="Sözü səsləndir">🔊</button>
                <button type="button" data-freq-share="${escapeHtml(item.word)}" data-freq-count="${item.count}" class="text-emerald-600 hover:text-emerald-800 shrink-0 text-[10px] font-semibold" title="Bu sözü paylaş">↗</button>
                <span class="hover:underline">${escapeHtml(item.word)}</span>
              </div>
            </td>
            <td class="px-3 py-1.5 border-b border-slate-100 text-right font-bold text-brand-700 w-20">${item.count}</td>
            <td class="px-3 py-1.5 border-b border-slate-100 text-right text-slate-700 w-24">${item.pct.toFixed(2)}%</td>
            <td class="px-3 py-1.5 border-b border-slate-100 w-36">
              <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-brand-500 rounded-full" style="width:${barWidth}%"></div></div>
            </td>
          </tr>
        `;
      }).join('');

      table.innerHTML = `
        <thead class="sticky top-0 bg-slate-50 z-10">
          <tr>
            <th class="px-3 py-2 border-b border-slate-200 font-bold text-slate-600">#</th>
            <th class="px-3 py-2 border-b border-slate-200 font-bold text-slate-700">Söz (toxun → cümlələr aşağıda)</th>
            <th class="px-3 py-2 border-b border-slate-200 font-bold text-slate-700 text-right cursor-pointer select-none" id="freqSortHeader" title="Sıralamanı dəyiş (ən çox / ən az)">Sayı ${__freqSortDir === 'asc' ? '↑' : '↓'}</th>
            <th class="px-3 py-2 border-b border-slate-200 font-bold text-slate-700 text-right">Faiz (%)</th>
            <th class="px-3 py-2 border-b border-slate-200 font-bold text-slate-700">Pay</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      `;

      if (moreRow) {
        if (filtered.length > cap) {
          moreRow.classList.remove('hidden');
          moreRow.innerHTML = `<button type="button" id="freqShowAllBtn" class="text-xs font-semibold px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">Hamısını göstər (${filtered.length} söz)</button>`;
          document.getElementById('freqShowAllBtn')?.addEventListener('click', () => { __freqShowAll = true; renderWordFreqTable(); });
        } else {
          moreRow.classList.add('hidden');
        }
      }

      document.getElementById('freqSortHeader')?.addEventListener('click', () => {
        __freqSortDir = __freqSortDir === 'asc' ? 'desc' : 'asc';
        renderWordFreqTable();
      });

      if (__freqTableBound) return;
      __freqTableBound = true;
      table.addEventListener('click', (e) => {
        const saveBtn = e.target.closest('[data-freq-save]');
        if (saveBtn) {
          e.stopPropagation();
          const w = saveBtn.dataset.freqSave;
          addWordToVocab(w, '', findWordOccurrences(w, 1).items[0]?.text || '');
          return;
        }
        const speakBtn = e.target.closest('[data-freq-speak]');
        if (speakBtn) { e.stopPropagation(); speakText(speakBtn.dataset.freqSpeak, getPair()); return; }
        const shareBtn = e.target.closest('[data-freq-share]');
        if (shareBtn) {
          e.stopPropagation();
          const w = shareBtn.dataset.freqShare;
          const cnt = shareBtn.dataset.freqCount || '';
          const cachedTr = translationCache.get(`${getPair()}::${w.trim().slice(0, 450)}`) || '';
          shareSingleText(cachedTr ? `${w} (${cnt}×) — ${cachedTr}` : `${w} (${cnt}×)`);
          return;
        }
        const row = e.target.closest('[data-kwic-row]');
        if (row) {
          const w = row.dataset.kwicRow;
          table.querySelectorAll('tr[data-kwic-row]').forEach(r => r.classList.remove('bg-indigo-50/90'));
          row.classList.add('bg-indigo-50/90');
          openFreqQuickSentences(w);
          if (document.getElementById('autoSpeakToggle')?.checked) speakText(w, getPair());
        }
      });
      document.getElementById('freqQuickCloseBtn')?.addEventListener('click', () => {
        document.getElementById('freqQuickSentencesBox')?.classList.add('hidden');
        __freqSelectedWord = '';
      });
      document.getElementById('freqQuickSaveBtn')?.addEventListener('click', () => {
        if (!__freqSelectedWord) return;
        addWordToVocab(__freqSelectedWord, cleanTrText(document.getElementById('freqQuickWordTrans')?.textContent), window.__freqQuickMatches?.[0]?.text || '');
        updateFreqQuickStarUI();
      });
      document.getElementById('freqQuickSpeakBtn')?.addEventListener('click', () => {
        if (__freqSelectedWord) speakText(__freqSelectedWord, getPair());
      });
      document.getElementById('freqQuickCopyAllBtn')?.addEventListener('click', () => {
        const payload = buildAllFreqPayload();
        if (!payload) return;
        copyTextSafe(payload);
        showToast(`"${__freqSelectedWord}" keçən bütün cümlələr kopyalandı!`);
      });
      document.getElementById('freqQuickShareAllBtn')?.addEventListener('click', () => {
        const payload = buildAllFreqPayload();
        if (payload) shareSingleText(payload);
      });
      document.getElementById('freqQuickExportBtn')?.addEventListener('click', () => {
        const payload = buildAllFreqPayload();
        if (!payload) return;
        const safeName = (__freqSelectedWord || 'cumleler').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 40);
        exportTextAsFileOrShare('\uFEFF' + payload, `${safeName}_cumleler.txt`, safeName);
      });
    }

    function exportWordFreqCSV() {
      const list = getFullWordFrequencies().list.filter(item => matchesFreqFilter(item.count));
      if (!list.length) { showToast('İxrac etmək üçün söz yoxdur'); return; }
      const rows = [['Söz', 'Sayı', 'Faiz (%)']];
      list.forEach(item => rows.push([item.word, item.count, item.pct.toFixed(2) + '%']));
      downloadBlob('\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n'), 'soz_tezliyi_ve_faiz.csv', 'text/csv;charset=utf-8;');
      showToast('Söz tezliyi CSV faylı endirildi');
    }

    function renderNgrams() {
      const container = document.getElementById('ngramList');
      if (!container) return;
      const n = parseInt(document.getElementById('ngramSize')?.value || '2', 10);
      const includeStop = document.getElementById('freqIncludeStopwords')?.checked || false;
      const freq = {};
      getScopedDocsForFreq().forEach(doc => {
        doc.pages.forEach(p => {
          splitIntoSentences(p.text).forEach(sent => {
            const clean = sent.toLowerCase().replace(/[^a-zəğıöşüçäößа-яё0-9\s-]/gi, ' ');
            const words = clean.split(/\s+/).filter(w => w.length >= 2 && !/^\d+$/.test(w) && matchesAnalysisLanguage(w));
            const filtered = includeStop ? words : words.filter(w => w.length >= 3 && !STOPWORDS.has(w));
            for (let i = 0; i <= filtered.length - n; i++) {
              const phrase = filtered.slice(i, i + n).join(' ');
              freq[phrase] = (freq[phrase] || 0) + 1;
            }
          });
        });
      });
      const list = Object.entries(freq)
        .map(([phrase, count]) => ({ phrase, count }))
        .filter(item => matchesFreqFilter(item.count))
        .sort((a, b) => b.count - a.count || a.phrase.localeCompare(b.phrase))
        .slice(0, 40);

      if (!list.length) {
        container.innerHTML = '<p class="text-xs text-slate-400 text-center py-6">Bu mətn üzrə ifadə tapılmadı.</p>';
        return;
      }
      container.innerHTML = list.map(item => `
        <div class="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-slate-100 hover:border-brand-300 hover:bg-brand-50/60 bg-slate-50/60 transition">
          <button type="button" data-ngram-speak="${escapeHtml(item.phrase)}" class="text-indigo-500 hover:text-indigo-700 shrink-0 text-xs" title="İfadəni səsləndir">🔊</button>
          <button type="button" data-kwic-phrase="${escapeHtml(item.phrase)}" class="flex-1 min-w-0 text-left text-xs font-medium text-slate-800 truncate">${escapeHtml(item.phrase)}</button>
          <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-brand-700 shrink-0">${item.count}×</span>
        </div>
      `).join('');
      container.querySelectorAll('[data-ngram-speak]').forEach(btn => {
        btn.addEventListener('click', (e) => { e.stopPropagation(); speakText(btn.dataset.ngramSpeak, getPair()); });
      });
      container.querySelectorAll('[data-kwic-phrase]').forEach(btn => {
        btn.addEventListener('click', () => {
          const phrase = btn.dataset.kwicPhrase;
          document.getElementById('kwicInput').value = phrase;
          renderKWIC(phrase);
          if (document.getElementById('autoSpeakToggle')?.checked) speakText(phrase, getPair());
          showGlobalFloat(phrase, getPair());
        });
      });
    }

    function renderKWIC(rawQuery) {
      const q = (rawQuery || '').trim();
      const subtitle = document.getElementById('kwicSubtitle');
      const collocBox = document.getElementById('kwicCollocates');
      const collocList = document.getElementById('kwicCollocatesList');
      const sentBox = document.getElementById('kwicSentences');
      if (!subtitle || !sentBox) return;

      if (!q) {
        subtitle.textContent = 'Yuxarıdakı istənilən sözə toxunun — cümlələr avtomatik burada açılacaq';
        collocBox.classList.add('hidden');
        sentBox.innerHTML = '<p class="text-xs text-slate-400 text-center py-8">Hələ söz seçilməyib.</p>';
        window.__currentKwicMatches = [];
        return;
      }

      const qLower = q.toLowerCase();
      const { matches, total: totalKwic } = findSentencesFast(q, getScopedDocsForFreq(), 25);
      const coFreq = {};
      const qWords = new Set(qLower.split(/\s+/).filter(Boolean));
      matches.forEach(item => {
        item.lower.replace(/[^a-zəğıöşüçäößа-яё0-9\s-]/gi, ' ').split(/\s+/).forEach(w => {
          if (w.length >= 3 && !STOPWORDS.has(w) && !qWords.has(w) && !/^\d+$/.test(w)) coFreq[w] = (coFreq[w] || 0) + 1;
        });
      });

      subtitle.textContent = `"${q}" — ${countWordInAllDocs(q) || totalKwic}× • ${totalKwic} cümlədə tapıldı`;

      const topCollocs = Object.entries(coFreq).sort((a, b) => b[1] - a[1]).slice(0, 10);
      if (topCollocs.length && matches.length > 0) {
        collocBox.classList.remove('hidden');
        collocList.innerHTML = topCollocs.map(([w, cnt]) => `
          <button type="button" data-colloc-word="${escapeHtml(w)}" class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition">${escapeHtml(w)} <span class="text-indigo-400">(${cnt})</span></button>
        `).join('');
        collocList.querySelectorAll('[data-colloc-word]').forEach(btn => {
          btn.addEventListener('click', () => {
            document.getElementById('kwicInput').value = btn.dataset.collocWord;
            renderKWIC(btn.dataset.collocWord);
          });
        });
      } else {
        collocBox.classList.add('hidden');
      }

      window.__currentKwicMatches = matches;
      if (!matches.length) {
        sentBox.innerHTML = '<p class="text-xs text-slate-400 text-center py-6">Bu söz/ifadə ilə uyğun cümlə tapılmadı.</p>';
        return;
      }

      const safeQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(${safeQ})`, 'gi');
      const kwicPair = document.getElementById('kwicLangPair')?.value || 'de|az';
      sentBox.innerHTML = matches.map((m, idx) => {
        const highlighted = escapeHtml(m.text).replace(regex, '<span class="search-hit">$1</span>');
        const cached = translationCache.get(`${kwicPair}::${m.text.trim().slice(0, 450)}`) || '';
        return `
          <div class="p-2.5 rounded-lg border border-slate-100 bg-slate-50/70 hover:bg-slate-50 space-y-1.5 cursor-pointer transition" data-kwic-card="${idx}">
            <p class="text-xs text-slate-800 leading-relaxed">${wrapWordsForTap(highlighted)}</p>
            <div id="kwicWordRow-${idx}" class="hidden flex items-center justify-between gap-2 px-2 py-1 rounded bg-amber-50 border border-amber-200/70">
              <div class="text-xs text-amber-900 min-w-0">
                <span id="kwicWordOrig-${idx}" class="font-bold"></span>
                <span id="kwicWordCount-${idx}" class="ml-1 inline-flex items-center px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold"></span>
                <span class="mx-1 text-amber-500">→</span>
                <span id="kwicWordTrans-${idx}" class="font-semibold text-emerald-900"></span>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" data-kwic-word-save="${idx}" class="text-[10px] font-semibold text-amber-700 hover:bg-amber-100 px-1.5 py-0.5 rounded bg-white border border-amber-200" title="Söz Dəftərinə əlavə et">★</button>
                <button type="button" data-kwic-word-speak="${idx}" class="text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100 px-1.5 py-0.5 rounded bg-white border border-indigo-200" title="Sözü səsləndir">🔊</button>
                <button type="button" data-kwic-word-yt="${idx}" class="text-[10px] font-semibold text-rose-700 hover:bg-rose-100 px-1.5 py-0.5 rounded bg-white border border-rose-200" title="YouTube / YouGlish-də tap">▶ YT</button>
              </div>
            </div>
            <p id="kwicTrans-${idx}" class="text-xs text-emerald-800 bg-emerald-50/80 border border-emerald-100 rounded px-2 py-1 ${cached ? '' : 'hidden'}">${escapeHtml(cached)}</p>
            <div class="flex items-center justify-between gap-2">
              <p class="text-[10px] text-slate-400">${escapeHtml(m.docName)} • səhifə ${m.page}</p>
              <div class="flex items-center gap-1">
                <button type="button" data-kwic-speak-idx="${idx}" class="text-[10px] font-semibold text-indigo-700 px-1.5 py-0.5 rounded bg-white border border-indigo-200 hover:bg-indigo-50 transition">🔊 Səs</button>
                <button type="button" data-kwic-tr-idx="${idx}" class="text-[10px] font-semibold text-emerald-700 px-1.5 py-0.5 rounded bg-white border border-emerald-200 hover:bg-emerald-50 transition">Tərcümə et</button>
                <button type="button" data-kwic-share-idx="${idx}" class="text-[10px] font-semibold text-brand-700 px-1.5 py-0.5 rounded bg-white border border-brand-200 hover:bg-brand-50 transition">Paylaş</button>
              </div>
            </div>
          </div>
        `;
      }).join('') + (totalKwic > 25 ? `<p class="text-[10px] text-center text-slate-500 pt-1">İlk 25 nəticə göstərilir (cəmi ${totalKwic} cümlə).</p>` : '');

      const translateCard = async (i) => {
        const out = document.getElementById(`kwicTrans-${i}`);
        if (!out || !matches[i]) return;
        out.classList.remove('hidden');
        out.textContent = 'Tərcümə edilir...';
        const tr = await fetchTranslation(matches[i].text, document.getElementById('kwicLangPair')?.value || 'de|az');
        out.textContent = tr || 'Tərcümə tapılmadı.';
      };

      sentBox.onclick = (e) => {
        const btn = e.target.closest('button');
        const pair = document.getElementById('kwicLangPair')?.value || 'de|az';
        if (btn) {
          const d = btn.dataset;
          if (d.kwicWordSave !== undefined) {
            const i = parseInt(d.kwicWordSave, 10);
            const card = sentBox.querySelector(`[data-kwic-card="${i}"]`);
            addWordToVocab(card?.dataset.lastKwicWord || '', cleanTrText(document.getElementById(`kwicWordTrans-${i}`)?.textContent), matches[i]?.text || '');
          } else if (d.kwicWordSpeak !== undefined) {
            speakText(sentBox.querySelector(`[data-kwic-card="${d.kwicWordSpeak}"]`)?.dataset.lastKwicWord || '', pair);
          } else if (d.kwicWordYt !== undefined) {
            openInYouTube(sentBox.querySelector(`[data-kwic-card="${d.kwicWordYt}"]`)?.dataset.lastKwicWord || '', pair);
          } else if (d.kwicSpeakIdx !== undefined) {
            const item = matches[parseInt(d.kwicSpeakIdx, 10)];
            if (item) speakText(item.text, pair);
          } else if (d.kwicTrIdx !== undefined) {
            translateCard(parseInt(d.kwicTrIdx, 10));
          } else if (d.kwicShareIdx !== undefined) {
            const i = parseInt(d.kwicShareIdx, 10);
            const item = matches[i];
            if (!item) return;
            const trEl = document.getElementById(`kwicTrans-${i}`);
            const trText = trEl && !trEl.classList.contains('hidden') ? cleanTrText(trEl.textContent) : '';
            shareSingleText(trText ? `${item.text} — ${trText}` : item.text);
          }
          return;
        }
        const card = e.target.closest('[data-kwic-card]');
        if (!card) return;
        if ((window.getSelection()?.toString().trim() || '').length >= 2) return;
        const i = parseInt(card.dataset.kwicCard, 10);
        const item = matches[i];
        if (!item) return;
        const clickedWordEl = e.target.closest('.tap-word');
        const clickedWord = clickedWordEl ? clickedWordEl.dataset.tapWord : '';
        card.querySelectorAll('.active-word').forEach(w => w.classList.remove('active-word'));
        if (clickedWordEl) clickedWordEl.classList.add('active-word');
        if (clickedWord) {
          const wTrans = document.getElementById(`kwicWordTrans-${i}`);
          document.getElementById(`kwicWordRow-${i}`).classList.remove('hidden');
          document.getElementById(`kwicWordOrig-${i}`).textContent = clickedWord;
          formatWordCountBadge(document.getElementById(`kwicWordCount-${i}`), clickedWord);
          wTrans.textContent = '...';
          card.dataset.lastKwicWord = clickedWord;
          if (document.getElementById('autoSpeakToggle')?.checked) speakText(clickedWord, pair);
          fetchTranslation(clickedWord, pair).then(wTr => { wTrans.textContent = wTr || 'tapılmadı'; }).catch(() => { wTrans.textContent = 'xəta'; });
        } else if (document.getElementById('autoSpeakToggle')?.checked) {
          speakText(item.text, pair);
        }
        const out = document.getElementById(`kwicTrans-${i}`);
        if (!out.textContent.trim() || out.classList.contains('hidden')) translateCard(i);
      };
    }

    function renderAnalysis() {
      const topWords = getFullWordFrequencies().list.filter(item => matchesFreqFilter(item.count)).slice(0, 12).map(item => [item.word, item.count]);
      if (window.Chart) {
        if (freqChartInstance) freqChartInstance.destroy();
        freqChartInstance = new Chart(document.getElementById('freqChart'), {
          type: 'bar',
          data: { labels: topWords.map(w => w[0]), datasets: [{ label: 'Sayı', data: topWords.map(w => w[1]), backgroundColor: '#6366f1', borderRadius: 6 }] },
          options: {
            indexAxis: 'y', responsive: true, maintainAspectRatio: false,
            onClick: (evt, els) => {
              if (!els || !els.length) return;
              const word = freqChartInstance?.data?.labels?.[els[0].index];
              if (word) openFreqQuickSentences(String(word));
            },
            plugins: { legend: { display: false } },
            scales: { x: { beginAtZero: true, ticks: { precision: 0 } } }
          }
        });
        if (codeChartInstance) codeChartInstance.destroy();
        codeChartInstance = new Chart(document.getElementById('codeChart'), {
          type: 'doughnut',
          data: {
            labels: state.codes.map(c => c.name),
            datasets: [{ data: state.codes.map(c => state.segments.filter(s => s.codeId === c.id).length), backgroundColor: state.codes.map(c => c.color), borderWidth: 2, borderColor: '#ffffff' }]
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } } }
        });
      }

      const table = document.getElementById('matrixTable');
      const headerCols = state.docs.map(d => `<th class="px-3 py-2 border-b border-slate-200 font-semibold text-slate-700">${escapeHtml(d.name)}</th>`).join('');
      const bodyRows = state.codes.map(c => {
        const cells = state.docs.map(d => {
          const count = state.segments.filter(s => s.docId === d.id && s.codeId === c.id).length;
          const intensity = count === 0 ? 'bg-white text-slate-300' : count === 1 ? 'bg-indigo-50 text-indigo-700 font-semibold cursor-pointer hover:bg-indigo-100' : 'bg-indigo-600 text-white font-bold cursor-pointer hover:bg-indigo-700';
          return `<td class="px-3 py-2 border-b border-slate-100 text-center"><button type="button" data-matrix-doc="${d.id}" data-matrix-code="${c.id}" class="inline-block min-w-[28px] px-2 py-0.5 rounded-md transition ${intensity}" ${count === 0 ? 'disabled' : ''}>${count}</button></td>`;
        }).join('');
        return `<tr><td class="px-3 py-2 border-b border-slate-100 font-medium text-slate-800 whitespace-nowrap"><span class="inline-flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full" style="background:${c.color}"></span>${escapeHtml(c.name)}</span></td>${cells}</tr>`;
      }).join('');
      table.innerHTML = `<thead><tr class="bg-slate-50"><th class="px-3 py-2 border-b border-slate-200 font-bold text-slate-700">Kod / Tema</th>${headerCols}</tr></thead><tbody>${bodyRows}</tbody>`;
      table.querySelectorAll('[data-matrix-code]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.activeDocId = btn.dataset.matrixDoc;
          state.segmentFilter = btn.dataset.matrixCode;
          switchTab('workspace');
          renderAll();
        });
      });

      renderCooccurrenceTable();
      renderWordFreqTable();
      renderNgrams();
      renderKWIC(document.getElementById('kwicInput')?.value.trim() || '');
      renderSimilarityTable();
      renderSplitStudy();
    }
