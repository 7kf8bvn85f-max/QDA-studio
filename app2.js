    function renderDocViewer() {
      const doc = state.docs.find(d => d.id === state.activeDocId);
      const titleEl = document.getElementById('activeDocTitle');
      const metaEl = document.getElementById('activeDocMeta');
      const viewer = document.getElementById('docViewer');
      const memoTextarea = document.getElementById('docMemoTextarea');

      const origBtn = document.getElementById('openOriginalFileBtn');
      if (!doc) {
        titleEl.textContent = 'Sənəd seçilməyib';
        metaEl.textContent = 'Sol tərəfdən PDF və ya TXT faylı əlavə edin';
        memoTextarea.value = '';
        origBtn?.classList.add('hidden');
        viewer.innerHTML = '<div class="py-20 text-center text-xs text-slate-400">Analiz üçün sol paneldən sənəd yükləyin və ya "Nümunə" düyməsinə klikləyin.</div>';
        return;
      }

      if (origBtn) {
        origBtn.classList.toggle('hidden', !doc.hasBinary);
      }

      const tapEnabled = document.getElementById('tapTranslateToggle')?.checked;
      titleEl.textContent = doc.name;
      metaEl.textContent = tapEnabled
        ? `${doc.pages.length} səhifə • İstənilən sözə vurun — həm sözün, həm cümlənin tərcüməsi açılacaq`
        : `${doc.pages.length} səhifə • Kodlamaq üçün mətndən istədiyiniz hissəni seçin`;
      memoTextarea.value = doc.memo || '';

      if (__viewerLastDocId !== doc.id) {
        __viewerLastDocId = doc.id;
        __viewerPageStart = 0;
        __viewerShowAll = false;
      }

      const qTrim = (state.searchQuery || '').trim().toLowerCase();
      let visiblePages = doc.pages;
      let isPaginated = false;

      if (qTrim.length >= 2) {
        visiblePages = doc.pages.filter(p => (p.text || '').toLowerCase().includes(qTrim));
        if (!visiblePages.length) {
          viewer.innerHTML = `<div class="py-12 text-center text-xs text-slate-400">"${escapeHtml(state.searchQuery)}" üzrə bu sənəddə nəticə tapılmadı.</div>`;
          return;
        }
        visiblePages = visiblePages.slice(0, 10);
      } else if (!__viewerShowAll && doc.pages.length > __viewerPageSize) {
        isPaginated = true;
        if (__viewerPageStart >= doc.pages.length) __viewerPageStart = 0;
        visiblePages = doc.pages.slice(__viewerPageStart, __viewerPageStart + __viewerPageSize);
      }

      const pagerTopHtml = (doc.pages.length > __viewerPageSize && qTrim.length < 2) ? `
        <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs mb-2">
          <div class="flex items-center gap-1.5">
            <button type="button" id="viewerPrevPageBtn" class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40" ${(!__viewerShowAll && __viewerPageStart <= 0) ? 'disabled' : ''}>← Əvvəlki</button>
            <span class="font-semibold text-slate-700 px-1">${__viewerShowAll ? `Hamısı (${doc.pages.length} səh.)` : `Səh. ${__viewerPageStart + 1}–${Math.min(doc.pages.length, __viewerPageStart + __viewerPageSize)} / ${doc.pages.length}`}</span>
            <button type="button" id="viewerNextPageBtn" class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40" ${(!__viewerShowAll && __viewerPageStart + __viewerPageSize >= doc.pages.length) ? 'disabled' : ''}>Növbəti →</button>
          </div>
          <button type="button" id="viewerToggleAllPagesBtn" class="text-[11px] font-semibold text-brand-700 hover:underline">${__viewerShowAll ? 'Səhifələyərək göstər (sürətli)' : `Hamısını göstər (${doc.pages.length})`}</button>
        </div>
      ` : '';

      const pagerBottomHtml = isPaginated ? `
        <div class="flex items-center justify-center gap-2 pt-2">
          <button type="button" id="viewerPrevPageBtnB" class="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40" ${__viewerPageStart <= 0 ? 'disabled' : ''}>← Əvvəlki səhifələr</button>
          <button type="button" id="viewerNextPageBtnB" class="px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 disabled:opacity-40" ${__viewerPageStart + __viewerPageSize >= doc.pages.length ? 'disabled' : ''}>Növbəti səhifələr →</button>
        </div>
      ` : '';

      viewer.innerHTML = pagerTopHtml + visiblePages.map(p => {
        if (!tapEnabled) {
          return `
            <article class="border border-slate-100 rounded-xl p-3.5 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.02)]" data-page="${p.page}">
              <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Səhifə ${p.page}</div>
              <p class="whitespace-pre-wrap leading-7 text-slate-800">${applyHighlights(p.text, doc.id, p.page)}</p>
            </article>
          `;
        }
        const sentences = splitIntoSentences(p.text);
        const sentHtml = sentences.map((sent, idx) => {
          const sid = `p${p.page}-s${idx}`;
          return `
            <div class="tap-sentence" data-tap-sid="${sid}" data-tap-page="${p.page}" data-tap-text="${escapeHtml(sent)}">
              <div class="leading-7 text-slate-800">${wrapWordsForTap(applyHighlights(sent, doc.id, p.page))}</div>
              <div id="tapBox-${sid}" class="hidden mt-1.5 p-2 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1.5">
                <div id="tapWordRow-${sid}" class="hidden flex items-center justify-between gap-2 pb-1.5 border-b border-emerald-200/70">
                  <div class="text-xs text-amber-900 min-w-0">
                    <span id="tapWordOrig-${sid}" class="font-bold"></span>
                    <span id="tapWordCount-${sid}" class="ml-1 inline-flex items-center px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold whitespace-nowrap"></span>
                    <span class="mx-1 text-emerald-500">→</span>
                    <span id="tapWordTrans-${sid}" class="font-semibold text-emerald-950"></span>
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    <button type="button" data-tap-word-save="${sid}" class="text-[10px] font-semibold text-amber-700 hover:bg-amber-100 px-1.5 py-0.5 rounded bg-white border border-amber-200" title="Söz Dəftərinə əlavə et">★</button>
                    <button type="button" data-tap-word-speak="${sid}" class="text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100 px-1.5 py-0.5 rounded bg-white border border-indigo-200" title="Sözü səsləndir">🔊</button>
                    <button type="button" data-tap-word-yt="${sid}" class="text-[10px] font-semibold text-rose-700 hover:bg-rose-100 px-1.5 py-0.5 rounded bg-white border border-rose-200" title="YouTube / YouGlish-də tap">▶ YT</button>
                  </div>
                </div>
                <p id="tapTrans-${sid}" class="text-xs font-medium text-emerald-900"></p>
                <div class="flex flex-wrap items-center justify-between gap-1.5">
                  <div class="flex flex-wrap gap-1" data-tap-codes="${sid}"></div>
                  <div class="flex items-center gap-1 shrink-0">
                    <button type="button" data-tap-speak="${sid}" class="inline-flex items-center gap-0.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100 px-1.5 py-0.5 rounded bg-white border border-indigo-200" title="Cümləni səsləndir">🔊 Səs</button>
                    <button type="button" data-tap-share="${sid}" class="text-[10px] font-semibold text-emerald-700 hover:bg-emerald-100 px-1.5 py-0.5 rounded bg-white border border-emerald-200">Paylaş</button>
                    <button type="button" data-tap-delete="${sid}" class="text-[10px] font-semibold text-rose-700 hover:bg-rose-100 px-1.5 py-0.5 rounded bg-white border border-rose-200" title="Bu cümləni sənəddən sil">Sil</button>
                    <button type="button" data-tap-close="${sid}" class="text-[10px] font-semibold text-slate-500 hover:text-slate-800 px-1.5 py-0.5 rounded bg-white border border-slate-200">Gizlət</button>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('');
        return `
          <article class="border border-slate-100 rounded-xl p-3.5 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.02)]" data-page="${p.page}">
            <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Səhifə ${p.page}</div>
            <div class="space-y-1">${sentHtml}</div>
          </article>
        `;
      }).join('') + pagerBottomHtml;

      const goPrev = () => {
        __viewerShowAll = false;
        __viewerPageStart = Math.max(0, __viewerPageStart - __viewerPageSize);
        renderDocViewer();
        viewer.scrollTop = 0;
      };
      const goNext = () => {
        __viewerShowAll = false;
        if (__viewerPageStart + __viewerPageSize < doc.pages.length) {
          __viewerPageStart += __viewerPageSize;
        }
        renderDocViewer();
        viewer.scrollTop = 0;
      };
      document.getElementById('viewerPrevPageBtn')?.addEventListener('click', goPrev);
      document.getElementById('viewerNextPageBtn')?.addEventListener('click', goNext);
      document.getElementById('viewerPrevPageBtnB')?.addEventListener('click', goPrev);
      document.getElementById('viewerNextPageBtnB')?.addEventListener('click', goNext);
      document.getElementById('viewerToggleAllPagesBtn')?.addEventListener('click', () => {
        __viewerShowAll = !__viewerShowAll;
        renderDocViewer();
      });

      if (tapEnabled) {
        viewer.querySelectorAll('[data-tap-sid]').forEach(row => {
          row.addEventListener('click', async (e) => {
            if (e.target.closest('button')) return;
            if (e.target.closest('.code-highlight') && !e.target.closest('.tap-word')) return;
            const sel = window.getSelection()?.toString().trim() || '';
            if (sel.length >= 2) return;

            const sid = row.dataset.tapSid;
            const sentText = row.dataset.tapText;
            const pageNum = parseInt(row.dataset.tapPage, 10) || 1;
            const box = document.getElementById(`tapBox-${sid}`);
            const transEl = document.getElementById(`tapTrans-${sid}`);
            const wordRow = document.getElementById(`tapWordRow-${sid}`);
            const wordOrigEl = document.getElementById(`tapWordOrig-${sid}`);
            const wordTransEl = document.getElementById(`tapWordTrans-${sid}`);
            const codeWrap = row.querySelector(`[data-tap-codes="${sid}"]`);
            const clickedWordEl = e.target.closest('.tap-word');
            const clickedWord = clickedWordEl ? clickedWordEl.dataset.tapWord : '';
            const pair = document.getElementById('translateLangPair')?.value || 'de|az';

            if (!box.classList.contains('hidden') && !clickedWord) {
              box.classList.add('hidden');
              row.classList.remove('active-tap');
              row.querySelectorAll('.active-word').forEach(w => w.classList.remove('active-word'));
              return;
            }

            row.querySelectorAll('.active-word').forEach(w => w.classList.remove('active-word'));
            if (clickedWordEl) clickedWordEl.classList.add('active-word');

            const wasClosed = box.classList.contains('hidden');
            box.classList.remove('hidden');
            row.classList.add('active-tap');

            if (clickedWord) {
              wordRow.classList.remove('hidden');
              wordOrigEl.textContent = clickedWord;
              formatWordCountBadge(document.getElementById(`tapWordCount-${sid}`), clickedWord);
              wordTransEl.textContent = '...';
              row.dataset.lastTapWord = clickedWord;
              if (document.getElementById('autoSpeakToggle')?.checked) {
                speakText(clickedWord, pair);
              }
              fetchTranslation(clickedWord, pair).then(wTr => {
                wordTransEl.textContent = wTr || 'tapılmadı';
              }).catch(() => { wordTransEl.textContent = 'xəta'; });
            } else {
              wordRow.classList.add('hidden');
              row.dataset.lastTapWord = '';
              if (document.getElementById('autoSpeakToggle')?.checked) {
                speakText(sentText, pair);
              }
            }

            if (wasClosed || !transEl.textContent || transEl.textContent.startsWith('Tərcümə tapılmadı')) {
              codeWrap.innerHTML = state.codes.map(c =>
                `<button type="button" data-quick-tap-code="${c.id}" class="text-[10px] font-semibold text-white px-2 py-0.5 rounded-full hover:opacity-90 transition" style="background:${c.color}">+ ${escapeHtml(c.name)}</button>`
              ).join('');
              codeWrap.querySelectorAll('[data-quick-tap-code]').forEach(cBtn => {
                cBtn.addEventListener('click', (ev) => {
                  ev.stopPropagation();
                  const cid = cBtn.dataset.quickTapCode;
                  const cachedTr = transEl.textContent && !transEl.textContent.startsWith('Tərcümə edilir') && !transEl.textContent.startsWith('Tərcümə tapılmadı') ? transEl.textContent : '';
                  pushUndo('Cümlə kodlandı');
                  state.segments.unshift({ id: uid('seg'), docId: doc.id, page: pageNum, codeId: cid, text: sentText, memo: '', translation: cachedTr });
                  saveState();
                  renderAll();
                  showToast('Cümlə kodlandı!');
                });
              });

              transEl.textContent = 'Tərcümə edilir...';
              const tr = await fetchTranslation(sentText, pair);
              transEl.textContent = tr || 'Tərcümə tapılmadı — "Tərcümə et" düyməsi ilə yoxlayın.';
            }
          });
        });

        viewer.querySelectorAll('[data-tap-word-save]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const sid = btn.dataset.tapWordSave;
            const row = document.querySelector(`[data-tap-sid="${sid}"]`);
            const w = row?.dataset.lastTapWord || '';
            const tr = document.getElementById(`tapWordTrans-${sid}`)?.textContent || '';
            const cleanTr = tr && tr !== '...' && tr !== 'tapılmadı' && tr !== 'xəta' ? tr : '';
            addWordToVocab(w, cleanTr, row?.dataset.tapText || '');
          });
        });

        viewer.querySelectorAll('[data-tap-word-yt]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const sid = btn.dataset.tapWordYt;
            const row = document.querySelector(`[data-tap-sid="${sid}"]`);
            const pair = document.getElementById('translateLangPair')?.value || 'de|az';
            openInYouTube(row?.dataset.lastTapWord || '', pair);
          });
        });

        viewer.querySelectorAll('[data-tap-word-speak]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const sid = btn.dataset.tapWordSpeak;
            const row = document.querySelector(`[data-tap-sid="${sid}"]`);
            const pair = document.getElementById('translateLangPair')?.value || 'de|az';
            speakText(row?.dataset.lastTapWord || '', pair);
          });
        });

        viewer.querySelectorAll('[data-tap-speak]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const sid = btn.dataset.tapSpeak;
            const row = document.querySelector(`[data-tap-sid="${sid}"]`);
            const pair = document.getElementById('translateLangPair')?.value || 'de|az';
            speakText(row?.dataset.tapText || '', pair);
          });
        });

        viewer.querySelectorAll('[data-tap-share]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const sid = btn.dataset.tapShare;
            const row = document.querySelector(`[data-tap-sid="${sid}"]`);
            const orig = row?.dataset.tapText || '';
            const tr = document.getElementById(`tapTrans-${sid}`)?.textContent || '';
            const cleanTr = tr.startsWith('Tərcümə edilir') || tr.startsWith('Tərcümə tapılmadı') ? '' : tr;
            shareSingleText(cleanTr ? `${orig} — ${cleanTr}` : orig);
          });
        });

        viewer.querySelectorAll('[data-tap-delete]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const sid = btn.dataset.tapDelete;
            const row = document.querySelector(`[data-tap-sid="${sid}"]`);
            if (!row) return;
            const sentText = row.dataset.tapText || '';
            const pageNum = parseInt(row.dataset.tapPage, 10) || 1;
            pushUndo('Cümlə silindi');
            const pageObj = doc.pages.find(pg => pg.page === pageNum);
            if (pageObj) {
              const sents = splitIntoSentences(pageObj.text);
              const idx = sents.indexOf(sentText);
              if (idx !== -1) {
                sents.splice(idx, 1);
                pageObj.text = sents.join(' ');
              } else {
                pageObj.text = pageObj.text.replace(sentText, '').replace(/\s{2,}/g, ' ').trim();
              }
            }
            state.segments = state.segments.filter(seg => !(seg.docId === doc.id && seg.page === pageNum && sentText.includes(seg.text)));
            saveState();
            renderAll();
            showToast('Cümlə sənəddən silindi');
          });
        });

        viewer.querySelectorAll('[data-tap-close]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const sid = btn.dataset.tapClose;
            document.getElementById(`tapBox-${sid}`)?.classList.add('hidden');
            document.querySelector(`[data-tap-sid="${sid}"]`)?.classList.remove('active-tap');
          });
        });
      }

      viewer.querySelectorAll('.code-highlight').forEach(el => {
        el.addEventListener('click', () => {
          const segId = el.dataset.segId;
          const seg = state.segments.find(s => s.id === segId);
          if (!seg) return;
          const code = state.codes.find(c => c.id === seg.codeId);
          pushUndo('Sitat koddan çıxarıldı');
          showToast(`Sitat "${code?.name || ''}" kodundan çıxarıldı`);
          state.segments = state.segments.filter(s => s.id !== segId);
          saveState();
          renderAll();
        });
      });
    }

    function renderCodeList() {
      const container = document.getElementById('codeList');
      const filterSelect = document.getElementById('segmentFilter');
      const autoCodeTarget = document.getElementById('autoCodeTarget');
      const prevFilter = state.segmentFilter;
      const prevAutoTarget = autoCodeTarget.value;

      const buildCodeItemHtml = (c, isChild = false) => {
        const directCount = state.segments.filter(s => s.codeId === c.id).length;
        const childIds = state.codes.filter(x => x.parentId === c.id).map(x => x.id);
        const totalCount = directCount + state.segments.filter(s => childIds.includes(s.codeId)).length;
        const countBadge = childIds.length ? `${directCount}/${totalCount}` : `${directCount}`;
        return `
          <div class="group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-slate-100 hover:border-slate-300 ${isChild ? 'ml-4 bg-white border-l-2 border-l-slate-300' : 'bg-slate-50/70'} transition cursor-pointer" data-apply-code="${c.id}" title="${escapeHtml(c.description || 'Seçilmiş mətnə bu kodu vur')}">
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${c.color}"></span>
              <span class="text-xs font-medium text-slate-800 truncate">${isChild ? '↳ ' : ''}${escapeHtml(c.name)}</span>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">${countBadge}</span>
              <button type="button" data-edit-code="${c.id}" class="text-slate-400 hover:text-brand-600 p-0.5 rounded" title="Adını, rəngini, üst kodunu və təsvirini dəyiş">
                <i data-lucide="pencil" class="w-3 h-3"></i>
              </button>
              <button type="button" data-delete-code="${c.id}" class="text-slate-400 hover:text-rose-600 p-0.5 rounded" title="Kodu sil">
                <i data-lucide="x" class="w-3 h-3"></i>
              </button>
            </div>
          </div>
        `;
      };

      const newCodeParentSel = document.getElementById('newCodeParent');
      if (newCodeParentSel) {
        const prevP = newCodeParentSel.value;
        const roots = state.codes.filter(c => !c.parentId);
        newCodeParentSel.innerHTML = '<option value="">Ana kod (üst səviyyə)</option>' +
          roots.map(c => `<option value="${c.id}" ${prevP === c.id ? 'selected' : ''}>Alt-kod: ${escapeHtml(c.name)}</option>`).join('');
      }

      if (!state.codes.length) {
        container.innerHTML = '<p class="text-[11px] text-slate-400 text-center py-3">Kod əlavə edin.</p>';
      } else {
        const roots = state.codes.filter(c => !c.parentId || !state.codes.some(p => p.id === c.parentId));
        container.innerHTML = roots.map(root => {
          const children = state.codes.filter(c => c.parentId === root.id);
          return buildCodeItemHtml(root, false) + children.map(ch => buildCodeItemHtml(ch, true)).join('');
        }).join('');
      }
      if (window.lucide) lucide.createIcons();

      filterSelect.innerHTML = '<option value="all">Hamısı</option>' +
        state.codes.map(c => `<option value="${c.id}" ${prevFilter === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('');

      autoCodeTarget.innerHTML = state.codes.map(c => `<option value="${c.id}" ${prevAutoTarget === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('');

      container.querySelectorAll('[data-apply-code]').forEach(el => {
        el.addEventListener('click', (e) => {
          if (e.target.closest('[data-delete-code]') || e.target.closest('[data-edit-code]')) return;
          applyCodeToSelection(el.dataset.applyCode);
        });
      });

      container.querySelectorAll('[data-edit-code]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          openEditCodeModal(btn.dataset.editCode);
        });
      });

      container.querySelectorAll('[data-delete-code]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const cid = btn.dataset.deleteCode;
          pushUndo('Kod silindi');
          state.codes = state.codes.filter(c => c.id !== cid).map(c => c.parentId === cid ? { ...c, parentId: null } : c);
          state.segments = state.segments.filter(s => s.codeId !== cid);
          if (state.segmentFilter === cid) state.segmentFilter = 'all';
          saveState();
          renderAll();
          showToast('Kod silindi');
        });
      });

      const qBar = document.getElementById('quickCodeBtns');
      qBar.innerHTML = state.codes.map(c => `
        <button type="button" data-quick-code="${c.id}" class="px-2 py-0.5 rounded-full text-[11px] font-semibold text-white shadow-sm hover:opacity-90 transition" style="background:${c.color}">
          ${escapeHtml(c.name)}
        </button>
      `).join('');
      qBar.querySelectorAll('[data-quick-code]').forEach(btn => {
        btn.addEventListener('click', () => applyCodeToSelection(btn.dataset.quickCode));
      });
    }

    function applyCodeToSelection(codeId) {
      const sel = window.getSelection();
      const text = (sel ? sel.toString().trim() : '') || lastSelectedText;
      if (!text || text.length < 2) {
        showToast('Əvvəlcə mətndən bir hissəni siçanla seçin');
        return;
      }
      const doc = state.docs.find(d => d.id === state.activeDocId);
      if (!doc) return;

      let pageNum = 1;
      const anchorNode = sel?.anchorNode;
      if (anchorNode) {
        const article = (anchorNode.nodeType === 1 ? anchorNode : anchorNode.parentElement)?.closest('[data-page]');
        if (article) pageNum = parseInt(article.dataset.page, 10) || 1;
      }

      const newSegId = uid('seg');
      const activePair = document.getElementById('translateLangPair')?.value || 'de|az';
      const newSeg = {
        id: newSegId,
        docId: doc.id,
        page: pageNum,
        codeId,
        text,
        memo: '',
        translation: ''
      };
      state.segments.unshift(newSeg);

      if (sel) sel.removeAllRanges();
      lastSelectedText = '';
      document.getElementById('selectionBar').classList.add('hidden');
      saveState();
      renderAll();
      const code = state.codes.find(c => c.id === codeId);
      showToast(`"${code?.name || ''}" kodu əlavə edildi`);

      fetchTranslation(text, activePair).then(tr => {
        if (tr) {
          newSeg.translation = tr;
          saveState();
          const out = document.getElementById(`segTrans-${newSegId}`);
          if (out) {
            out.classList.remove('hidden');
            out.textContent = tr;
          }
        }
      }).catch(() => {});
    }

    function runAutoCode(keyword, codeId, scope) {
      const kw = keyword.trim().toLowerCase();
      if (!kw || !codeId) {
        showToast('Açar söz və kod seçin');
        return;
      }
      const targetDocs = scope === 'active'
        ? state.docs.filter(d => d.id === state.activeDocId)
        : state.docs;

      let added = 0;
      targetDocs.forEach(doc => {
        doc.pages.forEach(p => {
          splitIntoSentences(p.text).forEach(sentence => {
            if (sentence.toLowerCase().includes(kw)) {
              const exists = state.segments.some(
                s => s.docId === doc.id && s.page === p.page && s.codeId === codeId && s.text === sentence
              );
              if (!exists) {
                state.segments.unshift({
                  id: uid('seg'),
                  docId: doc.id,
                  page: p.page,
                  codeId,
                  text: sentence,
                  memo: `Avto-kod: "${keyword.trim()}"`,
                  translation: ''
                });
                added++;
              }
            }
          });
        });
      });

      if (added > 0) {
        saveState();
        renderAll();
        showToast(`Avto-kod: ${added} cümlə tapılıb kodlandı!`);
      } else {
        showToast(`"${keyword.trim()}" üzrə yeni cümlə tapılmadı`);
      }
    }

    function openMemoModal(segId) {
      const seg = state.segments.find(s => s.id === segId);
      if (!seg) return;
      editingMemoSegId = segId;
      document.getElementById('memoModalQuote').textContent = `“${seg.text}”`;
      document.getElementById('memoModalText').value = seg.memo || '';
      document.getElementById('memoModal').classList.remove('hidden');
      document.getElementById('memoModalText').focus();
    }

    function closeMemoModal() {
      editingMemoSegId = null;
      document.getElementById('memoModal').classList.add('hidden');
    }

    function openEditCodeModal(codeId) {
      const code = state.codes.find(c => c.id === codeId);
      if (!code) return;
      editingCodeId = codeId;
      document.getElementById('editCodeNameInput').value = code.name;
      document.getElementById('editCodeColorInput').value = code.color;
      document.getElementById('editCodeDescInput').value = code.description || '';
      const pSel = document.getElementById('editCodeParentInput');
      if (pSel) {
        const candidates = state.codes.filter(c => c.id !== code.id && !c.parentId);
        pSel.innerHTML = '<option value="">Ana kod (üst səviyyə)</option>' +
          candidates.map(c => `<option value="${c.id}" ${code.parentId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('');
      }
      document.getElementById('editCodeModal').classList.remove('hidden');
      document.getElementById('editCodeNameInput').focus();
    }

    function closeEditCodeModal() {
      editingCodeId = null;
      document.getElementById('editCodeModal').classList.add('hidden');
    }

    async function fetchTranslation(text, langPair) {
      const clean = (text || '').trim().slice(0, 450);
      if (!clean) return '';
      const key = `${langPair}::${clean}`;
      if (translationCache.has(key)) return translationCache.get(key);
      try {
        const res = await fetch(
          `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${encodeURIComponent(langPair)}`
        );
        if (!res.ok) return '';
        const data = await res.json();
        const translated = data?.responseData?.translatedText || '';
        if (translated) translationCache.set(key, translated);
        return translated;
      } catch (err) {
        return '';
      }
    }

    async function translateTextInModal(text, pair) {
      const cleanText = (text || '').trim();
      if (!cleanText) {
        showToast('Tərcümə etmək üçün söz və ya cümlə seçin');
        return;
      }
      const langPair = pair || document.getElementById('translateLangPair')?.value || 'de|az';
      const [sl, tl] = langPair.split('|');

      document.getElementById('translateSourceText').textContent = cleanText;
      document.getElementById('translateModalLang').value = langPair;
      document.getElementById('translateResultText').textContent = 'Tərcümə edilir...';
      document.getElementById('translateGoogleLink').href =
        `https://translate.google.com/?sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&text=${encodeURIComponent(cleanText)}`;
      document.getElementById('translateYouTubeLink').href = getYouGlishUrl(cleanText, langPair);
      document.getElementById('translateModal').classList.remove('hidden');
      if (window.lucide) lucide.createIcons();

      try {
        const translated = await fetchTranslation(cleanText, langPair);
        if (translated) {
          document.getElementById('translateResultText').textContent = translated;
        } else {
          document.getElementById('translateResultText').textContent = 'Avtomatik tərcümə tapılmadı — Google Translate linkindən baxa bilərsiniz.';
        }
      } catch (err) {
        document.getElementById('translateResultText').textContent = 'Avtomatik tərcümə xidmətinə qoşulmaq olmadı. Google Translate linkindən dərhal baxa bilərsiniz.';
      }
    }

    function closeTranslateModal() {
      document.getElementById('translateModal').classList.add('hidden');
    }

    function renderSegments() {
      const container = document.getElementById('segmentList');
      const filtered = state.segmentFilter === 'all'
        ? state.segments
        : state.segments.filter(s => s.codeId === state.segmentFilter);

      if (!filtered.length) {
        container.innerHTML = '<p class="text-[11px] text-slate-400 text-center py-6">Bu filtr üzrə kodlanmış sitat yoxdur.</p>';
        return;
      }

      container.innerHTML = filtered.map(seg => {
        const code = state.codes.find(c => c.id === seg.codeId);
        const doc = state.docs.find(d => d.id === seg.docId);
        const hasMemo = Boolean(seg.memo && seg.memo.trim());
        return `
          <div class="p-2.5 rounded-lg border border-slate-100 bg-slate-50/60 hover:bg-white transition">
            <div class="flex items-center justify-between gap-2 mb-1">
              <span class="text-[10px] font-bold px-1.5 py-0.5 rounded text-white truncate max-w-[140px]" style="background:${code?.color || '#64748b'}">${escapeHtml(code?.name || 'Kod')}</span>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" data-edit-memo="${seg.id}" class="p-0.5 rounded hover:bg-amber-100 ${hasMemo ? 'text-amber-600' : 'text-slate-400 hover:text-amber-600'}" title="Memo / Qeyd yaz">
                  <i data-lucide="sticky-note" class="w-3.5 h-3.5"></i>
                </button>
                <button type="button" data-del-seg="${seg.id}" class="p-0.5 rounded hover:bg-rose-100 text-slate-400 hover:text-rose-600" title="Sitatı sil">
                  <i data-lucide="trash-2" class="w-3 h-3"></i>
                </button>
                <span class="text-[10px] text-slate-400">s. ${seg.page}</span>
              </div>
            </div>
            <p class="text-[11px] text-slate-700 leading-snug cursor-pointer" data-seg-tap-box="${seg.id}" title="İstənilən sözə toxun — dərhal tərcümə olunsun">“${wrapWordsForTap(escapeHtml(seg.text))}”</p>${(() => {
              const trimmed = (seg.text || '').trim();
              const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
              if (wordCount >= 1 && wordCount <= 2) {
                const wc = countWordInAllDocs(trimmed);
                const sc = countWordSentencesInAllDocs(trimmed);
                return `<div class="mt-1"><span class="inline-flex items-center px-1.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-800 text-[10px] font-bold whitespace-nowrap" title="Kodlanmış söz mətndə cəmi ${wc} dəfə, ${sc} cümlədə işlənib">${wc}× • ${sc} cümlə</span></div>`;
              }
              return '';
            })()}
            <div id="segWordRow-${seg.id}" class="hidden flex items-center justify-between gap-2 px-2 py-1 mt-1 rounded bg-amber-50 border border-amber-200/70 text-[11px]">
              <div class="min-w-0">
                <span id="segWordOrig-${seg.id}" class="font-bold text-amber-900"></span>
                <span id="segWordCount-${seg.id}" class="ml-1 inline-flex items-center px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold whitespace-nowrap"></span>
                <span class="mx-1 text-amber-500">→</span>
                <span id="segWordTr-${seg.id}" class="font-semibold text-emerald-900"></span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" data-seg-word-speak="${seg.id}" class="text-[10px] font-semibold text-indigo-700 hover:underline">🔊</button>
                <button type="button" data-seg-word-share="${seg.id}" class="text-[10px] font-semibold text-emerald-700 hover:underline">Paylaş</button>
              </div>
            </div>
            <p id="segTrans-${seg.id}" class="text-[11px] text-emerald-800 bg-emerald-50/80 border border-emerald-100 rounded px-1.5 py-1 mt-1.5 leading-snug ${seg.translation ? '' : 'hidden'}">${escapeHtml(seg.translation || '')}</p>
            ${hasMemo ? `<p class="text-[10px] text-amber-800 bg-amber-50 border border-amber-200/70 rounded px-1.5 py-1 mt-1.5 leading-snug">${escapeHtml(seg.memo)}</p>` : ''}
            <div class="flex items-center justify-between gap-2 mt-1">
              <p class="text-[10px] text-slate-400 truncate cursor-pointer hover:underline" data-jump-doc="${seg.docId}">${escapeHtml(doc?.name || '')}</p>
              <div class="flex items-center gap-2 shrink-0">
                <button type="button" data-seg-speak="${seg.id}" class="text-[10px] font-semibold text-indigo-700 hover:underline" title="Səsləndir">🔊 Səs</button>
                <button type="button" data-seg-tr="${seg.id}" class="text-[10px] font-semibold text-emerald-700 hover:underline">Tərcümə</button>
                <button type="button" data-seg-share="${seg.id}" class="text-[10px] font-semibold text-brand-700 hover:underline">Paylaş</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
      if (window.lucide) lucide.createIcons();

      container.querySelectorAll('[data-seg-tap-box]').forEach(p => {
        p.addEventListener('click', (e) => {
          const wordEl = e.target.closest('.tap-word');
          if (!wordEl) return;
          e.stopPropagation();
          const segId = p.dataset.segTapBox;
          const w = wordEl.dataset.tapWord || '';
          if (!w) return;
          const pair = document.getElementById('translateLangPair')?.value || 'de|az';
          p.querySelectorAll('.active-word').forEach(el => el.classList.remove('active-word'));
          wordEl.classList.add('active-word');
          const row = document.getElementById(`segWordRow-${segId}`);
          const orig = document.getElementById(`segWordOrig-${segId}`);
          const cnt = document.getElementById(`segWordCount-${segId}`);
          const trEl = document.getElementById(`segWordTr-${segId}`);
          if (!row || !orig || !trEl) return;
          row.classList.remove('hidden');
          orig.textContent = w;
          formatWordCountBadge(cnt, w);
          trEl.textContent = '...';
          fetchTranslation(w, pair).then(tr => {
            trEl.textContent = tr || 'tapılmadı';
          }).catch(() => { trEl.textContent = 'xəta'; });
        });
      });

      container.querySelectorAll('[data-seg-word-speak]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const w = document.getElementById(`segWordOrig-${btn.dataset.segWordSpeak}`)?.textContent || '';
          if (w) speakText(w, document.getElementById('translateLangPair')?.value || 'de|az');
        });
      });

      container.querySelectorAll('[data-seg-word-share]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.dataset.segWordShare;
          const w = document.getElementById(`segWordOrig-${id}`)?.textContent || '';
          const tr = document.getElementById(`segWordTr-${id}`)?.textContent || '';
          if (w) shareSingleText(tr && tr !== '...' ? `${w} — ${tr}` : w);
        });
      });

      container.querySelectorAll('[data-edit-memo]').forEach(btn => {
        btn.addEventListener('click', () => openMemoModal(btn.dataset.editMemo));
      });

      container.querySelectorAll('[data-del-seg]').forEach(btn => {
        btn.addEventListener('click', () => {
          pushUndo('Sitat silindi');
          state.segments = state.segments.filter(s => s.id !== btn.dataset.delSeg);
          saveState();
          renderAll();
          showToast('Sitat silindi');
        });
      });

      container.querySelectorAll('[data-jump-doc]').forEach(el => {
        el.addEventListener('click', () => {
          const id = el.dataset.jumpDoc;
          if (state.docs.some(d => d.id === id)) {
            state.activeDocId = id;
            saveState();
            renderAll();
          }
        });
      });

      container.querySelectorAll('[data-seg-speak]').forEach(btn => {
        btn.addEventListener('click', () => {
          const seg = state.segments.find(s => s.id === btn.dataset.segSpeak);
          if (!seg) return;
          const pair = document.getElementById('translateLangPair')?.value || 'de|az';
          speakText(seg.text, pair);
        });
      });

      container.querySelectorAll('[data-seg-share]').forEach(btn => {
        btn.addEventListener('click', () => {
          const seg = state.segments.find(s => s.id === btn.dataset.segShare);
          if (!seg) return;
          shareSingleText(seg.translation ? `${seg.text} — ${seg.translation}` : seg.text);
        });
      });

      container.querySelectorAll('[data-seg-tr]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.segTr;
          const seg = state.segments.find(s => s.id === id);
          if (!seg) return;
          const out = document.getElementById(`segTrans-${id}`);
          const pair = document.getElementById('translateLangPair')?.value || 'de|az';
          out.classList.remove('hidden');
          out.textContent = 'Tərcümə edilir...';
          try {
            const tr = await fetchTranslation(seg.text, pair);
            seg.translation = tr || '';
            out.textContent = tr || 'Tərcümə tapılmadı.';
            saveState();
          } catch (err) {
            out.textContent = 'Tərcümə xidmətinə qoşulmaq olmadı.';
          }
        });
      });
    }
